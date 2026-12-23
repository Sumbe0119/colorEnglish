import 'package:flutter/services.dart';
import 'package:material_ui/material_ui.dart';

import '../../core/theme/app_colors.dart';
import '../../core/theme/app_theme.dart';
import 'learn_data.dart';

enum NodeState { mastered, passed, current, open, vip, locked }

NodeState nodeStateFor(RuleProgress p, {required bool isCurrent}) {
  if (p.passed) return p.mastered ? NodeState.mastered : NodeState.passed;
  if (isCurrent) return NodeState.current;
  if (p.canOpen) return NodeState.open;
  if (p.requiresVip) return NodeState.vip;
  return NodeState.locked;
}

/// Замын нэг хичээл — дугуй, "дарагддаг" товч. Одоогийн хичээл дээр "ЭХЛЭХ" бөмбөлөг үсэрнэ.
class PathNode extends StatefulWidget {
  const PathNode({super.key, required this.color, required this.state, required this.label, required this.onTap});

  final Color color;
  final NodeState state;
  final String label;
  final VoidCallback onTap;

  @override
  State<PathNode> createState() => _PathNodeState();
}

class _PathNodeState extends State<PathNode> with SingleTickerProviderStateMixin {
  late final AnimationController _bounce =
      AnimationController(vsync: this, duration: const Duration(milliseconds: 900))..repeat(reverse: true);
  bool _down = false;

  @override
  void dispose() {
    _bounce.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    final s = widget.state;
    final lockedLook = s == NodeState.locked || s == NodeState.vip;
    final face = switch (s) {
      NodeState.mastered => c.modifier,
      NodeState.passed => widget.color,
      NodeState.current || NodeState.open => widget.color,
      _ => c.ink700,
    };
    final shade = lockedLook ? c.ink600 : Color.lerp(face, Colors.black, 0.3)!;
    final icon = switch (s) {
      NodeState.mastered => Icons.star_rounded,
      NodeState.passed => Icons.check_rounded,
      NodeState.current => Icons.play_arrow_rounded,
      NodeState.open => Icons.menu_book_rounded,
      NodeState.vip => Icons.workspace_premium_rounded,
      NodeState.locked => Icons.lock_rounded,
    };
    final fg = lockedLook ? (s == NodeState.vip ? c.modifier : c.mist500) : c.ink950;
    const size = 72.0;
    const depth = 6.0;

    final button = GestureDetector(
      onTapDown: (_) => setState(() => _down = true),
      onTapCancel: () => setState(() => _down = false),
      onTapUp: (_) => setState(() => _down = false),
      onTap: () {
        HapticFeedback.lightImpact();
        widget.onTap();
      },
      child: SizedBox(
        width: size,
        height: size + depth,
        child: Stack(
          children: [
            Positioned(
              top: depth,
              child: Container(width: size, height: size, decoration: BoxDecoration(color: shade, shape: BoxShape.circle)),
            ),
            AnimatedPositioned(
              duration: const Duration(milliseconds: 80),
              top: _down ? depth : 0,
              child: Container(
                width: size,
                height: size,
                decoration: BoxDecoration(color: face, shape: BoxShape.circle),
                child: Icon(icon, size: 36, color: fg),
              ),
            ),
          ],
        ),
      ),
    );

    return Semantics(
      button: true,
      label: widget.label,
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          if (s == NodeState.current)
            AnimatedBuilder(
              animation: _bounce,
              builder: (_, child) => Transform.translate(offset: Offset(0, -6 * Curves.easeInOut.transform(_bounce.value)), child: child),
              child: Container(
                margin: const EdgeInsets.only(bottom: 8),
                padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 7),
                decoration: BoxDecoration(
                  color: c.ink800,
                  borderRadius: BorderRadius.circular(12),
                  border: Border.all(color: c.ink600, width: 2),
                ),
                child: Text('ЭХЛЭХ', style: display(13, color: widget.color).copyWith(letterSpacing: 0.8)),
              ),
            ),
          if (s == NodeState.current)
            Container(
              padding: const EdgeInsets.all(6),
              decoration: BoxDecoration(
                shape: BoxShape.circle,
                border: Border.all(color: widget.color.withValues(alpha: 0.35), width: 5),
              ),
              child: button,
            )
          else
            button,
        ],
      ),
    );
  }
}
