import 'dart:math' as math;

import 'package:flutter/scheduler.dart';
import 'package:material_ui/material_ui.dart';

/// Тоглоомын ар дэвсгэр — вэбийн game-scene.tsx-ийн тэнгэр/уул/хот (parallax).
/// Бараан горимд: шөнө (од, сар, гэрэлтэй цонх). Цайвар горимд: өдөр (нар, хөвөх үүл).
/// [child] нь дүр зургийн дээр байрлана (робот, тавцан, олс г.м.). [groundFraction] = газрын шугам (0..1 өндрийн).
class SceneBackdrop extends StatefulWidget {
  const SceneBackdrop({
    super.key,
    this.child,
    this.night,
    this.groundFraction = 0.8,
    this.camera = 0,
    this.drift = 12,
    this.showCity = true,
    this.groundColor,
  });

  final Widget? child;

  /// null = theme-ээс (бараан → шөнө)
  final bool? night;
  final double groundFraction;

  /// Камерын байрлал (px) — үзэгдэл урагшлахад parallax (жишээ нь робот тавцан дамжихад)
  final double camera;

  /// Камер өөрөө аажмаар гулсах хурд (px/сек) — 0 бол хөдөлгөөнгүй
  final double drift;
  final bool showCity;

  /// Газрын өнгө (жишээ нь олс татахад өвс)
  final Color? groundColor;

  @override
  State<SceneBackdrop> createState() => _SceneBackdropState();
}

class _SceneBackdropState extends State<SceneBackdrop> with SingleTickerProviderStateMixin {
  late final Ticker _ticker;
  double _t = 0;

  @override
  void initState() {
    super.initState();
    _ticker = createTicker((e) => setState(() => _t = e.inMicroseconds / 1000))..start();
  }

  @override
  void dispose() {
    _ticker.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final night = widget.night ?? Theme.of(context).brightness == Brightness.dark;
    return Stack(
      fit: StackFit.expand,
      children: [
        RepaintBoundary(
          child: CustomPaint(
            painter: BackdropPainter(
              t: _t,
              night: night,
              groundFraction: widget.groundFraction,
              camera: widget.camera + _t / 1000 * widget.drift,
              showCity: widget.showCity,
              groundColor: widget.groundColor,
            ),
          ),
        ),
        ?widget.child,
      ],
    );
  }
}

class _Star {
  const _Star(this.x, this.y, this.r, this.phase, this.speed);
  final double x, y, r, phase, speed;
}

class _Building {
  const _Building(this.x, this.w, this.h, this.windows);
  final double x, w, h;
  final List<bool> windows;
}

class _Cloud {
  const _Cloud(this.x, this.y, this.s);
  final double x, y, s;
}

/// Вэбтэй ижил seed — үзэгдэл тогтвортой
final _rnd = math.Random(20261019);
final _stars = List.generate(110, (_) => _Star(_rnd.nextDouble() * 2600, _rnd.nextDouble() * 0.6, 0.6 + _rnd.nextDouble() * 1.4, _rnd.nextDouble() * math.pi * 2, 1 + _rnd.nextDouble() * 2));
final _mountains = List.generate(40, (i) => (x: i * 110.0, h: 40 + _rnd.nextDouble() * 70));
final _buildings = List.generate(
  70,
  (i) => _Building(i * 52 + _rnd.nextDouble() * 14, 28 + _rnd.nextDouble() * 26, 36 + _rnd.nextDouble() * 110,
      List.generate(14, (_) => _rnd.nextDouble() < 0.55)),
);
final _clouds = List.generate(9, (i) => _Cloud(i * 300 + _rnd.nextDouble() * 120, 0.08 + _rnd.nextDouble() * 0.3, 0.7 + _rnd.nextDouble() * 0.7));

class BackdropPainter extends CustomPainter {
  BackdropPainter({
    required this.t,
    required this.night,
    required this.groundFraction,
    required this.camera,
    this.showCity = true,
    this.groundColor,
  });

  final double t;
  final bool night;
  final double groundFraction;
  final double camera;
  final bool showCity;
  final Color? groundColor;

  static double _wrap(double x, double period) => ((x % period) + period) % period;

  @override
  void paint(Canvas canvas, Size size) {
    final w = size.width;
    final h = size.height;
    final groundY = h * groundFraction;
    final p = Paint()..isAntiAlias = true;

    // Тэнгэр
    final sky = night
        ? const [Color(0xFF05070F), Color(0xFF0B1327), Color(0xFF1A2A4A)]
        : const [Color(0xFF7DBDFF), Color(0xFFB7DCFF), Color(0xFFE6F3FF)];
    p.shader = LinearGradient(begin: Alignment.topCenter, end: Alignment.bottomCenter, colors: sky, stops: const [0, 0.55, 1])
        .createShader(Rect.fromLTWH(0, 0, w, groundY));
    canvas.drawRect(Rect.fromLTWH(0, 0, w, groundY + 1), p);
    p.shader = null;

    if (night) {
      // Од — анивчина
      for (final s in _stars) {
        final x = _wrap(s.x - camera * 0.08, 2600) - 100;
        if (x < -5 || x > w + 5) continue;
        final tw = 0.45 + 0.55 * (0.5 + 0.5 * math.sin(t / (380 * s.speed) + s.phase));
        p.color = const Color(0xFFE6ECF5).withValues(alpha: tw);
        canvas.drawCircle(Offset(x, s.y * groundY * 0.9 + 6), s.r, p);
      }
      // Сар
      final moon = Offset(w * 0.78, groundY * 0.28);
      p.color = const Color(0x8CFFF1C8);
      p.maskFilter = const MaskFilter.blur(BlurStyle.normal, 16);
      canvas.drawCircle(moon, 24, p);
      p.maskFilter = null;
      p.color = const Color(0xFFFFF1C8);
      canvas.drawCircle(moon, 18, p);
      p.color = const Color(0xFF0B1327);
      canvas.drawCircle(moon + const Offset(8, -6), 15.5, p);
    } else {
      // Нар
      final sun = Offset(w * 0.82, groundY * 0.24);
      p.color = const Color(0x66FFE08A);
      p.maskFilter = const MaskFilter.blur(BlurStyle.normal, 22);
      canvas.drawCircle(sun, 34, p);
      p.maskFilter = null;
      p.color = const Color(0xFFFFD166);
      canvas.drawCircle(sun, 20, p);
      // Үүл — хөвнө
      for (final c in _clouds) {
        final x = _wrap(c.x - camera * 0.15 - t / 1000 * 6 * c.s, 2700) - 150;
        if (x < -140 || x > w + 140) continue;
        _cloud(canvas, Offset(x, c.y * groundY), c.s);
      }
    }

    // Намхан дүр зурагт (жишээ нь нимгэн зурвас) уулс тэнгэрийг бүрхэхгүйн тулд өндрийг багасгана
    final heightScale = (groundY / 260).clamp(0.3, 1.0);

    // Уулс (алс)
    p.color = night ? const Color(0xFF121B30) : const Color(0xFFA9CBEB);
    final mountains = Path()..moveTo(-10, groundY);
    final mOffset = _wrap(camera * 0.25, 4400);
    for (var k = 0; k < 2; k++) {
      for (final m in _mountains) {
        final x = m.x - mOffset + k * 4400 - 200;
        mountains.lineTo(x, groundY - (m.h + 30) * heightScale);
        mountains.lineTo(x + 55, groundY - (m.h * 0.5 + 30) * heightScale);
      }
    }
    mountains
      ..lineTo(w + 10, groundY)
      ..close();
    canvas.drawPath(mountains, p);

    // Хот
    if (showCity) {
      final bOffset = _wrap(camera * 0.5, 70 * 52);
      final wall = night ? const Color(0xFF141C2E) : const Color(0xFFC3D6EE);
      final lit = night ? const Color(0x8CFFD166) : const Color(0xFF8FB6E0);
      for (var k = 0; k < 2; k++) {
        for (final b in _buildings) {
          final x = b.x - bOffset + k * 70 * 52 - 300;
          if (x + b.w < -5 || x > w + 5) continue;
          final hh = math.min(b.h * heightScale, groundY * 0.55);
          p.color = wall;
          canvas.drawRect(Rect.fromLTWH(x, groundY - hh, b.w, hh + 2), p);
          p.color = lit;
          final cols = (b.w / 9).floor();
          for (var i = 0; i < b.windows.length; i++) {
            if (!b.windows[i] || cols == 0) continue;
            final cx = x + 4 + (i % cols) * 9;
            final cy = groundY - hh + 6 + (i ~/ cols) * 11;
            if (cx + 4 > x + b.w - 2 || cy + 5 > groundY - 4) continue;
            canvas.drawRect(Rect.fromLTWH(cx, cy, 4, 5), p);
          }
        }
      }
    }

    // Газар
    final ground = groundColor;
    p.shader = LinearGradient(
      begin: Alignment.topCenter,
      end: Alignment.bottomCenter,
      colors: ground != null
          ? [ground, Color.lerp(ground, Colors.black, 0.35)!]
          : night
              ? const [Color(0xFF0C1220), Color(0xFF03050A)]
              : const [Color(0xFFDCE6F2), Color(0xFFC5D3E4)],
    ).createShader(Rect.fromLTWH(0, groundY, w, h - groundY));
    canvas.drawRect(Rect.fromLTWH(0, groundY, w, h - groundY), p);
    p.shader = null;
    p.color = night ? const Color(0xFF1E2A40) : Colors.white.withValues(alpha: 0.7);
    canvas.drawRect(Rect.fromLTWH(0, groundY, w, 2), p);
  }

  void _cloud(Canvas canvas, Offset c, double s) {
    final p = Paint()..color = Colors.white.withValues(alpha: 0.9);
    canvas.drawCircle(c + Offset(-22 * s, 4 * s), 14 * s, p);
    canvas.drawCircle(c + Offset(0, -4 * s), 20 * s, p);
    canvas.drawCircle(c + Offset(22 * s, 3 * s), 15 * s, p);
    canvas.drawRRect(
      RRect.fromRectAndRadius(Rect.fromCenter(center: c + Offset(0, 9 * s), width: 76 * s, height: 18 * s), Radius.circular(9 * s)),
      p,
    );
  }

  @override
  bool shouldRepaint(BackdropPainter old) =>
      old.t != t || old.night != night || old.camera != camera || old.groundFraction != groundFraction || old.groundColor != groundColor;
}
