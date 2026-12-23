import 'package:material_ui/material_ui.dart';

import '../theme/app_colors.dart';
import '../theme/app_theme.dart';

/// "Color English" wordmark — "Color" үсэг бүр өгүүлбэрийн гишүүдийн өнгөөр.
class BrandLogo extends StatelessWidget {
  const BrandLogo({super.key, this.size = 26});

  final double size;

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    final colors = [c.subject, c.verb, c.object, c.modifier, c.subject];
    const word = 'Color';
    return Text.rich(
      TextSpan(
        children: [
          for (var i = 0; i < word.length; i++)
            TextSpan(text: word[i], style: display(size, weight: FontWeight.w900, color: colors[i])),
          TextSpan(text: 'English', style: display(size, weight: FontWeight.w900, color: c.mist50)),
        ],
      ),
    );
  }
}
