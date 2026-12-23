import 'dart:math' as math;

import 'package:material_ui/material_ui.dart';

import '../../../../core/theme/app_theme.dart';

/// Гарч ирэхдээ "пүмп" хийж томорно (easeOutBack). [delay] — дараалж гаргахад.
class PopIn extends StatefulWidget {
  const PopIn({super.key, required this.child, this.delay = Duration.zero, this.duration = const Duration(milliseconds: 420), this.from = 0.4});

  final Widget child;
  final Duration delay;
  final Duration duration;
  final double from;

  @override
  State<PopIn> createState() => _PopInState();
}

class _PopInState extends State<PopIn> with SingleTickerProviderStateMixin {
  late final AnimationController _c = AnimationController(vsync: this, duration: widget.duration);

  @override
  void initState() {
    super.initState();
    Future<void>.delayed(widget.delay, () {
      if (mounted) _c.forward();
    });
  }

  @override
  void dispose() {
    _c.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return AnimatedBuilder(
      animation: _c,
      builder: (_, child) {
        final v = Curves.easeOutBack.transform(_c.value);
        return Opacity(
          opacity: Curves.easeOut.transform(_c.value),
          child: Transform.scale(scale: widget.from + (1 - widget.from) * v, child: child),
        );
      },
      child: widget.child,
    );
  }
}

/// [trigger] өөрчлөгдөх бүрт хэвтээ чичирнэ (буруу хариулт).
class Shake extends StatefulWidget {
  const Shake({super.key, required this.trigger, required this.child, this.distance = 10});

  final Object? trigger;
  final Widget child;
  final double distance;

  @override
  State<Shake> createState() => _ShakeState();
}

class _ShakeState extends State<Shake> with SingleTickerProviderStateMixin {
  late final AnimationController _c = AnimationController(vsync: this, duration: const Duration(milliseconds: 420));

  @override
  void didUpdateWidget(Shake old) {
    super.didUpdateWidget(old);
    if (old.trigger != widget.trigger) _c.forward(from: 0);
  }

  @override
  void dispose() {
    _c.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return AnimatedBuilder(
      animation: _c,
      builder: (_, child) {
        final v = _c.value;
        final dx = math.sin(v * math.pi * 6) * widget.distance * (1 - v);
        return Transform.translate(offset: Offset(dx, 0), child: child);
      },
      child: widget.child,
    );
  }
}

/// Тасралтгүй "амьсгалах" томрол (ЭХЛЭХ товч, идэвхтэй тоглогч).
class Pulse extends StatefulWidget {
  const Pulse({super.key, required this.child, this.scale = 1.06, this.period = const Duration(milliseconds: 1100)});

  final Widget child;
  final double scale;
  final Duration period;

  @override
  State<Pulse> createState() => _PulseState();
}

class _PulseState extends State<Pulse> with SingleTickerProviderStateMixin {
  late final AnimationController _c = AnimationController(vsync: this, duration: widget.period)..repeat(reverse: true);

  @override
  void dispose() {
    _c.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return AnimatedBuilder(
      animation: _c,
      builder: (_, child) => Transform.scale(scale: 1 + (widget.scale - 1) * Curves.easeInOut.transform(_c.value), child: child),
      child: widget.child,
    );
  }
}

/// "+12" мэт дээшээ хөвж алга болох текст. Key-г солих бүрт дахин тоглоно.
class FloatUpText extends StatefulWidget {
  const FloatUpText(this.text, {super.key, required this.color, this.size = 26, this.rise = 46});

  final String text;
  final Color color;
  final double size;
  final double rise;

  @override
  State<FloatUpText> createState() => _FloatUpTextState();
}

class _FloatUpTextState extends State<FloatUpText> with SingleTickerProviderStateMixin {
  late final AnimationController _c = AnimationController(vsync: this, duration: const Duration(milliseconds: 1000))..forward();

  @override
  void dispose() {
    _c.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return IgnorePointer(
      child: AnimatedBuilder(
        animation: _c,
        builder: (_, _) {
          final v = _c.value;
          return Transform.translate(
            offset: Offset(0, -widget.rise * Curves.easeOutCubic.transform(v)),
            child: Opacity(
              opacity: v < 0.6 ? 1 : (1 - (v - 0.6) / 0.4),
              child: Transform.scale(
                scale: 0.7 + 0.3 * Curves.easeOutBack.transform(math.min(1, v * 3)),
                child: Text(
                  widget.text,
                  style: display(widget.size, weight: FontWeight.w900, color: widget.color).copyWith(
                    shadows: [Shadow(color: Colors.black.withValues(alpha: 0.35), offset: const Offset(0, 2), blurRadius: 4)],
                  ),
                ),
              ),
            ),
          );
        },
      ),
    );
  }
}

/// Гэрэлтсэн, өнгө нь солигдох цагийн "гал хамгаалагч" зурвас (≥50% ногоон → шар → улаан, сүүлд анивчина).
class TimerFuse extends StatefulWidget {
  const TimerFuse({super.key, required this.fraction, this.height = 12, this.track});

  /// 1 → 0
  final double fraction;
  final double height;
  final Color? track;

  static Color colorFor(double f) {
    if (f > 0.5) return const Color(0xFF3DDC97);
    if (f > 0.25) return const Color(0xFFFFD166);
    return const Color(0xFFFF6B7A);
  }

  @override
  State<TimerFuse> createState() => _TimerFuseState();
}

class _TimerFuseState extends State<TimerFuse> with SingleTickerProviderStateMixin {
  /// Сүүлийн 15%-д анивчина (бусад үед зогссон — battery)
  late final AnimationController _blink = AnimationController(vsync: this, duration: const Duration(milliseconds: 420));

  bool get _low => widget.fraction > 0 && widget.fraction <= 0.15;

  @override
  void initState() {
    super.initState();
    _syncBlink();
  }

  @override
  void didUpdateWidget(TimerFuse old) {
    super.didUpdateWidget(old);
    _syncBlink();
  }

  void _syncBlink() {
    if (_low && !_blink.isAnimating) {
      _blink.repeat(reverse: true);
    } else if (!_low && _blink.isAnimating) {
      _blink
        ..stop()
        ..value = 0;
    }
  }

  @override
  void dispose() {
    _blink.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final height = widget.height;
    final track = widget.track;
    final f = widget.fraction.clamp(0.0, 1.0);
    final color = TimerFuse.colorFor(f);
    return AnimatedBuilder(
      animation: _blink,
      builder: (context, child) => Opacity(opacity: 1 - _blink.value * 0.55, child: child),
      child: LayoutBuilder(builder: (context, c) {
      final w = c.maxWidth * f;
      return Container(
        height: height,
        decoration: BoxDecoration(
          color: track ??
              Colors.black.withValues(alpha: Theme.of(context).brightness == Brightness.dark ? 0.3 : 0.08),
          borderRadius: BorderRadius.circular(height),
        ),
        alignment: Alignment.centerLeft,
        child: AnimatedContainer(
          duration: const Duration(milliseconds: 250),
          width: w,
          decoration: BoxDecoration(
            color: color,
            borderRadius: BorderRadius.circular(height),
            boxShadow: [BoxShadow(color: color.withValues(alpha: 0.6), blurRadius: 10)],
          ),
          alignment: Alignment.topCenter,
          padding: EdgeInsets.fromLTRB(height / 2, height * 0.22, height / 2, 0),
          child: w > height * 1.5
              ? Container(
                  height: height * 0.25,
                  decoration: BoxDecoration(color: Colors.white.withValues(alpha: 0.35), borderRadius: BorderRadius.circular(height)),
                )
              : null,
        ),
      );
      }),
    );
  }
}
