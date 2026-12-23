import 'package:material_ui/material_ui.dart';

import '../theme/app_colors.dart';
import '../theme/app_theme.dart';

/// ColorEnglish-ийн өгүүлбэрийн гишүүд (вэб: lib/grammar/markup.ts)
enum SentencePart { subject, verb, object, modifier }

const partLabel = {
  SentencePart.subject: 'Эзэн',
  SentencePart.verb: 'Үйл үг',
  SentencePart.object: 'Тусагдахуун',
  SentencePart.modifier: 'Нөхцөл',
};

Color partColor(AppColors c, SentencePart? p) => switch (p) {
      SentencePart.subject => c.subject,
      SentencePart.verb => c.verb,
      SentencePart.object => c.object,
      SentencePart.modifier => c.modifier,
      null => c.mist100,
    };

SentencePart? partFromName(String? name) => switch (name) {
      'subject' || 's' => SentencePart.subject,
      'verb' || 'v' => SentencePart.verb,
      'object' || 'o' => SentencePart.object,
      'modifier' || 'm' => SentencePart.modifier,
      _ => null,
    };

typedef SentenceToken = ({String text, SentencePart? part});

final _markup = RegExp(r'\[([^\[\]]+)\]\(([svom])\)');

/// `[She](s) [is](v) [tired](o).` → өнгөт token-ууд
List<SentenceToken> tokenize(String en) {
  final tokens = <SentenceToken>[];
  var cursor = 0;
  for (final m in _markup.allMatches(en)) {
    if (m.start > cursor) tokens.add((text: en.substring(cursor, m.start), part: null));
    tokens.add((text: m.group(1)!, part: partFromName(m.group(2))));
    cursor = m.end;
  }
  if (cursor < en.length) tokens.add((text: en.substring(cursor), part: null));
  return tokens;
}

String stripMarkup(String en) => en.replaceAllMapped(_markup, (m) => m.group(1)!);

/// Өнгөт өгүүлбэр — гишүүн бүр өөрийн өнгөтэй, доогуур зураастай.
class ColoredSentence extends StatelessWidget {
  const ColoredSentence(this.en, {super.key, this.size = 18, this.center = false});

  final String en;
  final double size;
  final bool center;

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    final base = display(size, weight: FontWeight.w700, color: c.mist50, height: 1.45);
    return Text.rich(
      TextSpan(
        children: [
          for (final t in tokenize(en))
            TextSpan(
              text: t.text,
              style: t.part == null
                  ? base
                  : base.copyWith(
                      color: partColor(c, t.part),
                      decoration: TextDecoration.underline,
                      decorationColor: partColor(c, t.part).withValues(alpha: 0.45),
                      decorationThickness: 2.5,
                    ),
            ),
        ],
      ),
      textAlign: center ? TextAlign.center : TextAlign.start,
    );
  }
}

/// Өнгөний тайлбар (Эзэн · Үйл үг · Тусагдахуун · Нөхцөл)
class PartLegend extends StatelessWidget {
  const PartLegend({super.key});

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    return Wrap(
      spacing: 12,
      runSpacing: 6,
      children: [
        for (final p in SentencePart.values)
          Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              Container(width: 10, height: 10, decoration: BoxDecoration(color: partColor(c, p), shape: BoxShape.circle)),
              const SizedBox(width: 5),
              Text(partLabel[p]!, style: body(12.5, bold: true, color: c.mist300)),
            ],
          ),
      ],
    );
  }
}
