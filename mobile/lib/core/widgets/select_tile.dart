import 'package:material_ui/material_ui.dart';

import '../theme/app_colors.dart';
import '../theme/app_theme.dart';
import 'chunky_card.dart';

enum TileTone { normal, selected, correct, wrong, muted }

/// Сонголтын chunky хавтан — onboarding-ийн хариулт, шалгалтын сонголт.
class SelectTile extends StatelessWidget {
  const SelectTile({
    super.key,
    required this.title,
    this.subtitle,
    this.leading,
    this.tone = TileTone.normal,
    this.onTap,
    this.trailing,
    this.center = false,
  });

  final String title;
  final String? subtitle;
  final Widget? leading;
  final TileTone tone;
  final VoidCallback? onTap;
  final Widget? trailing;
  final bool center;

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    final (Color border, Color bg, Color fg) = switch (tone) {
      TileTone.selected => (c.brand, c.brand.withValues(alpha: 0.12), c.brand),
      TileTone.correct => (c.success, c.success.withValues(alpha: 0.14), c.success),
      TileTone.wrong => (c.danger, c.danger.withValues(alpha: 0.12), c.danger),
      TileTone.muted => (c.ink700, c.ink800, c.mist500),
      TileTone.normal => (c.ink600, c.ink800, c.mist100),
    };
    return ChunkyCard(
      onTap: onTap,
      borderColor: border,
      color: Color.alphaBlend(bg, c.ink800),
      radius: 18,
      padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 14),
      child: Row(
        children: [
          if (leading != null) ...[
            IconTheme(data: IconThemeData(color: tone == TileTone.normal ? c.mist400 : fg, size: 24), child: leading!),
            const SizedBox(width: 14),
          ],
          Expanded(
            child: Column(
              crossAxisAlignment: center ? CrossAxisAlignment.center : CrossAxisAlignment.start,
              children: [
                Text(
                  title,
                  textAlign: center ? TextAlign.center : TextAlign.start,
                  style: body(15.5, bold: true, color: tone == TileTone.normal ? c.mist50 : fg),
                ),
                if (subtitle != null) ...[
                  const SizedBox(height: 2),
                  Text(subtitle!, style: body(13, color: c.mist400)),
                ],
              ],
            ),
          ),
          ?trailing,
        ],
      ),
    );
  }
}
