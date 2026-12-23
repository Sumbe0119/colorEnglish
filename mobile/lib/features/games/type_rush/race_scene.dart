import 'dart:math';

import 'package:flutter/scheduler.dart';
import 'package:material_ui/material_ui.dart';

import '../../../core/theme/app_theme.dart';
import '../core/art/art.dart';
import 'type_rush_logic.dart';

/// Уралдааны зурагт дүрслэл (вэб: components/type-rush/race-scene.tsx → drawCar):
/// дээр нь хотын нарийн зурвас, асфальт замууд (хурдаар гүйх тасархай шугам, хашлага), бариа + далбаа,
/// дугуй нь эргэдэг, бага зэрэг дэвхцэх, утаа, нитро, хурдны зураастай машинууд — жолооч нь робот.
/// Бүгд нэг CustomPainter + өөрийн Ticker (RepaintBoundary) — эцэг widget кадр бүрт дахин build хийхгүй.

// ---------- Кадр бүрийн төлөв ----------

/// Зам бүрийн явц 0..1 + нэг удаагийн эффект (утаа, нитро)
class RaceProgress extends ChangeNotifier {
  RaceProgress(int lanes) : values = List.filled(lanes, 0);

  final List<double> values;
  bool _dirty = false;
  final List<({int lane, int count, double size, bool boost})> _fx = [];

  double operator [](int lane) => values[lane];

  void set(int lane, double v) {
    if (lane < 0 || lane >= values.length) return;
    final x = v.clamp(0.0, 1.0);
    if (values[lane] == x) return;
    values[lane] = x;
    _dirty = true;
  }

  /// Кадрын төгсгөлд нэг удаа мэдэгдэнэ
  void commit() {
    if (!_dirty) return;
    _dirty = false;
    notifyListeners();
  }

  void resetAll() {
    for (var i = 0; i < values.length; i++) {
      values[i] = 0;
    }
    _dirty = false;
    _fx.clear();
    notifyListeners();
  }

  /// Утаа ([count] ширхэг), [boost] бол нитро асна (вэб: emitPuffs / boost)
  void puff(int lane, {int count = 2, double size = 11, bool boost = false}) =>
      _fx.add((lane: lane, count: count, size: size, boost: boost));

  /// Үг дуусахад — хурдаар нь утаа/нитро (вэб: onWord)
  void wordDone(int lane, double cps) {
    final count = cps >= 6 ? 5 : (cps >= 3.5 ? 3 : 2);
    final size = cps >= 6 ? 18.0 : (cps >= 3.5 ? 14.0 : 11.0);
    puff(lane, count: count, size: size, boost: cps >= 3.5);
  }
}

class RaceHud extends ChangeNotifier {
  double timerMs = 0;

  /// Цагийн хязгаартай үед үлдсэн хувь (1 → 0), үгүй бол null
  double? fraction;
  int wpm = 0;
  int accuracy = 100;
  bool urgent = false;

  /// '3' | '2' | '1' | 'GO' | null
  String? countdown;

  void update({double? timerMs, double? fraction, bool clearFraction = false, int? wpm, int? accuracy, bool? urgent}) {
    var changed = false;
    if (timerMs != null && (timerMs / 10).floor() != (this.timerMs / 10).floor()) {
      this.timerMs = timerMs;
      changed = true;
    }
    if (clearFraction && this.fraction != null) {
      this.fraction = null;
      changed = true;
    } else if (fraction != null && (fraction - (this.fraction ?? -1)).abs() > 0.002) {
      this.fraction = fraction;
      changed = true;
    }
    if (wpm != null && wpm != this.wpm) {
      this.wpm = wpm;
      changed = true;
    }
    if (accuracy != null && accuracy != this.accuracy) {
      this.accuracy = accuracy;
      changed = true;
    }
    if (urgent != null && urgent != this.urgent) {
      this.urgent = urgent;
      changed = true;
    }
    if (changed) notifyListeners();
  }

  void setCountdown(String? step) {
    if (countdown == step) return;
    countdown = step;
    notifyListeners();
  }

  void reset({double timerMs = 0, double? fraction}) {
    this.timerMs = timerMs;
    this.fraction = fraction;
    wpm = 0;
    accuracy = 100;
    urgent = false;
    countdown = null;
    notifyListeners();
  }
}

class TrackLane {
  const TrackLane({required this.name, this.tag, this.sub, this.isPlayer = false, this.dim = false, this.place});

  final String name;

  /// 'ТА' | 'БОТ' | 'ТОГЛОГЧ'
  final String? tag;
  final String? sub;
  final bool isPlayer;

  /// Хоосон зам (онлайн lobby-д бот ороогүй)
  final bool dim;

  /// Бариа хүрсэн байр
  final int? place;
}

// ---------- Машин (вэб: drawCar) ----------

RRect _rr(double x, double y, double w, double h, double r) =>
    RRect.fromRectAndRadius(Rect.fromLTWH(x, y, w, h), Radius.circular(r));

/// Машиныг зурна. [origin] = машины доод төв (дугуйны суурь), [s] = масштаб (дизайн: 104×45).
/// [driver] өгвөл бүхээгт робот жолооч (биеийн өнгө = машины өнгө).
void paintCar(
  Canvas canvas,
  Offset origin,
  double s,
  RaceCar car, {
  double t = 0,
  double wheelRot = 0,
  double boost = 0,
  bool dim = false,
  bool headlights = false,
  RobotMood? driver = RobotMood.idle,
}) {
  final color = Color(car.color);
  final dark = Color(car.dark);
  canvas.save();
  canvas.translate(origin.dx, origin.dy);
  canvas.scale(s);
  if (dim) canvas.saveLayer(null, Paint()..color = const Color(0x59000000));
  final p = Paint()..isAntiAlias = true;

  // Сүүдэр
  p.color = const Color(0x61000000);
  canvas.drawOval(Rect.fromCenter(center: const Offset(0, 1.5), width: 104, height: 10), p);

  // Нитро дөл
  if (boost > 0) {
    final fl = 18 + boost * 30 + sin(t / 22) * 5;
    canvas.save();
    canvas.translate(-52, -15);
    for (final (col, k) in const [(Color(0xD94F8CFF), 1.0), (Color(0xE6FF9A6B), 0.72), (Color(0xF2FFF1A0), 0.42)]) {
      p.color = col;
      canvas.drawPath(
        Path()
          ..moveTo(0, -7 * k)
          ..lineTo(-fl * k, sin(t / 30) * 2)
          ..lineTo(0, 7 * k)
          ..close(),
        p,
      );
    }
    canvas.restore();
  }

  // Арын далавч
  p.color = dark;
  canvas.drawRRect(_rr(-54, -40, 12, 4, 1.5), p);
  canvas.drawRect(const Rect.fromLTWH(-47, -36, 3, 10), p);

  // Их бие
  p.color = color;
  canvas.drawPath(
    Path()
      ..moveTo(-50, -26)
      ..lineTo(-50, -9)
      ..quadraticBezierTo(-50, -5, -46, -5)
      ..lineTo(46, -5)
      ..quadraticBezierTo(50, -5, 50, -9)
      ..lineTo(50, -17)
      ..quadraticBezierTo(50, -26, 40, -27)
      ..lineTo(-44, -27)
      ..quadraticBezierTo(-50, -27, -50, -26)
      ..close(),
    p,
  );
  // Бүхээг
  final cabin = Path()
    ..moveTo(-32, -27)
    ..lineTo(-22, -43)
    ..lineTo(16, -43)
    ..lineTo(32, -27)
    ..close();
  p.color = dark;
  canvas.drawPath(cabin, p);
  final rearGlass = Path()
    ..moveTo(-27, -28)
    ..lineTo(-20, -40)
    ..lineTo(-4, -40)
    ..lineTo(-4, -28)
    ..close();
  final frontGlass = Path()
    ..moveTo(1, -28)
    ..lineTo(1, -40)
    ..lineTo(14, -40)
    ..lineTo(26, -28)
    ..close();
  p.color = const Color(0xFFA9DDFF);
  canvas.drawPath(rearGlass, p);
  p.color = const Color(0xFFC8ECFF);
  canvas.drawPath(frontGlass, p);

  // Жолооч — робот толгой цонхон дотор, антенн нь дээвэр дээгүүр цухуйна
  if (driver != null) {
    canvas.save();
    canvas.clipRect(const Rect.fromLTRB(-30, -64, 30, -27.5));
    paintRobot(canvas, const Offset(-1, -10.5), scale: 0.5, t: t, mood: driver, body: color, antenna: RobotPalette.modifier);
    canvas.restore();
    // Шилний гялбаа робот дээгүүр
    p.color = Colors.white.withValues(alpha: 0.18);
    canvas.drawPath(frontGlass, p);
  }

  // Гялбаа, уралдааны зураас, доод хэсэг
  p.color = Colors.white.withValues(alpha: 0.16);
  canvas.drawPath(
    Path()
      ..moveTo(-48, -26)
      ..lineTo(44, -26)
      ..lineTo(46, -20)
      ..lineTo(-49, -20)
      ..close(),
    p,
  );
  p.color = Colors.white.withValues(alpha: 0.55);
  canvas.drawRect(const Rect.fromLTWH(-44, -16, 86, 2.5), p);
  p.color = Colors.black.withValues(alpha: 0.3);
  canvas.drawRect(const Rect.fromLTWH(-48, -10, 96, 5), p);

  // Гэрэл
  p.color = const Color(0xFFFFF4B0);
  canvas.drawRRect(_rr(44, -24, 6, 5, 1.5), p);
  if (headlights) {
    p.shader = const LinearGradient(colors: [Color(0x73FFF4B0), Color(0x00FFF4B0)])
        .createShader(const Rect.fromLTWH(50, -34, 60, 26));
    canvas.drawPath(
      Path()
        ..moveTo(50, -24)
        ..lineTo(110, -34)
        ..lineTo(110, -8)
        ..lineTo(50, -18)
        ..close(),
      p,
    );
    p.shader = null;
  }
  p.color = boost > 0 ? const Color(0xFFFF9A6B) : const Color(0xFFFF3B3B);
  canvas.drawRRect(_rr(-50, -24, 4, 5, 1.2), p);

  // Дугуй (эргэнэ)
  final spoke = Paint()
    ..color = const Color(0xFF2A2F39)
    ..strokeWidth = 1.6
    ..isAntiAlias = true;
  for (final wx in const [-30.0, 29.0]) {
    final c = Offset(wx, -8);
    p.color = const Color(0xFF15181F);
    canvas.drawCircle(c, 10, p);
    p.color = const Color(0xFF9AA3B2);
    canvas.drawCircle(c, 5.5, p);
    for (var k = 0; k < 3; k++) {
      final a = wheelRot + k * pi * 2 / 3;
      canvas.drawLine(c, c + Offset(cos(a) * 5, sin(a) * 5), spoke);
    }
    p.color = const Color(0xFFE6ECF5);
    canvas.drawCircle(c, 1.6, p);
  }

  if (dim) canvas.restore();
  canvas.restore();
}

/// Нэг машин (сонголтын хавтан, үр дүн) — бүхээгт робот
class CarGlyph extends StatelessWidget {
  const CarGlyph({super.key, required this.car, this.width = 44, this.dim = false, this.driver = RobotMood.idle});

  final RaceCar car;
  final double width;
  final bool dim;
  final RobotMood? driver;

  @override
  Widget build(BuildContext context) => SizedBox(
        width: width,
        height: width * 0.56,
        child: CustomPaint(painter: _GlyphPainter(car, dim, driver)),
      );
}

class _GlyphPainter extends CustomPainter {
  _GlyphPainter(this.car, this.dim, this.driver);

  final RaceCar car;
  final bool dim;
  final RobotMood? driver;

  @override
  void paint(Canvas canvas, Size size) {
    final s = size.width / 108;
    paintCar(canvas, Offset(size.width / 2 + 2 * s, size.height - 6 * s), s, car, dim: dim, driver: driver, t: 1200);
  }

  @override
  bool shouldRepaint(_GlyphPainter old) => old.car != car || old.dim != dim || old.driver != driver;
}

// ---------- Зам ----------

class _Puff {
  _Puff(this.pos, this.vel, this.r, this.life);

  Offset pos;
  Offset vel;
  double r;
  final double life;
  double age = 0;
}

/// Байршлын тооцоо (painter ба давхаргын widget-үүд хуваалцана)
class _Geo {
  _Geo(this.w, this.lanes, this.laneH, double? band)
      : bandH = band ?? (laneH * 1.3).clamp(22.0, 46.0),
        kerbH = max(4.0, laneH * 0.2),
        s = laneH * 0.86 / 46 {
    carW = 104 * s;
    startX = 8 + carW;
    finishX = w - 18;
  }

  final double w;
  final int lanes;
  final double laneH;
  final double bandH;
  final double kerbH;
  final double s;
  late final double carW;
  late final double startX;
  late final double finishX;

  double get lanesTop => bandH + kerbH;
  double get height => bandH + kerbH * 2 + lanes * laneH;
  double get travel => max(1, finishX - startX);
  double laneTop(int i) => lanesTop + i * laneH;
  double laneMid(int i) => laneTop(i) + laneH / 2;

  /// Машины урд хэсгийн x
  double front(double p) => startX + p * travel;

  static double heightFor(int lanes, double laneH, {double? band}) => _Geo(400, lanes, laneH, band).height;
}

/// Уралдааны үзэгдэл. Өндөр нь [laneHeight]-ээс хамаарна (гар нээгдэхэд нарийсна).
class RaceScene extends StatefulWidget {
  const RaceScene({
    super.key,
    required this.cars,
    required this.lanes,
    required this.progress,
    required this.hud,
    this.laneHeight = 28,
    this.bandHeight,
    this.running = false,
    this.onTap,
  });

  final List<RaceCar> cars;
  final List<TrackLane> lanes;
  final RaceProgress progress;
  final RaceHud hud;
  final double laneHeight;

  /// Хотын зурвасны өндөр (null = замын өндрөөс)
  final double? bandHeight;

  /// Уралдаан явж байна — зам гүйнэ, утаа гарна
  final bool running;
  final VoidCallback? onTap;

  static double heightFor(int lanes, double laneH, {double? band}) => _Geo.heightFor(lanes, laneH, band: band);

  @override
  State<RaceScene> createState() => _RaceSceneState();
}

class _RaceSceneState extends State<RaceScene> with SingleTickerProviderStateMixin {
  late final Ticker _ticker = createTicker(_tick);
  final _frame = ValueNotifier<int>(0);
  final _rnd = Random();
  final List<_Puff> _puffs = [];
  late List<double> _disp, _speed, _wheel, _boost, _nextPuff;
  double _t = 0;
  Duration _last = Duration.zero;
  double _road = 0;
  double _roadSpeed = 0;
  double _width = 360;

  @override
  void initState() {
    super.initState();
    final n = widget.lanes.length;
    _disp = List.filled(n, 0);
    _speed = List.filled(n, 0);
    _wheel = List.filled(n, 0);
    _boost = List.filled(n, 0);
    _nextPuff = List.filled(n, 0);
    for (var i = 0; i < n; i++) {
      _disp[i] = widget.progress.values.length > i ? widget.progress[i] : 0;
    }
    _ticker.start();
  }

  @override
  void dispose() {
    _ticker.dispose();
    _frame.dispose();
    super.dispose();
  }

  _Geo get _geo => _Geo(_width, widget.lanes.length, widget.laneHeight, widget.bandHeight);

  void _tick(Duration elapsed) {
    final dt = _last == Duration.zero ? 1 / 60 : min(0.05, (elapsed - _last).inMicroseconds / 1e6);
    _last = elapsed;
    _t = elapsed.inMicroseconds / 1000;
    final g = _geo;
    final prog = widget.progress;
    final n = min(_disp.length, prog.values.length);

    var moving = 0;
    var sum = 0.0;
    for (var i = 0; i < n; i++) {
      final target = prog[i];
      final prev = _disp[i];
      var d = prev;
      if (target < d - 0.05) {
        d = target; // шинэ уралдаан — гараан руу шууд
      } else {
        d += (target - d) * min(1.0, dt * 12);
        if ((target - d).abs() < 0.0005) d = target;
      }
      _disp[i] = d;
      final v = (d - prev) / dt * g.travel; // px/сек
      _speed[i] += (max(0.0, v) - _speed[i]) * 0.12;
      _boost[i] = max(0, _boost[i] - dt / 0.9);
      final active = d < 1 && !widget.lanes[i].dim;
      if (widget.running && active) {
        _wheel[i] += (_roadSpeed + _speed[i]) * dt / (10 * g.s);
        if (d > 0.002) {
          moving++;
          sum += _speed[i];
          if (_t > _nextPuff[i]) {
            _nextPuff[i] = _t + (_speed[i] > 40 ? 260 : 560) + _rnd.nextDouble() * 300;
            _spawnPuffs(g, i, 1, 9);
          }
        }
      } else if (_speed[i] > 1) {
        _wheel[i] += _speed[i] * dt / (10 * g.s);
      }
    }

    // Үг дуусах / нитро
    for (final fx in prog._fx) {
      if (fx.lane < 0 || fx.lane >= n) continue;
      if (fx.boost) _boost[fx.lane] = 1;
      _spawnPuffs(g, fx.lane, fx.count, fx.size);
    }
    prog._fx.clear();

    final roadTarget = widget.running ? 60 + (moving > 0 ? sum / moving : 0) * 1.6 : 0.0;
    _roadSpeed += (roadTarget - _roadSpeed) * min(1.0, dt * 2.5);
    _road += _roadSpeed * dt;

    for (final p in _puffs) {
      p.age += dt;
      p.pos += p.vel * dt;
      p.vel = Offset(p.vel.dx * (1 - 1.4 * dt), p.vel.dy * (1 - 1.4 * dt));
      p.r += dt * 10 * g.s * 1.6;
    }
    _puffs.removeWhere((p) => p.age >= p.life);
    _frame.value++;
  }

  void _spawnPuffs(_Geo g, int lane, int count, double size) {
    if (_puffs.length > 80) return;
    final rear = Offset(g.front(_disp[lane]) - g.carW + 2 * g.s, g.laneMid(lane) + g.laneH * 0.18);
    for (var k = 0; k < count; k++) {
      _puffs.add(_Puff(
        rear + Offset(-_rnd.nextDouble() * 4, (_rnd.nextDouble() - 0.5) * 4),
        Offset(-30 - _rnd.nextDouble() * 50 - _roadSpeed * 0.4, -6 - _rnd.nextDouble() * 10),
        size * g.s * (0.35 + _rnd.nextDouble() * 0.3),
        0.7 + _rnd.nextDouble() * 0.5,
      ));
    }
  }

  @override
  Widget build(BuildContext context) {
    final night = Theme.of(context).brightness == Brightness.dark;
    return LayoutBuilder(
      builder: (context, cons) {
        _width = cons.maxWidth;
        final g = _geo;
        return GestureDetector(
          behavior: HitTestBehavior.opaque,
          onTap: widget.onTap,
          child: SizedBox(
            height: g.height,
            child: ClipRRect(
              borderRadius: BorderRadius.circular(18),
              child: Stack(
                children: [
                  Positioned.fill(
                    child: RepaintBoundary(
                      child: CustomPaint(painter: _ScenePainter(this, night: night)),
                    ),
                  ),
                  // Байрын тэмдэг — бариа хүрмэгц "пүмп"
                  for (var i = 0; i < widget.lanes.length; i++)
                    if (widget.lanes[i].place != null)
                      Positioned(
                        left: g.finishX - g.carW - g.laneH * 0.95,
                        top: g.laneTop(i) + g.laneH * 0.08,
                        width: g.laneH * 0.84,
                        height: g.laneH * 0.84,
                        child: PopIn(
                          key: ValueKey('place-$i-${widget.lanes[i].place}'),
                          child: _PlaceBadge(place: widget.lanes[i].place!, size: g.laneH * 0.84),
                        ),
                      ),
                  Positioned.fill(
                    top: g.lanesTop,
                    child: IgnorePointer(
                      child: ListenableBuilder(
                        listenable: widget.hud,
                        builder: (context, _) {
                          final step = widget.hud.countdown;
                          if (step == null) return const SizedBox.shrink();
                          return Center(
                            child: TrafficLight(step: step, size: (g.laneH * widget.lanes.length * 0.2).clamp(14.0, 30.0)),
                          );
                        },
                      ),
                    ),
                  ),
                ],
              ),
            ),
          ),
        );
      },
    );
  }
}

class _ScenePainter extends CustomPainter {
  _ScenePainter(this.st, {required this.night}) : super(repaint: st._frame);

  final _RaceSceneState st;
  final bool night;

  static final Map<String, TextPainter> _labels = {};

  TextPainter _label(String text, double size, bool bold) {
    final key = '$text|${size.toStringAsFixed(1)}|$bold';
    return _labels.putIfAbsent(key, () {
      if (_labels.length > 60) _labels.clear();
      return TextPainter(
        text: TextSpan(
          text: text,
          style: body(size, bold: bold, color: Colors.white.withValues(alpha: bold ? 0.62 : 0.4), height: 1.1),
        ),
        textDirection: TextDirection.ltr,
        maxLines: 1,
        ellipsis: '…',
      );
    });
  }

  @override
  void paint(Canvas canvas, Size size) {
    final w = size.width;
    final scene = st.widget;
    final g = _Geo(w, scene.lanes.length, scene.laneHeight, scene.bandHeight);
    final t = st._t;
    final p = Paint()..isAntiAlias = true;

    // --- Хотын зурвас (art kit-ийн BackdropPainter-ийг багасгаж, доод хэсгийг харуулна) ---
    canvas.save();
    canvas.clipRect(Rect.fromLTWH(0, 0, w, g.bandH));
    const virtualH = 200.0;
    final visible = (g.bandH * 3.2).clamp(110.0, virtualH);
    final sc = g.bandH / visible;
    canvas.translate(0, -(virtualH - visible) * sc);
    canvas.scale(sc);
    BackdropPainter(t: t, night: night, groundFraction: 1, camera: st._road * 0.5 + t / 1000 * 8)
        .paint(canvas, Size(w / sc, virtualH));
    canvas.restore();

    // --- Хашлага (улаан/цагаан) ---
    final top = g.bandH;
    final bottom = g.height - g.kerbH;
    const kerbBlock = 14.0;
    final kOff = st._road % (kerbBlock * 2);
    for (final y in [top, bottom]) {
      p.color = const Color(0xFFF2F4F8);
      canvas.drawRect(Rect.fromLTWH(0, y, w, g.kerbH), p);
      p.color = const Color(0xFFE5484D);
      for (var x = -kOff; x < w; x += kerbBlock * 2) {
        canvas.drawRect(Rect.fromLTWH(x, y, kerbBlock, g.kerbH), p);
      }
    }

    // --- Асфальт ---
    final asphalt = Rect.fromLTWH(0, g.lanesTop, w, g.laneH * scene.lanes.length);
    p.shader = LinearGradient(
      begin: Alignment.topCenter,
      end: Alignment.bottomCenter,
      colors: night ? const [Color(0xFF2A3040), Color(0xFF1C202A)] : const [Color(0xFF737B8C), Color(0xFF636B7C)],
    ).createShader(asphalt);
    canvas.drawRect(asphalt, p);
    p.shader = null;

    // Замын тодруулга (тоглогч) / хоосон зам
    for (var i = 0; i < scene.lanes.length; i++) {
      final lane = scene.lanes[i];
      final r = Rect.fromLTWH(0, g.laneTop(i), w, g.laneH);
      if (lane.isPlayer) {
        p.color = const Color(0xFF4F8CFF).withValues(alpha: 0.22);
        canvas.drawRect(r, p);
        p.color = const Color(0xFF6BA0FF).withValues(alpha: 0.9);
        canvas.drawRect(Rect.fromLTWH(0, r.top, 3, r.height), p);
      } else if (lane.dim) {
        p.color = Colors.black.withValues(alpha: 0.22);
        canvas.drawRect(r, p);
      }
    }

    // Тасархай шугам — хурдаар гүйнэ
    const dash = 14.0, gap = 12.0;
    final dOff = st._road % (dash + gap);
    p.color = Colors.white.withValues(alpha: 0.5);
    for (var i = 1; i < scene.lanes.length; i++) {
      final y = g.laneTop(i) - 0.8;
      for (var x = -dOff; x < w; x += dash + gap) {
        canvas.drawRect(Rect.fromLTWH(x, y, dash, 1.6), p);
      }
    }

    // Замд будсан нэр
    final labelSize = (g.laneH * 0.36).clamp(9.0, 13.0);
    for (var i = 0; i < scene.lanes.length; i++) {
      final lane = scene.lanes[i];
      if (lane.name.isEmpty) continue;
      final text = [
        if (lane.tag != null && lane.tag!.isNotEmpty) lane.tag!,
        lane.name,
        ?lane.sub,
      ].join(' · ');
      final tp = _label(text, labelSize, lane.isPlayer)..layout(maxWidth: max(10.0, g.travel * 0.7));
      tp.paint(canvas, Offset(g.startX + g.travel * 0.18, g.laneMid(i) - tp.height / 2));
    }

    // Гараа
    p.color = Colors.white.withValues(alpha: 0.75);
    canvas.drawRect(Rect.fromLTWH(g.startX + 2, g.lanesTop, 2.5, asphalt.height), p);

    // Бариа — даамын зурвас
    final cell = max(4.0, g.laneH / 3.2);
    final fx = g.finishX + 2;
    for (var r = 0; r * cell < asphalt.height; r++) {
      for (var c = 0; c < 2; c++) {
        p.color = (r + c).isEven ? Colors.white : const Color(0xFF15181F);
        canvas.drawRect(
          Rect.fromLTWH(fx + c * cell, g.lanesTop + r * cell, cell, min(cell, asphalt.bottom - (g.lanesTop + r * cell))),
          p,
        );
      }
    }
    // Далбаатай шон (хотын зурвас дээр намирна)
    final poleX = fx + cell;
    p.color = const Color(0xFFB8C2D3);
    canvas.drawRect(Rect.fromLTWH(poleX - 1, g.bandH * 0.12, 2, g.bandH * 0.88 + g.kerbH), p);
    final fw = min(28.0, g.bandH * 0.8);
    final fh = fw * 0.62;
    final flag = Path()..moveTo(poleX + 1, g.bandH * 0.12);
    for (var k = 0; k <= 6; k++) {
      final x = -k / 6 * fw;
      flag.lineTo(poleX + x, g.bandH * 0.12 + sin(t / 160 + k * 0.9) * 2 * (k / 6));
    }
    for (var k = 6; k >= 0; k--) {
      final x = -k / 6 * fw;
      flag.lineTo(poleX + x, g.bandH * 0.12 + fh + sin(t / 160 + k * 0.9) * 2 * (k / 6));
    }
    flag.close();
    p.color = Colors.white;
    canvas.drawPath(flag, p);
    canvas.save();
    canvas.clipPath(flag);
    p.color = const Color(0xFF15181F);
    final fc = fh / 3;
    for (var r = 0; r < 3; r++) {
      for (var c = 0; c * fc < fw + fc; c++) {
        if ((r + c).isOdd) continue;
        canvas.drawRect(Rect.fromLTWH(poleX - fw - 2 + c * fc, g.bandH * 0.12 - 2 + r * fc, fc, fc), p);
      }
    }
    canvas.restore();

    // --- Утаа ---
    for (final puff in st._puffs) {
      final a = (1 - puff.age / puff.life).clamp(0.0, 1.0);
      p.color = (night ? const Color(0xFFCDD6E4) : Colors.white).withValues(alpha: a * (night ? 0.4 : 0.7));
      canvas.drawCircle(puff.pos, puff.r, p);
    }

    // --- Машинууд (дээрээс доош — доод зам нь урд харагдана) ---
    final cars = scene.cars;
    for (var i = 0; i < scene.lanes.length; i++) {
      final lane = scene.lanes[i];
      if (lane.dim || cars.isEmpty) continue;
      final d = st._disp[i];
      final front = g.front(d);
      final moving = scene.running && d > 0.002 && d < 1;
      final bounce = moving ? sin(t / 70 + i * 1.7) * max(0.6, g.laneH * 0.035) : 0.0;
      final base = Offset(front - 50 * g.s, g.laneMid(i) + 21 * g.s + bounce);
      final boost = st._boost[i];
      final fast = boost > 0.15 || st._speed[i] > 90;
      if (fast && moving) {
        // Хурдны зураас
        final sp = Paint()
          ..color = Colors.white.withValues(alpha: 0.5 * max(boost, 0.5))
          ..strokeWidth = max(1.0, g.laneH * 0.05)
          ..strokeCap = StrokeCap.round;
        for (var k = 0; k < 3; k++) {
          final y = g.laneMid(i) - g.laneH * 0.22 + k * g.laneH * 0.2;
          final len = g.carW * (0.35 + ((t / 90 + k * 0.37) % 1) * 0.4);
          final x0 = front - g.carW - 6 - k * 3;
          canvas.drawLine(Offset(x0 - len, y), Offset(x0, y), sp);
        }
      }
      final mood = lane.place == 1 ? RobotMood.happy : (lane.place != null ? RobotMood.idle : (boost > 0.3 ? RobotMood.jump : RobotMood.idle));
      paintCar(
        canvas,
        base,
        g.s,
        cars[i % cars.length],
        t: t,
        wheelRot: st._wheel[i],
        boost: moving ? boost : 0,
        headlights: night,
        driver: mood,
      );
    }
  }

  @override
  bool shouldRepaint(_ScenePainter old) => old.night != night || old.st != st;
}

class _PlaceBadge extends StatelessWidget {
  const _PlaceBadge({required this.place, required this.size});

  final int place;
  final double size;

  @override
  Widget build(BuildContext context) {
    final (bg, fg) = switch (place) {
      1 => (const Color(0xFFFFD166), const Color(0xFF3A2A00)),
      2 => (const Color(0xFFDCE3EE), const Color(0xFF1E293B)),
      3 => (const Color(0xFFE0975E), const Color(0xFF3A1A05)),
      _ => (const Color(0xFF3D5070), Colors.white),
    };
    return Container(
      decoration: BoxDecoration(
        color: bg,
        shape: BoxShape.circle,
        border: Border.all(color: Colors.white, width: max(1.2, size * 0.08)),
        boxShadow: [BoxShadow(color: bg.withValues(alpha: 0.7), blurRadius: size * 0.4)],
      ),
      alignment: Alignment.center,
      child: Text('$place', style: display(size * 0.55, weight: FontWeight.w900, color: fg, height: 1)),
    );
  }
}

/// 3-2-1-GO гэрлэн дохио (F1 маяг: улаан гэрэл нэг нэгээр асаад, GO-д бүгд ногоон)
class TrafficLight extends StatelessWidget {
  const TrafficLight({super.key, required this.step, this.size = 24});

  final String step;
  final double size;

  @override
  Widget build(BuildContext context) {
    final go = step == 'GO';
    final lit = go ? 3 : switch (step) { '3' => 1, '2' => 2, _ => 3 };
    const red = Color(0xFFFF4D4D);
    const green = Color(0xFF3DDC97);
    return PopIn(
      key: ValueKey(step),
      from: 0.6,
      duration: const Duration(milliseconds: 300),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Container(
            padding: EdgeInsets.all(size * 0.22),
            decoration: BoxDecoration(
              color: const Color(0xF0151A24),
              borderRadius: BorderRadius.circular(size * 0.6),
              border: Border.all(color: const Color(0xFF3D5070), width: 2),
              boxShadow: const [BoxShadow(color: Color(0x66000000), blurRadius: 12, offset: Offset(0, 4))],
            ),
            child: Row(
              mainAxisSize: MainAxisSize.min,
              children: [
                for (var i = 0; i < 3; i++)
                  Container(
                    width: size,
                    height: size,
                    margin: EdgeInsets.symmetric(horizontal: size * 0.12),
                    decoration: BoxDecoration(
                      shape: BoxShape.circle,
                      color: i < lit ? (go ? green : red) : const Color(0xFF2A3040),
                      boxShadow: i < lit ? [BoxShadow(color: (go ? green : red).withValues(alpha: 0.8), blurRadius: size * 0.7)] : null,
                    ),
                  ),
              ],
            ),
          ),
          SizedBox(width: size * 0.4),
          Text(
            go ? 'GO!' : step,
            style: display(size * 1.9, weight: FontWeight.w900, color: go ? green : const Color(0xFFFFD166), height: 1).copyWith(
              shadows: const [Shadow(color: Color(0xAA000000), blurRadius: 8, offset: Offset(0, 3))],
            ),
          ),
        ],
      ),
    );
  }
}

// ---------- Цэс, үр дүнгийн зураг ----------

/// Үр дүнгийн тавцан: шилдэг 3 машины робот (1-р байр баяртай), тоглогч тавцангүй бол хажууд нь гунигтай.
class RacePodium extends StatelessWidget {
  const RacePodium({super.key, required this.rows, required this.cars, this.height = 196});

  final List<StandingRow> rows;
  final List<RaceCar> cars;
  final double height;

  @override
  Widget build(BuildContext context) {
    final sorted = sortStandings(rows);
    final finishers = sorted.where((r) => r.time != null).take(3).toList();
    final playerIdx = sorted.indexWhere((r) => r.isPlayer);
    final player = playerIdx >= 0 ? sorted[playerIdx] : null;
    final playerOnPodium = player != null && finishers.contains(player);
    final lastFinisher = sorted.where((r) => r.time != null).lastOrNull;

    Color carColor(StandingRow r) => Color(cars[r.lane % cars.length].color);
    // Тавцангийн дараалал: 2 · 1 · 3
    final order = [if (finishers.length > 1) 1, if (finishers.isNotEmpty) 0, if (finishers.length > 2) 2];
    const heights = [62.0, 44.0, 30.0];
    const medal = [Color(0xFFFFD166), Color(0xFFDCE3EE), Color(0xFFE0975E)];

    Widget column(int place) {
      final r = finishers[place];
      final mood = place == 0
          ? RobotMood.happy
          : (r == lastFinisher && sorted.length > 2 ? RobotMood.sad : RobotMood.idle);
      return PopIn(
        delay: Duration(milliseconds: 150 + (2 - place) * 160),
        child: SizedBox(
          width: 82,
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              Robot(size: place == 0 ? 70 : 58, mood: mood, body: carColor(r), antenna: medal[place]),
              Container(
                height: heights[place],
                margin: const EdgeInsets.symmetric(horizontal: 3),
                decoration: BoxDecoration(
                  gradient: LinearGradient(
                    begin: Alignment.topCenter,
                    end: Alignment.bottomCenter,
                    colors: [medal[place], Color.lerp(medal[place], Colors.black, 0.25)!],
                  ),
                  borderRadius: const BorderRadius.vertical(top: Radius.circular(10)),
                ),
                alignment: Alignment.topCenter,
                padding: const EdgeInsets.only(top: 3),
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Text('${place + 1}', style: display(20, weight: FontWeight.w900, color: const Color(0xFF1E1A10), height: 1)),
                    if (heights[place] > 36)
                      Padding(
                        padding: const EdgeInsets.symmetric(horizontal: 4),
                        child: Text(
                          r.isPlayer ? 'Та' : r.name,
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: body(11, bold: true, color: const Color(0xFF2A2410), height: 1.2),
                        ),
                      ),
                  ],
                ),
              ),
            ],
          ),
        ),
      );
    }

    return ClipRRect(
      borderRadius: BorderRadius.circular(22),
      child: SizedBox(
        height: height,
        child: SceneBackdrop(
          groundFraction: 0.84,
          drift: 10,
          child: Stack(
            children: [
              Positioned(
                left: 0,
                // Тоглогчийн робот баруун талд зогсох бол тавцанг зүүн тийш шилжүүлнэ
                right: player != null && !playerOnPodium ? 60 : 0,
                bottom: height * 0.16,
                child: Row(
                  mainAxisAlignment: MainAxisAlignment.center,
                  crossAxisAlignment: CrossAxisAlignment.end,
                  children: [for (final i in order) column(i)],
                ),
              ),
              if (player != null && !playerOnPodium)
                Positioned(
                  right: 14,
                  bottom: height * 0.16,
                  child: PopIn(
                    delay: const Duration(milliseconds: 700),
                    child: Column(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        Robot(size: 50, mood: RobotMood.sad, body: carColor(player), antenna: RobotPalette.danger),
                        const SizedBox(height: 2),
                        Container(
                          padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 1),
                          decoration: BoxDecoration(color: const Color(0xFF4F8CFF), borderRadius: BorderRadius.circular(6)),
                          child: Text('ТА', style: display(10.5, color: const Color(0xFF070A12))),
                        ),
                      ],
                    ),
                  ),
                ),
            ],
          ),
        ),
      ),
    );
  }
}

/// Хотын дэвсгэр дээр 5 өнгийн робот (онлайн цэсний толгой)
class RobotCrew extends StatelessWidget {
  const RobotCrew({super.key, required this.cars, this.height = 132, this.highlight});

  final List<RaceCar> cars;
  final double height;

  /// Энэ индекстэй робот үсэрнэ (жишээ нь сонгосон машин)
  final int? highlight;

  @override
  Widget build(BuildContext context) {
    return ClipRRect(
      borderRadius: BorderRadius.circular(22),
      child: SizedBox(
        height: height,
        child: SceneBackdrop(
          groundFraction: 0.82,
          drift: 14,
          child: Align(
            alignment: Alignment.bottomCenter,
            child: Padding(
              padding: EdgeInsets.only(bottom: height * 0.18 - 2),
              child: Row(
                mainAxisAlignment: MainAxisAlignment.spaceEvenly,
                crossAxisAlignment: CrossAxisAlignment.end,
                children: [
                  for (var i = 0; i < cars.length; i++)
                    PopIn(
                      delay: Duration(milliseconds: 80 * i),
                      child: Robot(
                        size: height * (i == highlight ? 0.62 : 0.52),
                        mood: i == highlight ? RobotMood.jump : (i.isEven ? RobotMood.happy : RobotMood.idle),
                        body: Color(cars[i].color),
                        antenna: Color(cars[i].dark),
                        facing: i < cars.length / 2 ? 1 : -1,
                      ),
                    ),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }
}
