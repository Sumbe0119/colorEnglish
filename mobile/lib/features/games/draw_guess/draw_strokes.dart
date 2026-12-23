// Зураасны цэвэр логик (Flutter-гүй — тестлэх боломжтой): координат хэвшүүлэх, op-ийн id,
// зураасыг хэсэглэн илгээх (throttle), будах (flood fill).
// Вэб: frontend/src/components/draw-guess/draw-canvas.tsx — кодчилол нь яг ижил тул вэб болон
// утасны тоглогчид нэг өрөөнд зурж/харж чадна.
import 'dart:math';
import 'dart:typed_data';

import 'draw_guess_models.dart';

/// Самбарын дотоод нягтрал — бүх client дээр тогтмол (зураасны зузаан, будалт ижил харагдана).
const canvasW = 800;
const canvasH = 600;

/// MS Paint маягийн 20 өнгө (вэб: PALETTE)
const palette = [
  '#000000', '#7f7f7f', '#880015', '#ed1c24', '#ff7f27', '#fff200', '#22b14c', '#00a2e8', '#3f48cc', '#a349a4', //
  '#ffffff', '#c3c3c3', '#b97a57', '#ffaec9', '#ffc90e', '#efe4b0', '#b5e61d', '#99d9ea', '#7092be', '#c8bfe7',
];

/// Бийрийн зузаан (800 өргөнтэй самбарын пикселээр)
const brushSizes = [3, 6, 12, 22];

/// Зураасны хэсгийг дор хаяж ийм давтамжтай илгээнэ (вэб: EMIT_MS)
const emitMs = 45;

/// Будахад ойролцоо өнгийг (anti-alias) хамруулах зөрүү (вэб: FILL_TOLERANCE)
const fillTolerance = 60;

/// Хэт ойрхон цэгүүдийг алгасна (харьцаагаар, квадрат зай)
const minStepSq = 0.000004;

/// Backend нэг op-д 400-аас олон утга хүлээж авахгүй — үүнээс өмнө заавал илгээнэ
const maxPendingValues = 300;

final _rnd = Random();

/// Вэб: `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`
String newOpId() {
  const chars = '0123456789abcdefghijklmnopqrstuvwxyz';
  final suffix = List.generate(6, (_) => chars[_rnd.nextInt(chars.length)]).join();
  return '${DateTime.now().millisecondsSinceEpoch.toRadixString(36)}$suffix';
}

/// 0..1 болгож, 3 оронтой бутархай болгон тоймлоно (вэб: toLocal)
double norm(double v, double extent) {
  final x = extent <= 0 ? 0.0 : (v / extent).clamp(0.0, 1.0);
  return (x * 1000).round() / 1000;
}

/// '#rrggbb' → 0xAARRGGBB
int hexToArgb(String hex) {
  final n = int.tryParse(hex.length == 7 ? hex.substring(1) : '000000', radix: 16) ?? 0;
  return 0xFF000000 | n;
}

/// Ирсэн op-ийг жагсаалтад нэгтгэнэ (вэб: CanvasHandle.apply — ижил id-тай зураас байвал цэгүүдийг залгана).
/// Буцаах: залгасан op-ийн индекс, эсвэл шинээр нэмсэн бол -1.
int mergeOp(List<DrawOp> ops, DrawOp op) {
  if (op.tool != DrawTool.fill) {
    // Ихэвчлэн сүүлийнх — эхлээд түүнийг шалгана
    for (var i = ops.length - 1; i >= 0; i--) {
      final o = ops[i];
      if (o.id == op.id && o.points.length >= 2) {
        o.points.addAll(op.points);
        return i;
      }
    }
  }
  ops.add(op.copy());
  return -1;
}

/// Зурж буй тоглогчийн зураасыг хэсэглэн илгээх (вэб: onPointerDown/Move/Up + flush).
/// Эхний цэгийг даруй илгээнэ, дараа нь [emitMs] тутамд хуримтлагдсан цэгүүдийг ижил id-тай op болгон илгээнэ.
class StrokeBatcher {
  StrokeBatcher({required this.onOp, int Function()? clock}) : _clock = clock ?? _defaultClock;

  final void Function(DrawOp chunk) onOp;
  final int Function() _clock;

  static int _defaultClock() => DateTime.now().millisecondsSinceEpoch;

  /// Одоо зурагдаж буй бүтэн зураас (локал самбарт)
  DrawOp? live;
  double _lx = 0, _ly = 0;
  List<double> _pending = [];
  int _lastEmit = 0;

  bool get active => live != null;

  /// Шинэ зураас — [x],[y] хэвшүүлсэн (norm). Самбарт нэмэх op-ийг буцаана.
  DrawOp begin(DrawTool tool, String color, int size, double x, double y) {
    final op = DrawOp(id: newOpId(), tool: tool, color: color, size: size, points: [x, y]);
    live = op;
    _lx = x;
    _ly = y;
    _pending = [x, y];
    _lastEmit = 0;
    flush();
    return op;
  }

  /// Цэг нэмэх. Шинэ цэг нэмэгдсэн бол true (самбарыг дахин зурна).
  bool move(double x, double y) {
    final op = live;
    if (op == null) return false;
    final dx = x - _lx;
    final dy = y - _ly;
    if (dx * dx + dy * dy < minStepSq) return false;
    op.points.addAll([x, y]);
    _pending.addAll([x, y]);
    _lx = x;
    _ly = y;
    if (_clock() - _lastEmit > emitMs || _pending.length >= maxPendingValues) flush();
    return true;
  }

  void end() {
    flush();
    live = null;
  }

  void cancel() => live = null;

  void flush() {
    final op = live;
    if (op == null || _pending.isEmpty) return;
    onOp(DrawOp(id: op.id, tool: op.tool, color: op.color, size: op.size, points: _pending));
    _pending = [];
    _lastEmit = _clock();
  }

  /// Будах — нэг цэгтэй op, шууд илгээнэ
  DrawOp fill(String color, double x, double y) {
    final op = DrawOp(id: newOpId(), tool: DrawTool.fill, color: color, size: 1, points: [x, y]);
    onOp(op.copy());
    return op;
  }
}

/// Scanline flood fill — RGBA (premultiplied/opaque) буфер дээр. Вэбийн floodFill-тэй ижил алгоритм.
/// Буцаах: ямар нэг пиксел өөрчлөгдсөн бол true.
bool floodFill(Uint8List d, int w, int h, double nx, double ny, String hex) {
  final x0 = (nx * w).floor().clamp(0, w - 1);
  final y0 = (ny * h).floor().clamp(0, h - 1);
  final argb = hexToArgb(hex);
  final tr = (argb >> 16) & 255, tg = (argb >> 8) & 255, tb = argb & 255;
  final si = (y0 * w + x0) * 4;
  final sr = d[si], sg = d[si + 1], sb = d[si + 2];
  if (sr == tr && sg == tg && sb == tb) return false;

  bool match(int p) {
    final i = p * 4;
    return (d[i] - sr).abs() + (d[i + 1] - sg).abs() + (d[i + 2] - sb).abs() <= fillTolerance;
  }

  final visited = Uint8List(w * h);
  final stack = <int>[y0 * w + x0];
  while (stack.isNotEmpty) {
    final p = stack.removeLast();
    final y = p ~/ w;
    var x = p - y * w;
    while (x >= 0 && visited[y * w + x] == 0 && match(y * w + x)) {
      x--;
    }
    x++;
    var spanUp = false;
    var spanDown = false;
    while (x < w && visited[y * w + x] == 0 && match(y * w + x)) {
      final pi = y * w + x;
      visited[pi] = 1;
      d[pi * 4] = tr;
      d[pi * 4 + 1] = tg;
      d[pi * 4 + 2] = tb;
      d[pi * 4 + 3] = 255;
      if (y > 0) {
        final up = pi - w;
        final m = visited[up] == 0 && match(up);
        if (m && !spanUp) {
          stack.add(up);
          spanUp = true;
        } else if (!m) {
          spanUp = false;
        }
      }
      if (y < h - 1) {
        final down = pi + w;
        final m = visited[down] == 0 && match(down);
        if (m && !spanDown) {
          stack.add(down);
          spanDown = true;
        } else if (!m) {
          spanDown = false;
        }
      }
      x++;
    }
  }
  return true;
}
