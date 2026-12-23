import 'dart:math' as math;

import 'package:flutter/scheduler.dart';
import 'package:material_ui/material_ui.dart';

/// ColorEnglish-ийн робот маскот — вэбийн "Өгүүлбэр бүтээх" баатартай (game-scene.tsx → drawHero) ижил дүр.
/// Бүх тоглоомд нэг дүр: багийн өнгө ([body]), сэтгэл хөдлөл ([mood]), антенны гэрэл ([antenna]).
enum RobotMood { idle, happy, sad, jump, scared }

/// Роботын тогтмол өнгө — theme-ээс хамаарахгүй (цайвар/бараан аль алинд нэг дүр харагдана)
class RobotPalette {
  RobotPalette._();

  static const brand = Color(0xFF4F8CFF);
  static const brandHi = Color(0xFF6BA0FF);
  static const screen = Color(0xFF070A12);
  static const chest = Color(0xFF0C1220);
  static const leg = Color(0xFF2A3A55);
  static const antennaStem = Color(0xFF3D5070);
  static const eye = Color(0xFF7CF5FF);
  static const success = Color(0xFF3DDC97);
  static const danger = Color(0xFFFF6B7A);
  static const modifier = Color(0xFFFFD166);
  static const verb = Color(0xFFFF9A6B);
}

/// Хөдөлгөөнт робот. [size] = нийт өндөр (антенн оролцуулаад). Хөл нь widget-ийн доод ирмэг дээр зогсоно.
class Robot extends StatefulWidget {
  const Robot({
    super.key,
    this.size = 80,
    this.mood = RobotMood.idle,
    this.body = RobotPalette.brand,
    this.antenna = RobotPalette.success,
    this.facing = 1,
    this.squash = 1,
    this.rotation = 0,
  });

  final double size;
  final RobotMood mood;

  /// Биеийн өнгө (багийн өнгө г.м.). Толгой нь арай цайвар.
  final Color body;

  /// Антенны гэрэл — жишээ нь цагийн өнгийг дагана
  final Color antenna;

  /// 1 = баруун тийш, -1 = зүүн тийш харна
  final double facing;

  /// 1 = энгийн, <1 = хавтгайрсан (буух), >1 = сунасан (үсрэх)
  final double squash;

  /// Радиан — унахад эргэнэ
  final double rotation;

  @override
  State<Robot> createState() => _RobotState();
}

class _RobotState extends State<Robot> with SingleTickerProviderStateMixin {
  late final Ticker _ticker;
  double _t = 0;

  @override
  void initState() {
    super.initState();
    _ticker = createTicker((elapsed) => setState(() => _t = elapsed.inMicroseconds / 1000))..start();
  }

  @override
  void dispose() {
    _ticker.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return RepaintBoundary(
      child: CustomPaint(
        size: Size(widget.size * 0.62, widget.size),
        painter: RobotPainter(
          t: _t,
          mood: widget.mood,
          body: widget.body,
          antenna: widget.antenna,
          facing: widget.facing,
          squash: widget.squash,
          rotation: widget.rotation,
        ),
      ),
    );
  }
}

/// Роботыг өөр painter дотор зурах бол [paintRobot]-ыг шууд дууд (жишээ нь олон робот нэг canvas дээр).
class RobotPainter extends CustomPainter {
  RobotPainter({
    required this.t,
    required this.mood,
    required this.body,
    required this.antenna,
    this.facing = 1,
    this.squash = 1,
    this.rotation = 0,
  });

  final double t;
  final RobotMood mood;
  final Color body;
  final Color antenna;
  final double facing;
  final double squash;
  final double rotation;

  /// Дизайны нэгжээр робот ~82 өндөр
  static const designHeight = 82.0;

  @override
  void paint(Canvas canvas, Size size) {
    final scale = size.height / designHeight;
    paintRobot(
      canvas,
      Offset(size.width / 2, size.height - 1.5 * scale),
      scale: scale,
      t: t,
      mood: mood,
      body: body,
      antenna: antenna,
      facing: facing,
      squash: squash,
      rotation: rotation,
    );
  }

  @override
  bool shouldRepaint(RobotPainter old) =>
      old.t != t ||
      old.mood != mood ||
      old.body != body ||
      old.antenna != antenna ||
      old.facing != facing ||
      old.squash != squash ||
      old.rotation != rotation;
}

RRect _rr(double x, double y, double w, double h, double r) =>
    RRect.fromRectAndRadius(Rect.fromLTWH(x, y, w, h), Radius.circular(math.min(r, math.min(w, h) / 2)));

/// [feet] = хөлийн суурийн цэг. [t] = миллисекунд (хөдөлгөөн).
void paintRobot(
  Canvas canvas,
  Offset feet, {
  double scale = 1,
  required double t,
  RobotMood mood = RobotMood.idle,
  Color body = RobotPalette.brand,
  Color antenna = RobotPalette.success,
  double facing = 1,
  double squash = 1,
  double rotation = 0,
}) {
  final head = Color.lerp(body, Colors.white, 0.16)!;
  final p = Paint()..isAntiAlias = true;

  canvas.save();
  canvas.translate(feet.dx, feet.dy);
  canvas.scale(scale * facing, scale);
  if (rotation != 0) {
    canvas.translate(0, -30);
    canvas.rotate(rotation);
    canvas.translate(0, 30);
  }
  canvas.scale(1 / squash, squash);
  final bob = mood == RobotMood.jump || mood == RobotMood.scared ? 0.0 : math.sin(t / 420) * 1.6;
  canvas.translate(0, bob);

  // Сүүдэр
  p.color = Colors.black.withValues(alpha: 0.18);
  canvas.drawOval(Rect.fromCenter(center: Offset(0, -bob + 1), width: 30, height: 5), p);

  // Хөл
  p.color = RobotPalette.leg;
  final legSpread = mood == RobotMood.jump ? 4.0 : 7.0;
  final legLen = mood == RobotMood.jump ? 6.0 : 9.0;
  canvas.drawRRect(_rr(-legSpread - 4, -legLen, 8, legLen, 3), p);
  canvas.drawRRect(_rr(legSpread - 4, -legLen, 8, legLen, 3), p);

  // Бие
  final bodyY = -legLen - 24;
  p.color = body;
  canvas.drawRRect(_rr(-15, bodyY, 30, 26, 8), p);
  // Биеийн гэрэлтүүлэг
  p.color = Colors.white.withValues(alpha: 0.12);
  canvas.drawRRect(_rr(-13, bodyY + 2, 26, 6, 3), p);
  p.color = RobotPalette.chest;
  canvas.drawRRect(_rr(-8, bodyY + 7, 16, 11, 4), p);
  p.color = mood == RobotMood.sad || mood == RobotMood.scared ? RobotPalette.danger : RobotPalette.success;
  canvas.drawCircle(Offset(-3, bodyY + 12.5), 1.8, p);
  p.color = RobotPalette.modifier;
  canvas.drawCircle(Offset(3, bodyY + 12.5), 1.8, p);

  // Гар
  p.color = head;
  final armLift = switch (mood) {
    RobotMood.happy => -14.0,
    RobotMood.jump => -8.0,
    RobotMood.scared => -18.0,
    _ => 0.0,
  };
  final armSwing = switch (mood) {
    RobotMood.idle => math.sin(t / 500) * 2,
    RobotMood.scared => math.sin(t / 60) * 3,
    RobotMood.happy => math.sin(t / 120) * 3,
    _ => 0.0,
  };
  canvas.drawRRect(_rr(-23, bodyY + 4 + armLift + armSwing, 7, 16, 3.5), p);
  canvas.drawRRect(_rr(16, bodyY + 4 + armLift - armSwing, 7, 16, 3.5), p);

  // Толгой
  final headY = bodyY - 28;
  p.color = head;
  canvas.drawRRect(_rr(-17, headY, 34, 26, 9), p);
  p.color = Colors.white.withValues(alpha: 0.16);
  canvas.drawRRect(_rr(-14, headY + 2, 28, 5, 2.5), p);
  // Нүүрний дэлгэц
  p.color = RobotPalette.screen;
  canvas.drawRRect(_rr(-13, headY + 6, 26, 14, 5), p);

  // Нүд
  final eyeY = headY + 13;
  final stroke = Paint()
    ..style = PaintingStyle.stroke
    ..strokeWidth = 2
    ..strokeCap = StrokeCap.round;
  switch (mood) {
    case RobotMood.happy:
      stroke.color = RobotPalette.eye;
      for (final ex in const [-6.0, 6.0]) {
        canvas.drawArc(Rect.fromCircle(center: Offset(ex, eyeY + 1), radius: 3), math.pi, math.pi, false, stroke);
      }
    case RobotMood.sad:
      stroke.color = RobotPalette.danger;
      for (final ex in const [-6.0, 6.0]) {
        canvas.drawLine(Offset(ex - 3, eyeY - 3), Offset(ex + 3, eyeY + 3), stroke);
        canvas.drawLine(Offset(ex + 3, eyeY - 3), Offset(ex - 3, eyeY + 3), stroke);
      }
    case RobotMood.scared:
      for (final ex in const [-6.0, 6.0]) {
        p.color = Colors.white;
        canvas.drawOval(Rect.fromCenter(center: Offset(ex, eyeY), width: 7.2, height: 8.4), p);
        p.color = RobotPalette.screen;
        canvas.drawCircle(Offset(ex, eyeY), 1.4, p);
      }
    case RobotMood.idle || RobotMood.jump:
      final blink = math.sin(t / 1900) > 0.985 ? 0.25 : 1.0;
      p.color = RobotPalette.eye;
      for (final ex in const [-6.0, 6.0]) {
        canvas.drawOval(Rect.fromCenter(center: Offset(ex, eyeY), width: 6, height: 6 * blink), p);
      }
  }

  // Антенн — гэрэлтэй
  stroke
    ..color = RobotPalette.antennaStem
    ..strokeWidth = 2;
  canvas.drawLine(Offset(0, headY), Offset(0, headY - 11), stroke);
  final glow = Paint()
    ..color = antenna.withValues(alpha: 0.55)
    ..maskFilter = const MaskFilter.blur(BlurStyle.normal, 5);
  canvas.drawCircle(Offset(0, headY - 13), 6, glow);
  p.color = antenna;
  canvas.drawCircle(Offset(0, headY - 13), 3.5, p);

  canvas.restore();
}
