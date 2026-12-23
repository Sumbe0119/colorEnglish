import 'package:material_ui/material_ui.dart';

import '../../core/theme/app_colors.dart';
import '../../core/theme/app_theme.dart';
import '../../core/widgets/colored_sentence.dart';
import '../content/grammar_content.dart';

/// Дүрмийн агуулгыг жижиг, нэг сэдэвтэй картууд болгон хуваана — дэлгэц бүрт нэг санаа.
List<WidgetBuilder> buildLearnPages(GrammarRule r) {
  return [
    (context) => _Intro(rule: r),
    (context) => _Structure(rule: r),
    if (r.examples.isNotEmpty) (context) => _ExamplesPage(title: 'Жишээ өгүүлбэрүүд', examples: r.examples, legend: true),
    for (final u in r.useCases)
      (context) => _ExamplesPage(eyebrow: 'Хэрэглээ', title: u.title, description: u.description, examples: u.examples),
    for (final f in r.forms)
      (context) => _ExamplesPage(eyebrow: 'Хэлбэр', title: f.label, structure: f.structure, examples: f.examples),
    if (r.commonMistakes.isNotEmpty) (context) => _Mistakes(rule: r),
    if (r.contrastPoints.isNotEmpty || r.notes.isNotEmpty) (context) => _Contrast(rule: r),
    if (r.dialogue.isNotEmpty) (context) => _Dialogue(rule: r),
  ];
}

class _Eyebrow extends StatelessWidget {
  const _Eyebrow(this.text, {this.color});

  final String text;
  final Color? color;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 6),
      child: Text(
        text.toUpperCase(),
        style: display(12.5, color: color ?? context.colors.brand).copyWith(letterSpacing: 0.9),
      ),
    );
  }
}

class _Panel extends StatelessWidget {
  const _Panel({required this.child, this.color});

  final Widget child;
  final Color? color;

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    final tone = color;
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: tone == null ? c.ink800 : Color.alphaBlend(tone.withValues(alpha: 0.1), c.ink800),
        borderRadius: BorderRadius.circular(18),
        border: Border.all(color: tone?.withValues(alpha: 0.4) ?? c.ink700, width: 2),
      ),
      child: child,
    );
  }
}

class _Intro extends StatelessWidget {
  const _Intro({required this.rule});

  final GrammarRule rule;

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        const _Eyebrow('Шинэ дүрэм'),
        Text(rule.title, style: display(32, color: c.mist50, height: 1.15)),
        const SizedBox(height: 4),
        Text(rule.titleMn, style: body(17, bold: true, color: c.mist300)),
        const SizedBox(height: 22),
        if (rule.hook.isNotEmpty)
          _Panel(
            color: c.modifier,
            child: Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Text('💭', style: TextStyle(fontSize: 26)),
                const SizedBox(width: 12),
                Expanded(child: Text(rule.hook, style: body(16, color: c.mist100))),
              ],
            ),
          ),
        const SizedBox(height: 18),
        Text(rule.summary, style: body(16.5, color: c.mist200, height: 1.55)),
      ],
    );
  }
}

class _Structure extends StatelessWidget {
  const _Structure({required this.rule});

  final GrammarRule rule;

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        const _Eyebrow('Бүтэц'),
        Text('Өгүүлбэр ингэж бүтнэ', style: Theme.of(context).textTheme.headlineSmall),
        const SizedBox(height: 18),
        _Panel(
          child: Wrap(
            spacing: 8,
            runSpacing: 10,
            crossAxisAlignment: WrapCrossAlignment.center,
            children: [
              for (var i = 0; i < rule.structureParts.length; i++) ...[
                if (i > 0) Text('+', style: display(18, color: c.mist500)),
                _PartChip(text: rule.structureParts[i].text, part: partFromName(rule.structureParts[i].part)),
              ],
              if (rule.structureParts.isEmpty) Text(rule.structure, style: display(17, color: c.mist50)),
            ],
          ),
        ),
        if (rule.tip.isNotEmpty) ...[
          const SizedBox(height: 16),
          _Panel(
            color: c.object,
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                _Eyebrow('💡 Санах арга', color: c.object),
                Text(rule.tip, style: body(15.5, color: c.mist100)),
              ],
            ),
          ),
        ],
        if (rule.signalWords.isNotEmpty) ...[
          const SizedBox(height: 16),
          const _Eyebrow('Дохио үгс'),
          Wrap(
            spacing: 8,
            runSpacing: 8,
            children: [
              for (final w in rule.signalWords)
                Container(
                  padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
                  decoration: BoxDecoration(
                    color: c.ink800,
                    borderRadius: BorderRadius.circular(99),
                    border: Border.all(color: c.ink600, width: 2),
                  ),
                  child: Text(w, style: body(14, bold: true, color: c.mist100)),
                ),
            ],
          ),
        ],
        const SizedBox(height: 18),
        Text(rule.description, style: body(15, color: c.mist300, height: 1.55)),
      ],
    );
  }
}

class _PartChip extends StatelessWidget {
  const _PartChip({required this.text, required this.part});

  final String text;
  final SentencePart? part;

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    final color = partColor(c, part);
    if (part == null) return Text(text, style: display(16, color: c.mist200));
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 7),
      decoration: BoxDecoration(
        color: color.withValues(alpha: 0.15),
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: color.withValues(alpha: 0.5), width: 2),
      ),
      child: Text(text, style: display(16, color: color)),
    );
  }
}

class _ExampleTile extends StatelessWidget {
  const _ExampleTile(this.example);

  final Example example;

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    return Padding(
      padding: const EdgeInsets.only(bottom: 10),
      child: _Panel(
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            ColoredSentence(example.en, size: 18),
            const SizedBox(height: 4),
            Text(example.mn, style: body(14.5, color: c.mist400)),
          ],
        ),
      ),
    );
  }
}

class _ExamplesPage extends StatelessWidget {
  const _ExamplesPage({
    required this.title,
    required this.examples,
    this.eyebrow,
    this.description,
    this.structure,
    this.legend = false,
  });

  final String? eyebrow;
  final String title;
  final String? description;
  final String? structure;
  final List<Example> examples;
  final bool legend;

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        if (eyebrow != null) _Eyebrow(eyebrow!),
        Text(title, style: Theme.of(context).textTheme.headlineSmall),
        if (structure != null) ...[
          const SizedBox(height: 10),
          Text(structure!, style: display(15.5, color: c.brand)),
        ],
        if (description != null) ...[
          const SizedBox(height: 10),
          Text(description!, style: body(15.5, color: c.mist200, height: 1.55)),
        ],
        const SizedBox(height: 18),
        if (legend) ...[const PartLegend(), const SizedBox(height: 14)],
        for (final e in examples) _ExampleTile(e),
      ],
    );
  }
}

class _Mistakes extends StatelessWidget {
  const _Mistakes({required this.rule});

  final GrammarRule rule;

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        _Eyebrow('Анхаар', color: c.danger),
        Text('Түгээмэл алдаанууд', style: Theme.of(context).textTheme.headlineSmall),
        const SizedBox(height: 18),
        for (final m in rule.commonMistakes)
          Padding(
            padding: const EdgeInsets.only(bottom: 12),
            child: _Panel(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Icon(Icons.close_rounded, color: c.danger, size: 22),
                      const SizedBox(width: 8),
                      Expanded(
                        child: Text(
                          stripMarkup(m.wrong),
                          style: body(16, bold: true, color: c.danger).copyWith(
                            decoration: TextDecoration.lineThrough,
                            decorationColor: c.danger,
                          ),
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 6),
                  Row(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Icon(Icons.check_rounded, color: c.success, size: 22),
                      const SizedBox(width: 8),
                      Expanded(child: Text(stripMarkup(m.correct), style: body(16, bold: true, color: c.success))),
                    ],
                  ),
                  const SizedBox(height: 8),
                  Text(m.explanation, style: body(14.5, color: c.mist300)),
                ],
              ),
            ),
          ),
      ],
    );
  }
}

class _Contrast extends StatelessWidget {
  const _Contrast({required this.rule});

  final GrammarRule rule;

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        const _Eyebrow('🇲🇳 Монгол хэлтэй харьцуулбал'),
        Text(rule.contrastTitle.isEmpty ? 'Анхаарах зүйлс' : rule.contrastTitle, style: Theme.of(context).textTheme.headlineSmall),
        const SizedBox(height: 18),
        for (final p in [...rule.contrastPoints, ...rule.notes])
          Padding(
            padding: const EdgeInsets.only(bottom: 12),
            child: Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Container(
                  margin: const EdgeInsets.only(top: 7),
                  width: 9,
                  height: 9,
                  decoration: BoxDecoration(color: c.brand, shape: BoxShape.circle),
                ),
                const SizedBox(width: 12),
                Expanded(child: Text(p, style: body(15.5, color: c.mist200, height: 1.5))),
              ],
            ),
          ),
      ],
    );
  }
}

class _Dialogue extends StatelessWidget {
  const _Dialogue({required this.rule});

  final GrammarRule rule;

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    final speakers = rule.dialogue.map((d) => d.speaker).toSet().toList();
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        const _Eyebrow('Харилцан яриа'),
        Text('Бодит ярианд', style: Theme.of(context).textTheme.headlineSmall),
        const SizedBox(height: 18),
        for (final d in rule.dialogue)
          Builder(builder: (context) {
            final right = speakers.indexOf(d.speaker).isOdd;
            return Align(
              alignment: right ? Alignment.centerRight : Alignment.centerLeft,
              child: Container(
                constraints: BoxConstraints(maxWidth: MediaQuery.sizeOf(context).width * 0.78),
                margin: const EdgeInsets.only(bottom: 10),
                padding: const EdgeInsets.fromLTRB(14, 10, 14, 12),
                decoration: BoxDecoration(
                  color: right ? c.brand.withValues(alpha: 0.14) : c.ink800,
                  borderRadius: BorderRadius.circular(18),
                  border: Border.all(color: right ? c.brand.withValues(alpha: 0.4) : c.ink700, width: 2),
                ),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(d.speaker, style: display(12.5, color: right ? c.brand : c.mist400)),
                    const SizedBox(height: 3),
                    ColoredSentence(d.en, size: 16),
                    const SizedBox(height: 3),
                    Text(d.mn, style: body(13.5, color: c.mist400)),
                  ],
                ),
              ),
            );
          }),
      ],
    );
  }
}
