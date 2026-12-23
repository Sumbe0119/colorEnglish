import 'package:flutter/services.dart';
import 'package:material_ui/material_ui.dart';

import '../theme/app_colors.dart';
import '../theme/app_theme.dart';

enum ChunkyVariant { primary, secondary, success, danger, ghost }

/// Вэбийн `.btn-chunky` — доод ирмэгтэй "дарагддаг" товч (Duolingo маяг).
class ChunkyButton extends StatefulWidget {
  const ChunkyButton({
    super.key,
    required this.label,
    required this.onPressed,
    this.variant = ChunkyVariant.primary,
    this.icon,
    this.trailingIcon,
    this.loading = false,
    this.expand = true,
    this.compact = false,
  });

  final String label;
  final VoidCallback? onPressed;
  final ChunkyVariant variant;
  final IconData? icon;
  final IconData? trailingIcon;
  final bool loading;
  final bool expand;
  final bool compact;

  @override
  State<ChunkyButton> createState() => _ChunkyButtonState();
}

class _ChunkyButtonState extends State<ChunkyButton> {
  bool _down = false;
  static const _depth = 4.0;

  bool get _enabled => widget.onPressed != null && !widget.loading;

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    late Color face, shade, fg;
    Color? border;
    switch (widget.variant) {
      case ChunkyVariant.primary:
        face = c.brand;
        shade = c.brandShade;
        fg = c.onBrand;
      case ChunkyVariant.success:
        face = c.success;
        shade = Color.lerp(c.success, Colors.black, 0.3)!;
        fg = c.ink950;
      case ChunkyVariant.danger:
        face = c.danger;
        shade = Color.lerp(c.danger, Colors.black, 0.3)!;
        fg = c.ink950;
      case ChunkyVariant.secondary:
        face = c.ink800;
        shade = c.ink600;
        fg = c.mist100;
        border = c.ink600;
      case ChunkyVariant.ghost:
        face = Colors.transparent;
        shade = Colors.transparent;
        fg = c.brand;
    }
    if (!_enabled && !widget.loading) {
      face = widget.variant == ChunkyVariant.ghost ? Colors.transparent : c.ink700;
      shade = widget.variant == ChunkyVariant.ghost ? Colors.transparent : c.ink600;
      fg = c.mist500;
      border = null;
    }

    final pressed = _down && _enabled;
    final content = Row(
      mainAxisSize: widget.expand ? MainAxisSize.max : MainAxisSize.min,
      mainAxisAlignment: MainAxisAlignment.center,
      children: [
        if (widget.loading)
          SizedBox(width: 20, height: 20, child: CircularProgressIndicator(strokeWidth: 2.5, color: fg))
        else ...[
          if (widget.icon != null) ...[Icon(widget.icon, size: 20, color: fg), const SizedBox(width: 8)],
          Flexible(
            child: Text(
              widget.label.toUpperCase(),
              textAlign: TextAlign.center,
              style: display(widget.compact ? 14 : 15.5, color: fg).copyWith(letterSpacing: 0.6),
            ),
          ),
          if (widget.trailingIcon != null) ...[const SizedBox(width: 8), Icon(widget.trailingIcon, size: 20, color: fg)],
        ],
      ],
    );

    return Semantics(
      button: true,
      enabled: _enabled,
      label: widget.label,
      child: GestureDetector(
        behavior: HitTestBehavior.opaque,
        onTapDown: _enabled ? (_) => setState(() => _down = true) : null,
        onTapCancel: () => setState(() => _down = false),
        onTapUp: _enabled ? (_) => setState(() => _down = false) : null,
        onTap: _enabled
            ? () {
                HapticFeedback.lightImpact();
                widget.onPressed!();
              }
            : null,
        child: AnimatedContainer(
          duration: const Duration(milliseconds: 90),
          curve: Curves.easeOut,
          margin: EdgeInsets.only(top: pressed ? _depth : 0, bottom: pressed ? 0 : _depth),
          padding: EdgeInsets.symmetric(horizontal: widget.compact ? 16 : 20, vertical: widget.compact ? 11 : 15),
          decoration: BoxDecoration(
            color: face,
            borderRadius: BorderRadius.circular(16),
            border: border == null ? null : Border.all(color: border, width: 2),
            boxShadow: pressed || shade == Colors.transparent
                ? const []
                : [BoxShadow(color: shade, offset: const Offset(0, _depth))],
          ),
          child: content,
        ),
      ),
    );
  }
}
