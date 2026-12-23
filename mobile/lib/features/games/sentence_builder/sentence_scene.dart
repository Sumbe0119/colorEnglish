// "Өгүүлбэр бүтээх"-ийн дүр зураг (вэб: components/sentence-builder/game-scene.tsx-ийн тавцан/робот хэсэг).
// Ар дэвсгэр (хот, тэнгэр) + 10 тавцан хажуу тийш гүйлгэгдэнэ, камер роботыг дагана.
// Зөв хариулбал робот баярлан үсэрч, дараагийн раунд эхлэхэд дараагийн тавцан руу нуман замаар үсэрнэ
// (squash/stretch). Цаг дуусвал тавцан хагарч, робот эргэлдэн унана. Сүүлийн тавцанд туг.
// Нэг Ticker + нэг CustomPainter (repaint: ValueNotifier) — дэлгэцийн бусад хэсэг frame бүрт rebuild хийгдэхгүй.
import 'dart:math' as math;

import 'package:flutter/scheduler.dart';
import 'package:material_ui/material_ui.dart';

import '../../../core/theme/app_colors.dart';
import '../core/art/art.dart';

enum SceneStatus { typing, correct, fall, win }

class SentenceScene extends StatefulWidget {
  const SentenceScene({
    super.key,
    required this.total,
    required this.idx,
    required this.passed,
    required this.status,
    required this.remainMs,
    required this.roundMs,
    this.popupId = 0,
    this.popupText,
    this.comboText,
  });

  final int total;
  final int idx;
  final int passed;
  final SceneStatus status;

  /// Үлдсэн хугацаа — frame бүрт уншина (setState хэрэггүй)
  final double Function() remainMs;
  final int roundMs;

  /// Солигдох бүрт роботын дээр "+оноо" хөвнө
  final int popupId;
  final String? popupText;
  final String? comboText;

  @override
  State<SentenceScene> createState() => _SentenceSceneState();
}

class _Debris {
  _Debris(this.pos, this.vel, this.color, this.size, this.life);

  Offset pos;
  Offset vel;
  final Color color;
  final double size;
  final double life;
  double age = 0;
}

/// Frame хооронд хадгалагдах төлөв (painter дотор алхам бүрт шинэчлэгдэнэ)
class _SceneModel {
  _SceneModel(int idx) : heroPos = idx.toDouble();

  /// Тавцангийн индексээр (0..total-1) — пиксел биш, хэмжээнээс хамаарахгүй
  double heroPos;
  ({double from, double to, double start})? jump;
  double? fallStart;
  bool fell = false;
  double feedbackStart = -1e9;
  double landedAt = -1e9;
  double? cam;
  double last = 0;
  double shakeAmp = 0;
  double shakeStart = 0;
  final debris = <_Debris>[];
  final rnd = math.Random();

  /// Сүүлийн frame-ийн роботын хөлийн байрлал (popup-д)
  Offset heroScreen = Offset.zero;
  double robotH = 70;

  void jumpTo(int idx, double now) {
    final to = idx.toDouble();
    if ((to - heroPos).abs() < 0.01 && jump == null) return;
    if (to > heroPos && to - heroPos <= 1.01) {
      jump = (from: heroPos, to: to, start: now);
    } else {
      heroPos = to;
      jump = null;
    }
  }
}

class _SentenceSceneState extends State<SentenceScene> with SingleTickerProviderStateMixin {
  late final Ticker _ticker;
  final _time = ValueNotifier<double>(0);
  late final _SceneModel _m = _SceneModel(widget.idx);

  @override
  void initState() {
    super.initState();
    _ticker = createTicker((e) => _time.value = e.inMicroseconds / 1000)..start();
  }

  @override
  void didUpdateWidget(SentenceScene old) {
    super.didUpdateWidget(old);
    final now = _time.value;
    if (widget.idx != old.idx) _m.jumpTo(widget.idx, now);
    if (widget.status != old.status) {
      switch (widget.status) {
        case SceneStatus.fall:
          _m.fallStart = now;
          _m.fell = false;
        case SceneStatus.correct || SceneStatus.win:
          _m.feedbackStart = now;
        case SceneStatus.typing:
          break;
      }
    }
  }

  @override
  void dispose() {
    _ticker.dispose();
    _time.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    final night = Theme.of(context).brightness == Brightness.dark;
    return Stack(
      clipBehavior: Clip.hardEdge,
      fit: StackFit.expand,
      children: [
        RepaintBoundary(
          child: CustomPaint(
            painter: _ScenePainter(
              model: _m,
              time: _time,
              colors: c,
              night: night,
              total: widget.total,
              idx: widget.idx,
              passed: widget.passed,
              status: widget.status,
              remainMs: widget.remainMs,
              roundMs: widget.roundMs,
            ),
          ),
        ),
        if (widget.popupText != null && widget.popupId > 0)
          Positioned(
            left: _m.heroScreen.dx - 100,
            top: _m.heroScreen.dy - _m.robotH - 46,
            width: 200,
            child: Column(
              key: ValueKey(widget.popupId),
              mainAxisSize: MainAxisSize.min,
              children: [
                FloatUpText(widget.popupText!, color: RobotPalette.success, size: 26),
                if (widget.comboText != null) FloatUpText(widget.comboText!, color: RobotPalette.verb, size: 16, rise: 40),
              ],
            ),
          ),
      ],
    );
  }
}

class _ScenePainter extends CustomPainter {
  _ScenePainter({
    required this.model,
    required this.time,
    required this.colors,
    required this.night,
    required this.total,
    required this.idx,
    required this.passed,
    required this.status,
    required this.remainMs,
    required this.roundMs,
  }) : super(repaint: time);

  final _SceneModel model;
  final ValueNotifier<double> time;
  final AppColors colors;
  final bool night;
  final int total;
  final int idx;
  final int passed;
  final SceneStatus status;
  final double Function() remainMs;
  final int roundMs;

  static const _jumpMs = 620.0;
  static const _crackMs = 450.0;
  static final _labelCache = <String, TextPainter>{};

  TextPainter _label(String text, Color color, double size) {
    final key = '$text|${color.toARGB32()}|${size.toStringAsFixed(1)}';
    return _labelCache.putIfAbsent(key, () {
      if (_labelCache.length > 120) {
        for (final tp in _labelCache.values) {
          tp.dispose();
        }
        _labelCache.clear();
      }
      return TextPainter(
        text: TextSpan(
          text: text,
          style: TextStyle(fontFamily: 'Nunito', fontSize: size, fontWeight: FontWeight.w800, color: color),
        ),
        textDirection: TextDirection.ltr,
      )..layout();
    });
  }

  static double _easeOutCubic(double k) => 1 - math.pow(1 - k, 3).toDouble();

  RRect _rr(double x, double y, double w, double h, double r) =>
      RRect.fromRectAndRadius(Rect.fromLTWH(x, y, w, h), Radius.circular(r));

  @override
  void paint(Canvas canvas, Size size) {
    final m = model;
    final c = colors;
    final t = time.value;
    final w = size.width;
    final h = size.height;
    if (w <= 0 || h <= 0) return;
    final dt = math.min(0.05, math.max(0.0, (t - (m.last == 0 ? t : m.last)) / 1000));
    m.last = t;

    final s = (h / 300).clamp(0.62, 1.15);
    final spacing = 172 * s;
    final platW = 112 * s;
    final platH = 16 * s;
    final firstX = 96 * s;
    double px(double i) => firstX + i * spacing;
    final platY = h * 0.72;
    final groundY = h * 0.93;

    final remain = remainMs();
    final f = roundMs <= 0 ? 0.0 : (remain / roundMs).clamp(0.0, 1.0);
    final typing = status == SceneStatus.typing;
    final urgent = typing && remain <= 5000;
    final timer = switch (status) {
      SceneStatus.typing => TimerFuse.colorFor(f),
      SceneStatus.fall => RobotPalette.danger,
      _ => RobotPalette.success,
    };

    // ── Унах дараалал ──
    final fallStart = status == SceneStatus.fall ? m.fallStart : null;
    final fallAge = fallStart == null ? 0.0 : t - fallStart;
    if (fallStart != null && !m.fell && fallAge >= _crackMs) {
      m.fell = true;
      m.shakeAmp = 9;
      m.shakeStart = t;
      final hx = px(m.heroPos);
      for (var k = 0; k < 18; k++) {
        m.debris.add(_Debris(
          Offset(hx + (m.rnd.nextDouble() - 0.5) * platW, platY + m.rnd.nextDouble() * platH),
          Offset((m.rnd.nextDouble() - 0.5) * 160, -40 - m.rnd.nextDouble() * 160) * s,
          k % 3 == 0 ? RobotPalette.danger : c.ink500,
          (1.5 + m.rnd.nextDouble() * 2.5) * s,
          0.9 + m.rnd.nextDouble() * 0.6,
        ));
      }
    }
    final fallS = m.fell ? (fallAge - _crackMs) / 1000 : 0.0;

    // ── Роботын байрлал ──
    var lift = 0.0;
    var drop = 0.0;
    var squash = 1.0;
    var mood = RobotMood.idle;
    var rot = 0.0;
    final jump = m.jump;
    if (jump != null) {
      final k = ((t - jump.start) / _jumpMs).clamp(0.0, 1.0);
      m.heroPos = jump.from + (jump.to - jump.from) * _easeOutCubic(k);
      lift = math.sin(k * math.pi) * 86 * s;
      mood = RobotMood.jump;
      squash = k < 0.12 ? 0.8 + (k / 0.12) * 0.35 : (k > 0.88 ? 1 - ((k - 0.88) / 0.12) * 0.25 : 1.08);
      if (k >= 1) {
        m.jump = null;
        m.heroPos = jump.to;
        m.shakeAmp = 3;
        m.shakeStart = t;
        m.landedAt = t;
        squash = 0.8;
      }
    } else if (fallStart != null) {
      if (!m.fell) {
        mood = RobotMood.scared;
        squash = 0.95;
      } else {
        mood = RobotMood.sad;
        drop = (0.5 * 1500 * fallS * fallS + 60 * fallS) * s;
        rot = math.min(2.4, fallS * 2.2);
      }
    } else if (status == SceneStatus.correct) {
      final age = math.max(0.0, t - m.feedbackStart);
      mood = RobotMood.happy;
      final hop = (math.sin(age / 180)).abs() * math.max(0.0, 1 - age / 1800) * 26 * s;
      lift = hop;
      squash = 1 + hop / (120 * s);
    } else if (status == SceneStatus.win) {
      final age = math.max(0.0, t - m.feedbackStart);
      mood = RobotMood.happy;
      final hop = (math.sin(age / 200)).abs() * 30 * s;
      lift = hop;
      squash = 1 + hop / (140 * s);
    } else if (urgent && remain <= 3000) {
      mood = RobotMood.scared;
    }
    if (m.jump == null && t - m.landedAt < 180 && fallStart == null) {
      squash = 0.8 + 0.2 * ((t - m.landedAt) / 180);
    }
    final heroX = px(m.heroPos);

    // ── Камер (роботыг зөөлөн дагана) ──
    final worldW = px(total - 1.0) + platW / 2 + 70 * s;
    double target;
    if (worldW <= w) {
      target = (worldW - w) / 2;
    } else {
      target = (heroX - w * 0.38).clamp(0.0, worldW - w);
    }
    m.cam ??= target;
    m.cam = m.cam! + (target - m.cam!) * math.min(1.0, dt * 6);
    final cam = m.cam!;

    // ── Чичрэлт ──
    var sx = 0.0;
    var sy = 0.0;
    final shAge = t - m.shakeStart;
    if (m.shakeAmp > 0 && shAge < 450) {
      final k = 1 - shAge / 450;
      sx = (m.rnd.nextDouble() - 0.5) * 2 * m.shakeAmp * k;
      sy = (m.rnd.nextDouble() - 0.5) * 2 * m.shakeAmp * k;
    }
    if (urgent || (fallStart != null && !m.fell)) {
      sx += (m.rnd.nextDouble() - 0.5) * 1.8;
      sy += (m.rnd.nextDouble() - 0.5) * 1.8;
    }

    // ── Ар дэвсгэр (parallax) ──
    BackdropPainter(t: t, night: night, groundFraction: groundY / h, camera: cam + t / 1000 * 5).paint(canvas, size);

    canvas.save();
    canvas.translate(sx, sy);
    final p = Paint()..isAntiAlias = true;
    final stroke = Paint()
      ..style = PaintingStyle.stroke
      ..isAntiAlias = true;

    // ── Тавцангууд ──
    final pillar = night ? c.ink600 : c.ink500;
    for (var i = 0; i < total; i++) {
      final x = px(i.toDouble()) - cam;
      if (x + platW < -20 || x - platW > w + 20) continue;
      final done = i < passed;
      final isCur = i == idx;
      final falling = isCur && fallStart != null;
      Color fill = night ? c.ink600 : c.ink800;
      Color edge = c.ink500;
      if (done) {
        fill = Color.alphaBlend(RobotPalette.success.withValues(alpha: 0.35), night ? c.ink700 : c.ink800);
        edge = RobotPalette.success;
      } else if (falling) {
        fill = Color.alphaBlend(RobotPalette.danger.withValues(alpha: 0.35), night ? c.ink700 : c.ink800);
        edge = RobotPalette.danger;
      } else if (isCur) {
        fill = night ? c.ink700 : c.ink800;
        edge = timer;
      }

      stroke
        ..color = pillar
        ..strokeWidth = 3 * s;
      canvas.drawLine(Offset(x, platY + platH), Offset(x, groundY), stroke);

      if (falling && m.fell) {
        final dy = 0.5 * 1200 * fallS * fallS * s;
        _piece(canvas, Offset(x - platW / 4, platY + dy), platW / 2, platH, -fallS * 1.4, fill, edge);
        _piece(canvas, Offset(x + platW / 4, platY + dy * 0.8), platW / 2, platH, fallS * 1.1, fill, edge);
        continue;
      }

      final rect = _rr(x - platW / 2, platY, platW, platH, 7 * s);
      if (isCur && typing) {
        // Одоогийн тавцангийн гэрэл — цагийн өнгөөр, сүүлийн 5 секундэд лугшина
        final glowR = urgent ? 12 + math.sin(t / 80) * 4 : 9;
        p
          ..color = timer.withValues(alpha: 0.55)
          ..maskFilter = MaskFilter.blur(BlurStyle.normal, glowR.toDouble());
        canvas.drawRRect(rect.inflate(2), p);
        p.maskFilter = null;
      }
      p.color = fill;
      canvas.drawRRect(rect, p);
      // Дээд ирмэгийн гялбаа
      p.color = Colors.white.withValues(alpha: night ? 0.08 : 0.5);
      canvas.drawRRect(_rr(x - platW / 2 + 5 * s, platY + 2 * s, platW - 10 * s, 3 * s, 2 * s), p);
      stroke
        ..color = edge
        ..strokeWidth = isCur ? 2.2 : 1.5;
      canvas.drawRRect(rect, stroke);

      // Ан цав (цаг дуусах гэж байхад / хагарахад)
      if (falling || (urgent && isCur)) {
        final k = falling ? math.min(1.0, fallAge / _crackMs) : 0.4 * (1 - remain / 5000);
        stroke
          ..color = RobotPalette.danger.withValues(alpha: 0.5 + k * 0.5)
          ..strokeWidth = 1 + k;
        final crack = Path()
          ..moveTo(x - 4 * s, platY)
          ..lineTo(x + 2 * s, platY + 7 * s)
          ..lineTo(x - 3 * s, platY + platH);
        if (k > 0.5) {
          crack
            ..moveTo(x - 24 * s, platY + 2 * s)
            ..lineTo(x - 14 * s, platY + 10 * s)
            ..lineTo(x - 18 * s, platY + platH - 2)
            ..moveTo(x + 22 * s, platY + 1 * s)
            ..lineTo(x + 14 * s, platY + 9 * s)
            ..lineTo(x + 24 * s, platY + platH - 1);
        }
        canvas.drawPath(crack, stroke);
      }

      // Дугаар / ✓
      final label = _label(
        done ? '✓' : '${i + 1}',
        done
            ? RobotPalette.success
            : falling
                ? RobotPalette.danger
                : isCur
                    ? c.mist50
                    : c.mist500,
        11 * s + 1,
      );
      label.paint(canvas, Offset(x - label.width / 2, platY + (platH - label.height) / 2));
    }

    // ── Туг (сүүлийн тавцан) ──
    {
      final fx = px(total - 1.0) - cam + platW / 2 - 10 * s;
      if (fx > -40 && fx < w + 40) {
        stroke
          ..color = c.mist300
          ..strokeWidth = 2 * s;
        canvas.drawLine(Offset(fx, platY), Offset(fx, platY - 50 * s), stroke);
        final wave = math.sin(t / 220) * 3 * s;
        p.color = RobotPalette.modifier;
        canvas.drawPath(
          Path()
            ..moveTo(fx, platY - 50 * s)
            ..lineTo(fx + 30 * s, platY - 42 * s + wave)
            ..lineTo(fx, platY - 33 * s)
            ..close(),
          p,
        );
      }
    }

    // ── Хагархай ──
    for (final d in m.debris) {
      d.age += dt;
      d.vel = Offset(d.vel.dx, d.vel.dy + 900 * s * dt);
      d.pos += d.vel * dt;
    }
    m.debris.removeWhere((d) => d.age >= d.life);
    for (final d in m.debris) {
      p.color = d.color.withValues(alpha: (1 - d.age / d.life).clamp(0.0, 1.0));
      canvas.drawCircle(d.pos - Offset(cam, 0), d.size, p);
    }

    // ── Робот (антенн = цагийн өнгө) ──
    final robotScale = s * 0.9;
    final feet = Offset(heroX - cam, platY - lift + drop);
    if (feet.dy < h + 120) {
      paintRobot(
        canvas,
        feet,
        scale: robotScale,
        t: t,
        mood: mood,
        antenna: timer,
        squash: squash,
        rotation: rot,
      );
    }
    m.heroScreen = Offset(heroX - cam, platY - lift);
    m.robotH = 82 * robotScale;
    canvas.restore();

    // ── Яаралтай үед улаан хүрээ ──
    if (urgent) {
      final a = (0.12 + 0.1 * math.sin(t / 140)).clamp(0.0, 1.0);
      final vg = Paint()
        ..shader = RadialGradient(
          colors: [RobotPalette.danger.withValues(alpha: 0), RobotPalette.danger.withValues(alpha: a)],
          stops: const [0.55, 1],
          radius: 0.85,
        ).createShader(Offset.zero & size);
      canvas.drawRect(Offset.zero & size, vg);
    }
  }

  void _piece(Canvas canvas, Offset center, double w, double h, double rot, Color fill, Color edge) {
    canvas.save();
    canvas.translate(center.dx, center.dy);
    canvas.rotate(rot);
    final r = _rr(-w / 2, 0, w, h, 6);
    canvas.drawRRect(r, Paint()..color = fill);
    canvas.drawRRect(
      r,
      Paint()
        ..style = PaintingStyle.stroke
        ..strokeWidth = 1.5
        ..color = edge,
    );
    canvas.restore();
  }

  @override
  bool shouldRepaint(_ScenePainter old) => true;
}

/// Эхлэх / үр дүнгийн дэлгэцийн жижиг үзэгдэл: ар дэвсгэр + нэг тавцан дээр зогсох робот (+ туг).
class SceneHero extends StatelessWidget {
  const SceneHero({
    super.key,
    required this.height,
    this.mood = RobotMood.idle,
    this.antenna = RobotPalette.success,
    this.flag = false,
    this.top,
    this.onRobotTap,
  });

  final double height;
  final RobotMood mood;
  final Color antenna;
  final bool flag;
  final Widget? top;
  final VoidCallback? onRobotTap;

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    final night = Theme.of(context).brightness == Brightness.dark;
    const groundF = 0.88;
    final platTop = height * 0.70;
    final robotSize = height * 0.42;
    return ClipRRect(
      borderRadius: BorderRadius.circular(26),
      child: SizedBox(
        height: height,
        child: SceneBackdrop(
          groundFraction: groundF,
          drift: 14,
          child: LayoutBuilder(
            builder: (context, box) {
              final cx = box.maxWidth / 2;
              const platW = 128.0;
              return Stack(
                clipBehavior: Clip.none,
                children: [
                  // тулгуур
                  Positioned(
                    left: cx - 1.5,
                    top: platTop + 14,
                    width: 3,
                    height: height * groundF - platTop - 14,
                    child: ColoredBox(color: night ? c.ink600 : c.ink500),
                  ),
                  // тавцан
                  Positioned(
                    left: cx - platW / 2,
                    top: platTop,
                    width: platW,
                    height: 15,
                    child: DecoratedBox(
                      decoration: BoxDecoration(
                        color: night ? c.ink700 : c.ink800,
                        borderRadius: BorderRadius.circular(7),
                        border: Border.all(color: antenna, width: 2),
                        boxShadow: [BoxShadow(color: antenna.withValues(alpha: 0.45), blurRadius: 12)],
                      ),
                    ),
                  ),
                  if (flag)
                    Positioned(
                      left: cx + platW / 2 - 12,
                      top: platTop - 50,
                      child: const _Flag(),
                    ),
                  Positioned(
                    left: cx - robotSize * 0.31,
                    top: platTop - robotSize,
                    child: GestureDetector(
                      onTap: onRobotTap,
                      child: Robot(size: robotSize, mood: mood, antenna: antenna),
                    ),
                  ),
                  if (top != null) Positioned(left: 12, right: 12, top: 14, child: top!),
                ],
              );
            },
          ),
        ),
      ),
    );
  }
}

class _Flag extends StatelessWidget {
  const _Flag();

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    return SizedBox(
      width: 34,
      height: 50,
      child: CustomPaint(painter: _FlagPainter(c.mist300)),
    );
  }
}

class _FlagPainter extends CustomPainter {
  _FlagPainter(this.pole);

  final Color pole;

  @override
  void paint(Canvas canvas, Size size) {
    canvas.drawLine(
      const Offset(2, 0),
      Offset(2, size.height),
      Paint()
        ..color = pole
        ..strokeWidth = 2.5,
    );
    canvas.drawPath(
      Path()
        ..moveTo(2, 0)
        ..lineTo(32, 8)
        ..lineTo(2, 17)
        ..close(),
      Paint()..color = RobotPalette.modifier,
    );
  }

  @override
  bool shouldRepaint(_FlagPainter old) => old.pole != pole;
}
