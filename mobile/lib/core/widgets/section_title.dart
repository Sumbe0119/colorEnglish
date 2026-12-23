import 'package:material_ui/material_ui.dart';

import '../theme/app_colors.dart';

class SectionTitle extends StatelessWidget {
  const SectionTitle(this.label, {super.key});
  final String label;
  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 10),
      child: Row(
        children: [
          for (final tone in [c.subject, c.verb, c.object, c.modifier])
            Container(
              height: 16,
              width: 6,
              margin: const EdgeInsets.only(right: 2),
              decoration: BoxDecoration(
                color: tone,
                borderRadius: BorderRadius.circular(5),
              ),
            ),
          const SizedBox(width: 8),
          Expanded(
            child: Text(label, style: Theme.of(context).textTheme.titleLarge),
          ),
        ],
      ),
    );
  }
}
