import 'dart:math' as math;

import 'package:flutter/scheduler.dart';
import 'package:material_ui/material_ui.dart';

/// Ялалт, шинэ рекорд, түвшин нээгдэхэд — confetti / салют.
/// ```dart
/// final confetti = ConfettiController();
/// Stack(children: [game, ConfettiLayer(controller: confetti)]);
/// confetti.burst();               // дэлгэцийн дээд хэсгээс
/// confetti.burst(origin: const Alignment(0, 0.4), count: 40); // тодорхой цэгээс
/// ```
class ConfettiController extends ChangeNotifier {
  final List<({Alignment origin, int count, bool fireworks})> _pending = [];

  /// [fireworks] = true бол дугуй тэсрэлт (салют), үгүй бол дээшээ цацаад унах confetti
  void burst({Alignment origin = const Alignment(0, -0.35), int count = 90, bool fireworks = false}) {
    _pending.add((origin: origin, count: count, fireworks: fireworks));
    notifyListeners();
  }
}

const confettiColors = [
  Color(0xFF4F8CFF),
  Color(0xFFFF9A6B),
  Color(0xFF3DDC97),
  Color(0xFFFFD166),
  Color(0xFFFF6B7A),
  Color(0xFFC58CFF),
  Colors.white,
];

class _Piece {
  _Piece(this.pos, this.vel, this.color, this.size, this.spin, this.round, this.life, this.drag, this.gravity);

  Offset pos;
  Offset vel;
  final Color color;
  final double size;
  final double spin;
  final bool round;
  double age = 0;
  final double life;
  final double drag;
  final double gravity;
}

/// Дэлгэц дээр confetti зурна (дарахад саад болохгүй). Хоосон үед ticker зогсоно.
class ConfettiLayer extends StatefulWidget {
  const ConfettiLayer({super.key, required this.controller});

  final ConfettiController controller;

  @override
  State<ConfettiLayer> createState() => _ConfettiLayerState();
}

class _ConfettiLayerState extends State<ConfettiLayer> with SingleTickerProviderStateMixin {
  late final Ticker _ticker;
  final _pieces = <_Piece>[];
  final _rnd = math.Random();
  Duration _last = Duration.zero;
  Size _size = Size.zero;

  @override
  void initState() {
    super.initState();
    _ticker = createTicker(_tick);
    widget.controller.addListener(_spawn);
  }

  @override
  void didUpdateWidget(ConfettiLayer old) {
    super.didUpdateWidget(old);
    if (old.controller != widget.controller) {
      old.controller.removeListener(_spawn);
      widget.controller.addListener(_spawn);
    }
  }

  @override
  void dispose() {
    widget.controller.removeListener(_spawn);
    _ticker.dispose();
    super.dispose();
  }

  void _spawn() {
    if (_size == Size.zero) return;
    for (final b in widget.controller._pending) {
      final o = b.origin.alongSize(_size);
      for (var i = 0; i < b.count; i++) {
        final a = b.fireworks ? _rnd.nextDouble() * math.pi * 2 : -math.pi / 2 + (_rnd.nextDouble() - 0.5) * 1.9;
        final speed = b.fireworks ? 140 + _rnd.nextDouble() * 220 : 380 + _rnd.nextDouble() * 520;
        _pieces.add(_Piece(
          o,
          Offset(math.cos(a), math.sin(a)) * speed,
          confettiColors[_rnd.nextInt(confettiColors.length)],
          b.fireworks ? 2.5 + _rnd.nextDouble() * 2.5 : 6 + _rnd.nextDouble() * 6,
          (_rnd.nextDouble() - 0.5) * 14,
          b.fireworks || _rnd.nextDouble() < 0.3,
          b.fireworks ? 1.1 + _rnd.nextDouble() * 0.6 : 2.2 + _rnd.nextDouble() * 1.2,
          b.fireworks ? 1.6 : 0.9,
          b.fireworks ? 120 : 900,
        ));
      }
    }
    widget.controller._pending.clear();
    _last = Duration.zero;
    if (!_ticker.isActive) _ticker.start();
  }

  void _tick(Duration elapsed) {
    final dt = _last == Duration.zero ? 1 / 60 : (elapsed - _last).inMicroseconds / 1e6;
    _last = elapsed;
    for (final p in _pieces) {
      p.age += dt;
      p.vel = Offset(p.vel.dx * (1 - p.drag * dt), p.vel.dy * (1 - p.drag * dt) + p.gravity * dt);
      p.pos += p.vel * dt;
    }
    _pieces.removeWhere((p) => p.age >= p.life || p.pos.dy > _size.height + 40);
    if (_pieces.isEmpty) {
      _ticker.stop();
      _last = Duration.zero;
    }
    setState(() {});
  }

  @override
  Widget build(BuildContext context) {
    return IgnorePointer(
      child: LayoutBuilder(builder: (context, c) {
        _size = c.biggest;
        return RepaintBoundary(child: CustomPaint(size: c.biggest, painter: _ConfettiPainter(_pieces)));
      }),
    );
  }
}

class _ConfettiPainter extends CustomPainter {
  _ConfettiPainter(this.pieces) : _version = Object();

  final List<_Piece> pieces;
  final Object _version;

  @override
  void paint(Canvas canvas, Size size) {
    final p = Paint();
    for (final c in pieces) {
      final fade = (1 - c.age / c.life).clamp(0.0, 1.0);
      p.color = c.color.withValues(alpha: math.min(1, fade * 1.6));
      if (c.round) {
        canvas.drawCircle(c.pos, c.size / 2, p);
      } else {
        canvas.save();
        canvas.translate(c.pos.dx, c.pos.dy);
        canvas.rotate(c.age * c.spin);
        // Эргэх мэт — өргөн нь хэлбэлзэнэ
        final wobble = math.cos(c.age * c.spin * 1.3).abs() * 0.8 + 0.2;
        canvas.drawRect(Rect.fromCenter(center: Offset.zero, width: c.size * wobble, height: c.size * 0.55), p);
        canvas.restore();
      }
    }
  }

  @override
  bool shouldRepaint(_ConfettiPainter old) => old._version != _version;
}
