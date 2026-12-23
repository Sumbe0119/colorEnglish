import 'package:flutter/services.dart';
import 'package:material_ui/material_ui.dart';

import '../theme/app_colors.dart';

/// Вэбийн `.card-chunky` — бөөрөнхий, зузаан хүрээ, доод ирмэг илүү зузаан.
/// `onTap` өгвөл дарахад доош суух хөдөлгөөнтэй.
class ChunkyCard extends StatefulWidget {
  const ChunkyCard({
    super.key,
    required this.child,
    this.padding = const EdgeInsets.all(18),
    this.color,
    this.borderColor,
    this.onTap,
    this.radius = 20,
  });

  final Widget child;
  final EdgeInsetsGeometry padding;
  final Color? color;
  final Color? borderColor;
  final VoidCallback? onTap;
  final double radius;

  @override
  State<ChunkyCard> createState() => _ChunkyCardState();
}

class _ChunkyCardState extends State<ChunkyCard> {
  bool _down = false;

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    final border = widget.borderColor ?? c.ink700;
    final pressed = _down && widget.onTap != null;
    final card = AnimatedContainer(
      duration: MediaQuery.disableAnimationsOf(context) ? Duration.zero : const Duration(milliseconds: 110),
      margin: EdgeInsets.only(top: pressed ? 2 : 0),
      decoration: BoxDecoration(color: border, borderRadius: BorderRadius.circular(widget.radius)),
      padding: EdgeInsets.fromLTRB(1, 1, 1, pressed ? 1 : 3),
      child: Container(
        decoration: BoxDecoration(
          color: widget.color ?? c.ink800,
          borderRadius: BorderRadius.circular(widget.radius - 1),
        ),
        padding: widget.padding,
        child: widget.child,
      ),
    );
    if (widget.onTap == null) return card;
    return Padding(
      padding: EdgeInsets.only(bottom: pressed ? 0 : 2),
      child: GestureDetector(
        behavior: HitTestBehavior.opaque,
        onTapDown: (_) => setState(() => _down = true),
        onTapCancel: () => setState(() => _down = false),
        onTapUp: (_) => setState(() => _down = false),
        onTap: () {
          HapticFeedback.selectionClick();
          widget.onTap!();
        },
        child: card,
      ),
    );
  }
}
