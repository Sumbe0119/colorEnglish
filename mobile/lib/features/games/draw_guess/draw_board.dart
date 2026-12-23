// Зурах самбар: op-уудын төлөв (BoardModel) + CustomPainter + зурагчийн хүрэлт.
// Вэб: frontend/src/components/draw-guess/draw-canvas.tsx. Самбар үргэлж 800×600 (4:3) логик хэмжээтэй —
// координат 0..1, зузаан 800 өргөнөөр — тиймээс вэб, утасны тоглогчид нэг өрөөнд ижил зураг харна.
import 'dart:async';
import 'dart:typed_data';
import 'dart:ui' as ui;

import 'package:material_ui/material_ui.dart';

import 'draw_guess_models.dart';
import 'draw_strokes.dart';

const _paper = Color(0xFFFFFFFF);

/// Самбарын бүх зураас. Будах (fill) op нь пикселийн буфер шаарддаг тул түүний өмнөх зургийг
/// 800×600 зураг болгон рендерлэж, flood fill хийгээд үр дүнг кэшлэнэ (асинхрон, дарааллаар).
class BoardModel extends ChangeNotifier {
  final List<DrawOp> _ops = [];
  final Map<String, ui.Image> _fills = {};
  int _gen = 0;
  bool _pumping = false;
  bool _disposed = false;

  /// ops[0..n-1)-ийн бэлэн зураг — зурж буй (сүүлийн) зураасыг л фрэйм бүр дахин зурна
  ui.Picture? _cache;
  int _cacheCount = -1;

  List<DrawOp> get ops => _ops;
  bool get isEmpty => _ops.isEmpty;

  /// Сервер / бусад тоглогчоос ирсэн op (эсвэл өөрийн будалт)
  void apply(DrawOp op) {
    final idx = mergeOp(_ops, op);
    if (idx >= 0 && idx < _ops.length - 1) {
      _invalidate();
    } else if (idx < 0) {
      _dropCache();
    }
    _changed();
  }

  /// Зурагчийн шинэ зураас — объект нь StrokeBatcher-тэй хуваалцана (цэг нэмэгдэхэд [touch] дуудна)
  void addLive(DrawOp op) {
    _ops.add(op);
    _dropCache();
    _changed();
  }

  /// Сүүлийн зураасанд цэг нэмэгдсэн
  void touch() => _notify();

  /// Өөрийн буцаалт — сүүлийн op-ийг авна
  DrawOp? popLast() {
    if (_ops.isEmpty) return null;
    final last = _ops.removeLast();
    _fills.remove(last.id)?.dispose();
    _dropCache();
    _changed();
    return last;
  }

  /// "draw:undo" {id}
  void removeId(String id) {
    // Сервер үргэлж сүүлийн op-ийг буцаадаг — тэр тохиолдолд будалтын кэш хэвээр
    if (_ops.isNotEmpty && _ops.last.id == id && _ops.where((o) => o.id == id).length == 1) {
      popLast();
      return;
    }
    final before = _ops.length;
    _ops.removeWhere((o) => o.id == id);
    if (_ops.length == before) return;
    _invalidate();
    _changed();
  }

  void clear() {
    if (_ops.isEmpty && _fills.isEmpty) return;
    _ops.clear();
    _invalidate();
    _changed();
  }

  /// "draw:sync" — бүх зураасыг солино
  void replay(List<DrawOp> ops) {
    _ops
      ..clear()
      ..addAll(ops.map((o) => o.copy()));
    _invalidate();
    _changed();
  }

  /// Бүтэц өөрчлөгдсөн — будалтын кэш хүчингүй (болгоомжтой: бүгдийг дахин тооцно)
  void _invalidate() {
    _gen++;
    for (final img in _fills.values) {
      img.dispose();
    }
    _fills.clear();
    _dropCache();
  }

  void _dropCache() {
    _cache?.dispose();
    _cache = null;
    _cacheCount = -1;
  }

  void _changed() {
    _notify();
    if (_nextFill() >= 0) unawaited(_pump());
  }

  /// Тооцоолох дараагийн будалт: хамгийн сүүлийн бэлэн будалтаас хойших эхний бэлэн бусыг.
  /// (Түүнээс өмнөх будалтын зураг шаардлагагүй — сүүлийн бэлэн зураг өмнөх бүхнийг агуулна.)
  int _nextFill() {
    var from = 0;
    for (var i = _ops.length - 1; i >= 0; i--) {
      if (_ops[i].tool == DrawTool.fill && _fills.containsKey(_ops[i].id)) {
        from = i + 1;
        break;
      }
    }
    for (var i = from; i < _ops.length; i++) {
      if (_ops[i].tool == DrawTool.fill) return i;
    }
    return -1;
  }

  /// Санах ой хэмнэх: зөвхөн сүүлийн [_keepFills] будалтын зургийг хадгална (нэг нь ~1.9MB).
  /// Буцаалтаар хуучин нь хэрэгтэй болбол _pump дахин тооцоолно.
  static const _keepFills = 6;

  void _trimFills() {
    if (_fills.length <= _keepFills) return;
    final ready = [for (final o in _ops) if (o.tool == DrawTool.fill && _fills.containsKey(o.id)) o.id];
    for (final id in ready.take(ready.length - _keepFills)) {
      _fills.remove(id)?.dispose();
    }
  }

  void _notify() {
    if (!_disposed) notifyListeners();
  }

  /// Хүлээгдэж буй будалтуудыг дарааллаар нь тооцоолно
  Future<void> _pump() async {
    if (_pumping) return;
    _pumping = true;
    try {
      while (!_disposed) {
        final gen = _gen;
        final idx = _nextFill();
        if (idx < 0) break;
        final op = _ops[idx];
        final rec = ui.PictureRecorder();
        _paintRange(Canvas(rec), 0, idx);
        final pic = rec.endRecording();
        final img = await pic.toImage(canvasW, canvasH);
        pic.dispose();
        final data = await img.toByteData(format: ui.ImageByteFormat.rawRgba);
        img.dispose();
        if (_disposed || data == null) return;
        if (gen != _gen) continue;
        final bytes = data.buffer.asUint8List(data.offsetInBytes, data.lengthInBytes);
        floodFill(bytes, canvasW, canvasH, op.points[0], op.points[1], op.color);
        final out = await _decode(bytes);
        if (_disposed) {
          out.dispose();
          return;
        }
        if (gen != _gen || !_ops.contains(op)) {
          out.dispose();
          continue;
        }
        _fills[op.id]?.dispose();
        _fills[op.id] = out;
        _trimFills();
        _dropCache();
        _notify();
      }
    } finally {
      _pumping = false;
    }
  }

  static Future<ui.Image> _decode(Uint8List rgba) {
    final c = Completer<ui.Image>();
    ui.decodeImageFromPixels(rgba, canvasW, canvasH, ui.PixelFormat.rgba8888, c.complete);
    return c.future;
  }

  /// 800×600 логик орон зайд зурна (дуудагч нь масштаблана)
  void paintInto(Canvas canvas) {
    final n = _ops.length;
    if (n == 0) {
      canvas.drawRect(const Rect.fromLTWH(0, 0, 800, 600), Paint()..color = _paper);
      return;
    }
    final prefix = n - 1;
    if (_cache == null || _cacheCount != prefix) {
      _cache?.dispose();
      final rec = ui.PictureRecorder();
      _paintRange(Canvas(rec), 0, prefix);
      _cache = rec.endRecording();
      _cacheCount = prefix;
    }
    canvas.drawPicture(_cache!);
    _paintOp(canvas, _ops[prefix]);
  }

  /// ops[from..to) — хамгийн сүүлийн бэлэн будалтын зургаас эхэлнэ (тэр нь өмнөх бүхнийг агуулна)
  void _paintRange(Canvas canvas, int from, int to) {
    var start = from;
    ui.Image? base;
    for (var i = to - 1; i >= from; i--) {
      final o = _ops[i];
      if (o.tool == DrawTool.fill && _fills[o.id] != null) {
        base = _fills[o.id];
        start = i + 1;
        break;
      }
    }
    if (base != null) {
      canvas.drawImage(base, Offset.zero, Paint()..filterQuality = FilterQuality.low);
    } else {
      canvas.drawRect(const Rect.fromLTWH(0, 0, 800, 600), Paint()..color = _paper);
    }
    for (var i = start; i < to; i++) {
      _paintOp(canvas, _ops[i]);
    }
  }

  void _paintOp(Canvas canvas, DrawOp op) {
    if (op.tool == DrawTool.fill) {
      final img = _fills[op.id];
      // Тооцоологдоогүй будалтыг түр алгасна — бэлэн болмогц дахин зурна
      if (img != null) canvas.drawImage(img, Offset.zero, Paint()..filterQuality = FilterQuality.low);
      return;
    }
    final pts = op.points;
    if (pts.length < 2) return;
    final color = op.tool == DrawTool.eraser ? _paper : Color(hexToArgb(op.color));
    const w = 800.0, h = 600.0;
    if (pts.length == 2) {
      canvas.drawCircle(Offset(pts[0] * w, pts[1] * h), op.size / 2, Paint()..color = color);
      return;
    }
    final path = Path()..moveTo(pts[0] * w, pts[1] * h);
    for (var i = 2; i + 1 < pts.length; i += 2) {
      path.lineTo(pts[i] * w, pts[i + 1] * h);
    }
    canvas.drawPath(
      path,
      Paint()
        ..color = color
        ..style = PaintingStyle.stroke
        ..strokeWidth = op.size.toDouble()
        ..strokeCap = StrokeCap.round
        ..strokeJoin = StrokeJoin.round,
    );
  }

  @override
  void dispose() {
    _disposed = true;
    for (final img in _fills.values) {
      img.dispose();
    }
    _fills.clear();
    _cache?.dispose();
    _cache = null;
    super.dispose();
  }
}

class _BoardPainter extends CustomPainter {
  _BoardPainter(this.model) : super(repaint: model);

  final BoardModel model;

  @override
  void paint(Canvas canvas, Size size) {
    canvas.save();
    canvas.clipRect(Offset.zero & size);
    canvas.scale(size.width / canvasW, size.height / canvasH);
    model.paintInto(canvas);
    canvas.restore();
  }

  @override
  bool shouldRepaint(_BoardPainter old) => old.model != model;
}

/// 4:3 самбар. [canDraw] үед нэг хуруугаар зурна; зураасыг [onOp]-оор хэсэглэн илгээнэ.
class DrawBoard extends StatefulWidget {
  const DrawBoard({
    super.key,
    required this.model,
    required this.canDraw,
    required this.tool,
    required this.color,
    required this.size,
    required this.onOp,
    this.onStrokeStart,
  });

  final BoardModel model;
  final bool canDraw;
  final DrawTool tool;
  final String color;
  final int size;
  final void Function(DrawOp chunk) onOp;
  final VoidCallback? onStrokeStart;

  @override
  State<DrawBoard> createState() => _DrawBoardState();
}

class _DrawBoardState extends State<DrawBoard> {
  late final StrokeBatcher _batcher = StrokeBatcher(onOp: (op) => widget.onOp(op));
  int? _pointer;

  @override
  void didUpdateWidget(DrawBoard old) {
    super.didUpdateWidget(old);
    if (!widget.canDraw && _batcher.active) _endStroke();
  }

  (double, double) _local(Offset p, Size size) => (norm(p.dx, size.width), norm(p.dy, size.height));

  void _down(PointerDownEvent e, Size size) {
    if (!widget.canDraw || _pointer != null) return;
    final (x, y) = _local(e.localPosition, size);
    widget.onStrokeStart?.call();
    if (widget.tool == DrawTool.fill) {
      widget.model.apply(_batcher.fill(widget.color, x, y));
      return;
    }
    _pointer = e.pointer;
    widget.model.addLive(_batcher.begin(widget.tool, widget.color, widget.size, x, y));
  }

  void _move(PointerMoveEvent e, Size size) {
    if (e.pointer != _pointer || !widget.canDraw) return;
    final (x, y) = _local(e.localPosition, size);
    if (_batcher.move(x, y)) widget.model.touch();
  }

  void _up(PointerEvent e) {
    if (e.pointer != _pointer) return;
    _endStroke();
  }

  void _endStroke() {
    _batcher.end();
    _pointer = null;
  }

  @override
  Widget build(BuildContext context) {
    return LayoutBuilder(
      builder: (context, box) {
        final size = Size(box.maxWidth, box.maxHeight);
        return Listener(
          behavior: HitTestBehavior.opaque,
          onPointerDown: (e) => _down(e, size),
          onPointerMove: (e) => _move(e, size),
          onPointerUp: _up,
          onPointerCancel: _up,
          child: RepaintBoundary(
            child: CustomPaint(painter: _BoardPainter(widget.model), size: size),
          ),
        );
      },
    );
  }
}
