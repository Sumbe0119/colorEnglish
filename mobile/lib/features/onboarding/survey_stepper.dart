import 'package:material_ui/material_ui.dart';

import '../../core/theme/app_colors.dart';
import '../../core/theme/app_theme.dart';
import '../../core/widgets/chunky_button.dart';
import '../../core/widgets/select_tile.dart';
import '../content/survey_content.dart';

/// Нэг дэлгэцэнд нэг асуулт — сонгоход дараагийнх руу автоматаар шилжинэ (Duolingo маяг).
/// Суралцах арга барил болон MBTI судалгаа хоёуланд ашиглана.
class SurveyStepper extends StatefulWidget {
  const SurveyStepper({
    super.key,
    required this.intro,
    required this.questions,
    required this.answers,
    required this.onAnswer,
    required this.onComplete,
    required this.onBackAtStart,
    this.startAtEnd = false,
  });

  final String intro;
  final List<SurveyQuestion> questions;
  final List<String?> answers;
  final void Function(int index, String value) onAnswer;
  final VoidCallback onComplete;
  final VoidCallback onBackAtStart;

  /// Бүгдийг хариулсан хэрэглэгч буцаж ирэхэд сүүлийн асуултаас эхэлнэ
  final bool startAtEnd;

  @override
  State<SurveyStepper> createState() => _SurveyStepperState();
}

class _SurveyStepperState extends State<SurveyStepper> {
  late int _index;
  bool _advancing = false;

  @override
  void initState() {
    super.initState();
    final firstEmpty = widget.answers.indexWhere((a) => a == null);
    _index = widget.startAtEnd || firstEmpty == -1 ? widget.questions.length - 1 : firstEmpty;
  }

  Future<void> _pick(String value) async {
    if (_advancing) return;
    widget.onAnswer(_index, value);
    setState(() => _advancing = true);
    await Future<void>.delayed(const Duration(milliseconds: 280));
    if (!mounted) return;
    setState(() => _advancing = false);
    if (_index < widget.questions.length - 1) {
      setState(() => _index++);
    }
  }

  void _prev() {
    if (_index == 0) {
      widget.onBackAtStart();
    } else {
      setState(() => _index--);
    }
  }

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    final q = widget.questions[_index];
    final selected = _index < widget.answers.length ? widget.answers[_index] : null;
    final isLast = _index == widget.questions.length - 1;
    final allDone = widget.answers.every((a) => a != null);

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Expanded(
          child: ListView(
            padding: const EdgeInsets.fromLTRB(24, 20, 24, 8),
            children: [
              Row(
                children: [
                  Text(widget.intro.toUpperCase(), style: display(12.5, color: c.brand).copyWith(letterSpacing: 0.8)),
                  const Spacer(),
                  Text('${_index + 1} / ${widget.questions.length}', style: display(12.5, color: c.mist400)),
                ],
              ),
              const SizedBox(height: 14),
              AnimatedSwitcher(
                duration: const Duration(milliseconds: 220),
                child: Column(
                  key: ValueKey(_index),
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    Text(q.text, style: Theme.of(context).textTheme.headlineSmall),
                    const SizedBox(height: 22),
                    for (final o in q.options)
                      Padding(
                        padding: const EdgeInsets.only(bottom: 10),
                        child: SelectTile(
                          title: o.text,
                          tone: selected == o.value ? TileTone.selected : TileTone.normal,
                          onTap: () => _pick(o.value),
                        ),
                      ),
                  ],
                ),
              ),
            ],
          ),
        ),
        Container(
          padding: const EdgeInsets.fromLTRB(24, 12, 24, 16),
          decoration: BoxDecoration(border: Border(top: BorderSide(color: c.ink700, width: 2))),
          child: Row(
            children: [
              Expanded(
                child: ChunkyButton(label: 'Өмнөх', variant: ChunkyVariant.secondary, onPressed: _prev),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: isLast
                    ? ChunkyButton(label: 'Дуусгах', onPressed: allDone ? widget.onComplete : null)
                    : ChunkyButton(
                        label: 'Дараах',
                        onPressed: selected == null ? null : () => setState(() => _index++),
                      ),
              ),
            ],
          ),
        ),
      ],
    );
  }
}
