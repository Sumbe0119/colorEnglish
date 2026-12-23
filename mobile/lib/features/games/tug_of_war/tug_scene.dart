import 'dart:math' as math;

import 'package:flutter/scheduler.dart';
import 'package:material_ui/material_ui.dart';

import '../../../core/theme/app_colors.dart';
import '../../../core/theme/app_theme.dart';
import '../core/art/art.dart';
import 'tug_logic.dart';

/// Багийн роботын өнгө (theme-ээс хамаарахгүй — робот хоёр горимд ижил)
Color robotColor(Team t) => t == Team.red ? RobotPalette.danger : RobotPalette.brand;

const _pullMs = 420.0;
const _tripMs = 560.0;

/// Олс татах тайз: тэнгэр/хот (SceneBackdrop), өвстэй талбай, голын шавар, хоёр шугам, тус бүр 3 роботтой
/// хоёр баг, унжсан олс ба хөдөлгөөнт тууз (вэб: tug-scene.tsx → drawPuller/drawTeam).
/// Нэг Ticker + нэг CustomPainter (RepaintBoundary) — widget бүхэлдээ кадр бүрт дахин бүтээгддэггүй.
/// Татах/бүдрэх анимацийг тоолуурын өөрчлөлтөөр ([redPulls] г.м.) өдөөнө.
class TugArena extends StatefulWidget {
  const TugArena({
    super.key,
    required this.pos,
    this.redName = '',
    this.blueName = '',
    this.redScore = 0,
    this.blueScore = 0,
    this.myTeam,
    this.timeText = '',
    this.timeFraction = 1,
    this.urgent = false,
    this.running = false,
    this.redPulls = 0,
    this.bluePulls = 0,
    this.redStumbles = 0,
    this.blueStumbles = 0,
    this.winner,
    this.height = 184,
    this.demo = false,
  });

  /// Цэсний "амьд" зураг: HUD-гүй, тууз аяархан нааш цааш хөдөлнө
  const TugArena.demo({super.key, this.height = 170})
      : pos = 0,
        redName = '',
        blueName = '',
        redScore = 0,
        blueScore = 0,
        myTeam = null,
        timeText = '',
        timeFraction = 1,
        urgent = false,
        running = true,
        redPulls = 0,
        bluePulls = 0,
        redStumbles = 0,
        blueStumbles = 0,
        winner = null,
        demo = true;

  final double pos;
  final String redName, blueName;
  final int redScore, blueScore;
  final Team? myTeam;
  final String timeText;
  final double timeFraction;
  final bool urgent;

  /// Тоглолт явагдаж байна (роботууд хүчтэй тонгойно)
  final bool running;
  final int redPulls, bluePulls, redStumbles, blueStumbles;
  final Winner? winner;
  final double height;
  final bool demo;

  @override
  State<TugArena> createState() => _TugArenaState();
}

class _Dust {
  _Dust(this.x, this.y, this.vx, this.vy, this.life, this.r);

  double x, y, vx, vy;
  double age = 0;
  final double life, r;
}

/// Painter-ийн уншдаг хувьсах төлөв (кадр бүрт ticker шинэчилнэ)
class _SceneModel {
  double t = 0;
  double pos = 0;
  double target = 0;
  final pullAt = {Team.red: -1e9, Team.blue: -1e9};
  final tripAt = {Team.red: -1e9, Team.blue: -1e9};
  final dust = <_Dust>[];
  Size size = Size.zero;
  bool running = false;
  bool urgent = false;
  bool demo = false;
  Winner? winner;
  Team? myTeam;

  double pullStrength(Team team) {
    if (demo) {
      final c = math.cos(t / 1400);
      return math.max(0, team == Team.blue ? c : -c) * 0.7;
    }
    final k = ((t - pullAt[team]!) / _pullMs).clamp(0.0, 1.0);
    return k < 1 ? math.sin(k * math.pi) : 0;
  }

  double trip(Team team) {
    final k = ((t - tripAt[team]!) / _tripMs).clamp(0.0, 1.0);
    return k < 1 ? math.sin(k * math.pi) : 0;
  }
}

/// Талбайн геометр — painter ба тоосны үүсгэгч хоёуланд ижил
class _Geo {
  _Geo(Size s, double pos)
      : w = s.width,
        h = s.height,
        groundY = s.height * _groundFraction,
        feetY = s.height * 0.885,
        rs = (s.height / 235).clamp(0.5, 0.9),
        lineHalf = math.min(s.width * 0.27, 220) {
    ribbonX = w / 2 + pos * lineHalf;
  }

  static const _groundFraction = 0.6;

  final double w, h, groundY, feetY, rs, lineHalf;
  late final double ribbonX;

  double get cx => w / 2;
  double get gap => 37 * rs;
  double get frontOff => 42 * rs;
  double get ropeY => feetY - 21 * rs;

  /// i = 0 нь туузанд хамгийн ойр
  double robotX(Team t, int i) {
    final facing = t == Team.red ? 1.0 : -1.0;
    return ribbonX - facing * (frontOff + i * gap);
  }
}

class _TugArenaState extends State<TugArena> with SingleTickerProviderStateMixin {
  late final Ticker _ticker;
  final _frame = ValueNotifier<int>(0);
  final _m = _SceneModel();
  final _rnd = math.Random();
  Duration _last = Duration.zero;

  @override
  void initState() {
    super.initState();
    _m.pos = widget.pos;
    _m.target = widget.pos;
    _sync();
    _ticker = createTicker(_tick)..start();
  }

  void _sync() {
    _m
      ..running = widget.running
      ..urgent = widget.urgent
      ..demo = widget.demo
      ..winner = widget.winner
      ..myTeam = widget.myTeam
      ..target = widget.pos;
  }

  @override
  void didUpdateWidget(covariant TugArena old) {
    super.didUpdateWidget(old);
    _sync();
    if (widget.redPulls != old.redPulls) _pull(Team.red);
    if (widget.bluePulls != old.bluePulls) _pull(Team.blue);
    if (widget.redStumbles != old.redStumbles) _trip(Team.red);
    if (widget.blueStumbles != old.blueStumbles) _trip(Team.blue);
    if (widget.winner != null && old.winner == null) _celebrateDust();
  }

  void _pull(Team team) {
    _m.pullAt[team] = _m.t;
    if (_m.size == Size.zero) return;
    final g = _Geo(_m.size, _m.pos);
    final back = team == Team.red ? -1.0 : 1.0; // тоос хойшоо цацагдана
    for (var i = 0; i < 3; i++) {
      for (var k = 0; k < 3; k++) {
        _spawnDust(g.robotX(team, i) + back * 6 * g.rs, g.feetY, back, g.rs);
      }
    }
  }

  void _trip(Team team) {
    _m.tripAt[team] = _m.t;
    if (_m.size == Size.zero) return;
    final g = _Geo(_m.size, _m.pos);
    final fwd = team == Team.red ? 1.0 : -1.0;
    for (var k = 0; k < 5; k++) {
      _spawnDust(g.robotX(team, 0), g.feetY, fwd, g.rs);
    }
  }

  void _celebrateDust() {
    if (_m.size == Size.zero) return;
    final g = _Geo(_m.size, _m.pos);
    for (var k = 0; k < 8; k++) {
      _spawnDust(g.ribbonX + (_rnd.nextDouble() - 0.5) * 30, g.feetY, _rnd.nextBool() ? 1 : -1, g.rs);
    }
  }

  void _spawnDust(double x, double y, double dir, double rs) {
    _m.dust.add(_Dust(
      x + (_rnd.nextDouble() - 0.5) * 8,
      y - _rnd.nextDouble() * 3,
      dir * (30 + _rnd.nextDouble() * 70),
      -(20 + _rnd.nextDouble() * 45),
      0.45 + _rnd.nextDouble() * 0.35,
      (3 + _rnd.nextDouble() * 4) * rs,
    ));
  }

  void _tick(Duration elapsed) {
    final dt = _last == Duration.zero ? 1 / 60 : math.min(0.05, (elapsed - _last).inMicroseconds / 1e6);
    _last = elapsed;
    _m.t = elapsed.inMicroseconds / 1000;
    if (_m.demo) _m.target = 0.42 * math.sin(_m.t / 1400);
    // Байрлалыг гөлгөр ойртуулна (вэбтэй ижил lerp)
    final diff = _m.target - _m.pos;
    _m.pos += diff * math.min(1, dt * 7);
    if (diff.abs() < 0.0005) _m.pos = _m.target;
    for (final d in _m.dust) {
      d.age += dt;
      d.vx *= 1 - 2.2 * dt;
      d.vy += 120 * dt;
      d.x += d.vx * dt;
      d.y += d.vy * dt;
    }
    _m.dust.removeWhere((d) => d.age >= d.life);
    _frame.value++;
  }

  @override
  void dispose() {
    _ticker.dispose();
    _frame.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    final night = Theme.of(context).brightness == Brightness.dark;
    final scene = SizedBox(
      height: widget.height,
      width: double.infinity,
      child: Stack(
        children: [
          Positioned.fill(
            child: Semantics(
              label: 'Олсны байрлал',
              value: widget.pos == 0
                  ? 'голд'
                  : '${widget.pos < 0 ? 'улаан' : 'цэнхэр'} тал руу ${(widget.pos.abs() * 100).round()}%',
              child: RepaintBoundary(
                child: CustomPaint(painter: _TugScenePainter(_m, _frame, night: night)),
              ),
            ),
          ),
          if (!widget.demo)
            Positioned(
              left: 8,
              right: 8,
              top: 8,
              child: Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Expanded(
                    child: _HudSide(
                      name: widget.redName,
                      score: widget.redScore,
                      team: Team.red,
                      mine: widget.myTeam == Team.red,
                      won: widget.winner == Winner.red,
                    ),
                  ),
                  _HudTimer(text: widget.timeText, urgent: widget.urgent),
                  Expanded(
                    child: _HudSide(
                      name: widget.blueName,
                      score: widget.blueScore,
                      team: Team.blue,
                      mine: widget.myTeam == Team.blue,
                      won: widget.winner == Winner.blue,
                    ),
                  ),
                ],
              ),
            ),
        ],
      ),
    );
    return Container(
      decoration: BoxDecoration(
        borderRadius: BorderRadius.circular(24),
        border: Border.all(color: c.ink700, width: 2),
      ),
      child: ClipRRect(
        borderRadius: BorderRadius.circular(22),
        child: widget.demo
            ? scene
            : Column(
                children: [
                  scene,
                  Container(
                    color: c.ink800,
                    padding: const EdgeInsets.fromLTRB(12, 8, 12, 9),
                    child: TimerFuse(fraction: widget.timeFraction, height: 10),
                  ),
                ],
              ),
      ),
    );
  }
}

class _HudSide extends StatelessWidget {
  const _HudSide({required this.name, required this.score, required this.team, required this.mine, required this.won});

  final String name;
  final int score;
  final Team team;
  final bool mine;
  final bool won;

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    final tc = robotColor(team);
    final right = team == Team.blue;
    final badge = Container(
      width: 28,
      height: 28,
      alignment: Alignment.center,
      decoration: BoxDecoration(
        color: tc,
        shape: BoxShape.circle,
        border: Border.all(color: Colors.white.withValues(alpha: 0.85), width: 2),
      ),
      child: won
          ? const Icon(Icons.emoji_events_rounded, size: 16, color: RobotPalette.screen)
          : AnimatedSwitcher(
              duration: const Duration(milliseconds: 220),
              transitionBuilder: (child, a) => ScaleTransition(scale: a, child: child),
              child: Text('$score', key: ValueKey(score), style: display(13, color: RobotPalette.screen)),
            ),
    );
    final label = Flexible(
      child: Column(
        crossAxisAlignment: right ? CrossAxisAlignment.end : CrossAxisAlignment.start,
        mainAxisSize: MainAxisSize.min,
        children: [
          Text(name, style: display(12.5, color: c.mist50), maxLines: 1, overflow: TextOverflow.ellipsis),
          Text(
            mine ? 'ТА' : (won ? 'ХОЖЛОО' : '$score зөв'),
            style: display(10, color: mine ? tc : c.mist400).copyWith(letterSpacing: 0.6),
          ),
        ],
      ),
    );
    return Align(
      alignment: right ? Alignment.centerRight : Alignment.centerLeft,
      child: Container(
        padding: EdgeInsets.fromLTRB(right ? 10 : 3, 3, right ? 3 : 10, 3),
        decoration: BoxDecoration(
          color: c.ink800.withValues(alpha: 0.88),
          borderRadius: BorderRadius.circular(99),
          border: Border.all(color: mine ? tc : Colors.transparent, width: 2),
        ),
        child: Row(
          mainAxisSize: MainAxisSize.min,
          children: right ? [label, const SizedBox(width: 6), badge] : [badge, const SizedBox(width: 6), label],
        ),
      ),
    );
  }
}

class _HudTimer extends StatelessWidget {
  const _HudTimer({required this.text, required this.urgent});

  final String text;
  final bool urgent;

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    final pill = Container(
      margin: const EdgeInsets.symmetric(horizontal: 6),
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
      decoration: BoxDecoration(
        color: urgent ? RobotPalette.danger : c.ink800.withValues(alpha: 0.88),
        borderRadius: BorderRadius.circular(99),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(Icons.timer_rounded, size: 15, color: urgent ? Colors.white : c.mist100),
          const SizedBox(width: 4),
          Text(
            text,
            style: display(14, color: urgent ? Colors.white : c.mist100)
                .copyWith(fontFeatures: const [FontFeature.tabularFigures()]),
          ),
        ],
      ),
    );
    return urgent ? Pulse(scale: 1.1, period: const Duration(milliseconds: 500), child: pill) : pill;
  }
}

class _TugScenePainter extends CustomPainter {
  _TugScenePainter(this.m, Listenable frame, {required this.night}) : super(repaint: frame);

  final _SceneModel m;
  final bool night;

  static const _rope = Color(0xFFC9955A);
  static const _ropeDark = Color(0xFF5A3C1E);
  static const _mud = Color(0xFF6E4B2E);

  @override
  void paint(Canvas canvas, Size size) {
    m.size = size;
    final g = _Geo(size, m.pos);
    final t = m.t;
    final grass = night ? const Color(0xFF2F6B3C) : const Color(0xFF6CC15E);

    // Тэнгэр, уул, хот, газар
    BackdropPainter(
      t: t,
      night: night,
      groundFraction: _Geo._groundFraction,
      camera: t / 1000 * 4,
      groundColor: grass,
    ).paint(canvas, size);

    _field(canvas, g, grass);

    final red = m.pullStrength(Team.red);
    final blue = m.pullStrength(Team.blue);

    // Баг тус бүр: арын роботоос урагш зурна (урд нь дээр харагдана)
    for (final team in Team.values) {
      for (var i = 2; i >= 0; i--) {
        _robot(canvas, g, team, i, team == Team.red ? red : blue);
      }
    }

    _ropeAndRibbon(canvas, g, red, blue);
    _dust(canvas);
    _myMarker(canvas, g);
  }

  void _field(Canvas canvas, _Geo g, Color grass) {
    final p = Paint()..isAntiAlias = true;
    final fieldH = g.h - g.groundY;
    // Хадсан өвсний судал
    p.color = Colors.white.withValues(alpha: night ? 0.035 : 0.08);
    for (var x = -((g.ribbonX * 0.2) % 56); x < g.w; x += 56) {
      canvas.drawRect(Rect.fromLTWH(x, g.groundY, 28, fieldH), p);
    }
    // Багийн бүс
    p.color = RobotPalette.danger.withValues(alpha: 0.13);
    canvas.drawRect(Rect.fromLTRB(0, g.groundY, g.cx - g.lineHalf, g.h), p);
    p.color = RobotPalette.brand.withValues(alpha: 0.13);
    canvas.drawRect(Rect.fromLTRB(g.cx + g.lineHalf, g.groundY, g.w, g.h), p);

    // Голын шавар
    final pit = Rect.fromCenter(center: Offset(g.cx, g.feetY + 2), width: g.lineHalf * 1.05, height: 16 * g.rs + 6);
    p.color = Color.lerp(_mud, Colors.black, 0.3)!;
    canvas.drawOval(pit.inflate(2.5), p);
    p.color = _mud;
    canvas.drawOval(pit, p);
    p.color = Colors.white.withValues(alpha: 0.12);
    canvas.drawOval(Rect.fromCenter(center: pit.center.translate(-pit.width * 0.18, -pit.height * 0.15), width: pit.width * 0.3, height: pit.height * 0.25), p);

    // Шугамууд (улаан, цэнхэр) + гол
    void line(double x, Color color) {
      p.color = color;
      canvas.drawRect(Rect.fromLTWH(x - 3, g.groundY, 6, fieldH), p);
      p.color = Colors.white.withValues(alpha: 0.85);
      canvas.drawRect(Rect.fromLTWH(x - 1, g.groundY, 2, fieldH), p);
      // Шугамын туг
      final flagTop = g.groundY - 26 * g.rs;
      p.color = const Color(0xFF3D5070);
      canvas.drawRect(Rect.fromLTWH(x - 1, flagTop, 2, g.groundY - flagTop), p);
      final wave = math.sin(m.t / 260 + x) * 2;
      final flag = Path()
        ..moveTo(x + 1, flagTop)
        ..lineTo(x + 15 * g.rs, flagTop + 5 * g.rs + wave)
        ..lineTo(x + 1, flagTop + 11 * g.rs);
      p.color = color;
      canvas.drawPath(flag, p);
    }

    line(g.cx - g.lineHalf, RobotPalette.danger);
    line(g.cx + g.lineHalf, RobotPalette.brand);
    p.color = Colors.white.withValues(alpha: 0.5);
    canvas.drawRect(Rect.fromLTWH(g.cx - 1, g.groundY, 2, fieldH), p);
  }

  void _robot(Canvas canvas, _Geo g, Team team, int i, double str) {
    final t = m.t;
    final facing = team == Team.red ? 1.0 : -1.0;
    final winner = m.winner;
    final scale = g.rs * (1 - i * 0.04);
    var x = g.robotX(team, i);
    var y = g.feetY;
    var mood = RobotMood.idle;
    double rotation;
    var squash = 1.0;

    if (winner != null && winner != Winner.draw) {
      if (winner.team == team) {
        mood = RobotMood.happy;
        y -= (math.sin(t / 190 + i * 1.1)).abs() * 11 * g.rs;
        rotation = 0;
      } else {
        mood = RobotMood.sad;
        rotation = 0.14; // урагшаа бөхийсөн
      }
    } else {
      final trip = i == 0 ? m.trip(team) : m.trip(team) * 0.3;
      final base = m.running ? 0.28 : 0.12;
      final lean = base + str * 0.24 - trip * 0.42 + (m.running ? math.sin(t / 230 + i) * 0.03 : 0);
      rotation = -lean;
      squash = 1 - str * 0.07;
      if (trip > 0.15 && i == 0) {
        mood = RobotMood.scared;
        x += math.sin(t / 28) * 2.2 * trip;
      } else if (str > 0.5) {
        mood = RobotMood.jump; // хүчлэн татаж буй — нүд нь анирхай биш
      }
      y += m.running ? math.sin(t / 200 + i * 1.3) * 1.2 : 0;
    }

    final blink = m.urgent && math.sin(t / 110) > 0;
    paintRobot(
      canvas,
      Offset(x, y),
      scale: scale,
      t: t + i * 333,
      mood: mood,
      body: robotColor(team),
      antenna: blink ? RobotPalette.danger : (winner?.team == team ? RobotPalette.modifier : RobotPalette.success),
      facing: facing,
      squash: squash,
      rotation: rotation,
    );
  }

  void _ropeAndRibbon(Canvas canvas, _Geo g, double red, double blue) {
    final won = m.winner != null;
    final tension = math.max(red, blue);
    // Таталт бол олс чангарна, тайван үед унжина
    final sag = won ? 10 * g.rs : (8 - tension * 6) * g.rs + math.sin(m.t / 140) * (red + blue) * 1.5;
    final l = g.robotX(Team.red, 2) - 26 * g.rs;
    final r = g.robotX(Team.blue, 2) + 26 * g.rs;
    final y = g.ropeY;
    final ctrl = Offset(g.ribbonX, y + sag * 2);
    Path rope(double dy) => Path()
      ..moveTo(l, y + dy)
      ..quadraticBezierTo(ctrl.dx, ctrl.dy + dy, r, y + dy);

    final stroke = Paint()
      ..style = PaintingStyle.stroke
      ..strokeCap = StrokeCap.round;
    canvas.drawPath(rope(2.5), stroke
      ..color = _ropeDark
      ..strokeWidth = 8 * g.rs);
    canvas.drawPath(rope(0), stroke
      ..color = _rope
      ..strokeWidth = 6.5 * g.rs);
    // Олсны ширхэг
    final fiber = Paint()
      ..color = _ropeDark.withValues(alpha: 0.5)
      ..strokeWidth = 1.2;
    final step = 8 * g.rs;
    for (var x = l + 6; x < r - 6; x += step) {
      final k = (x - l) / (r - l);
      final yy = (1 - k) * (1 - k) * y + 2 * (1 - k) * k * ctrl.dy + k * k * y;
      canvas.drawLine(Offset(x - 2, yy - 2.6 * g.rs), Offset(x + 2, yy + 2.6 * g.rs), fiber);
    }

    // Тууз — олсны голд (байрлалыг заана), салхинд намирна
    final rx = g.ribbonX;
    final ry = y + sag;
    final flutter = math.sin(m.t / 120) * 3 * g.rs;
    final s = g.rs;
    final p = Paint()..isAntiAlias = true;
    final tail = Path()
      ..moveTo(rx, ry + 3 * s)
      ..lineTo(rx + 11 * s + flutter, ry + 21 * s)
      ..lineTo(rx + 2 * s, ry + 30 * s + flutter * 0.5)
      ..lineTo(rx - 2 * s, ry + 30 * s - flutter * 0.5)
      ..lineTo(rx - 11 * s - flutter, ry + 21 * s)
      ..close();
    p.color = Colors.black.withValues(alpha: 0.18);
    canvas.drawPath(tail.shift(Offset(1.5, 2.5 * s)), p);
    p.color = RobotPalette.modifier;
    canvas.drawPath(tail, p);
    p.color = Colors.white.withValues(alpha: 0.35);
    canvas.drawPath(
      Path()
        ..moveTo(rx, ry + 5 * s)
        ..lineTo(rx - 7 * s - flutter * 0.6, ry + 19 * s)
        ..lineTo(rx - 3 * s, ry + 19 * s)
        ..close(),
      p,
    );
    p.color = Color.lerp(RobotPalette.modifier, Colors.black, 0.35)!;
    canvas.drawRRect(RRect.fromRectAndRadius(Rect.fromCenter(center: Offset(rx, ry), width: 9 * s, height: 13 * s), Radius.circular(3 * s)), p);
    p.color = RobotPalette.modifier;
    canvas.drawRRect(RRect.fromRectAndRadius(Rect.fromCenter(center: Offset(rx, ry), width: 6 * s, height: 10 * s), Radius.circular(2 * s)), p);
  }

  void _dust(Canvas canvas) {
    final p = Paint()..isAntiAlias = true;
    final base = night ? const Color(0xFFB8A487) : const Color(0xFFD9C39E);
    for (final d in m.dust) {
      final k = d.age / d.life;
      p.color = base.withValues(alpha: (1 - k) * 0.75);
      canvas.drawCircle(Offset(d.x, d.y), d.r * (0.7 + k * 0.9), p);
    }
  }

  /// Өөрийн багийн урд роботын дээр жижиг сум
  void _myMarker(Canvas canvas, _Geo g) {
    final team = m.myTeam;
    if (team == null || m.winner != null) return;
    final x = g.robotX(team, 0);
    final top = g.feetY - RobotPainter.designHeight * g.rs - 10 + math.sin(m.t / 260) * 2.5;
    final p = Paint()..color = Colors.white;
    final tri = Path()
      ..moveTo(x - 7, top - 9)
      ..lineTo(x + 7, top - 9)
      ..lineTo(x, top)
      ..close();
    canvas.drawPath(tri.shift(const Offset(0, 1.5)), Paint()..color = Colors.black.withValues(alpha: 0.25));
    canvas.drawPath(tri, p..color = robotColor(team));
    canvas.drawPath(
      tri,
      Paint()
        ..color = Colors.white
        ..style = PaintingStyle.stroke
        ..strokeWidth = 1.6,
    );
  }

  @override
  bool shouldRepaint(covariant _TugScenePainter old) => old.m != m || old.night != night;
}
