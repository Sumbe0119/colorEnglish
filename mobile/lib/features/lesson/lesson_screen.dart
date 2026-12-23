import 'dart:math';

import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:material_ui/material_ui.dart';

import '../../core/api/api_exception.dart';
import '../../core/theme/app_colors.dart';
import '../../core/theme/app_theme.dart';
import '../../core/widgets/chunky_button.dart';
import '../../core/widgets/common.dart';
import '../../core/widgets/select_tile.dart';
import '../content/grammar_content.dart';
import '../learn/learn_data.dart';
import 'lesson_pages.dart';

/// Дүрмийн хичээл: тайлбарын картууд → нэг нэгээр асуулт → дүн (вэб: /rule/* хуудас).
class LessonScreen extends ConsumerWidget {
  const LessonScreen({super.key, required this.level, required this.ruleId});

  final String level;
  final int ruleId;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final rules = ref.watch(grammarRulesProvider(level));
    return Scaffold(
      body: SafeArea(
        child: rules.when(
          loading: () => const LoadingView(),
          error: (e, _) => ErrorView(message: 'Хичээлийг ачаалж чадсангүй', onRetry: () => ref.invalidate(grammarRulesProvider(level))),
          data: (list) {
            final rule = list.where((r) => r.id == ruleId).firstOrNull;
            if (rule == null) return ErrorView(message: 'Хичээл олдсонгүй', onRetry: () => context.pop());
            return _LessonFlow(level: level, rule: rule);
          },
        ),
      ),
    );
  }
}

class _LessonFlow extends ConsumerStatefulWidget {
  const _LessonFlow({required this.level, required this.rule});

  final String level;
  final GrammarRule rule;

  @override
  ConsumerState<_LessonFlow> createState() => _LessonFlowState();
}

class _LessonFlowState extends ConsumerState<_LessonFlow> {
  late final List<WidgetBuilder> _learn = buildLearnPages(widget.rule);
  late final List<(QuizQuestion, List<String>)> _quiz;
  int _page = 0;

  // Шалгалтын төлөв
  String? _selected;
  bool _checked = false;
  bool _showHint = false;
  int _correct = 0;

  // Дүн
  bool _submitting = false;
  QuizOutcome? _outcome;
  String? _submitError;

  int get _total => _learn.length + _quiz.length;
  bool get _inQuiz => _page >= _learn.length && _page < _total;
  bool get _finished => _page >= _total;

  @override
  void initState() {
    super.initState();
    final rnd = Random();
    _quiz = [for (final q in [...widget.rule.quiz]..shuffle(rnd)) (q, [...q.options]..shuffle(rnd))];
    ref.read(grammarApiProvider).markViewed(widget.level, widget.rule.id);
  }

  void _next() {
    setState(() {
      _page++;
      _selected = null;
      _checked = false;
      _showHint = false;
    });
    if (_finished) _submit();
  }

  void _check() {
    final (q, _) = _quiz[_page - _learn.length];
    final ok = _selected == q.answer;
    ok ? HapticFeedback.lightImpact() : HapticFeedback.heavyImpact();
    setState(() {
      _checked = true;
      if (ok) _correct++;
    });
  }

  Future<void> _submit() async {
    setState(() {
      _submitting = true;
      _submitError = null;
    });
    try {
      final outcome =
          await ref.read(grammarApiProvider).submitQuiz(widget.level, widget.rule.id, _correct, _quiz.length);
      ref.invalidate(grammarProgressProvider(widget.level));
      ref.invalidate(overviewProvider);
      if (mounted) setState(() => _outcome = outcome);
    } catch (e) {
      if (mounted) setState(() => _submitError = ApiException.from(e).message);
    } finally {
      if (mounted) setState(() => _submitting = false);
    }
  }

  void _restart() {
    setState(() {
      _page = _learn.length;
      _correct = 0;
      _outcome = null;
      _submitError = null;
      _quiz.shuffle();
    });
  }

  Future<void> _exit() async {
    if (_finished || _page == 0) {
      context.pop();
      return;
    }
    final c = context.colors;
    final leave = await showModalBottomSheet<bool>(
      context: context,
      builder: (ctx) => SafeArea(
        child: Padding(
          padding: const EdgeInsets.fromLTRB(24, 0, 24, 16),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              const Text('😢', textAlign: TextAlign.center, style: TextStyle(fontSize: 48)),
              const SizedBox(height: 8),
              Text('Хичээлээ орхих уу?', textAlign: TextAlign.center, style: Theme.of(ctx).textTheme.headlineSmall),
              const SizedBox(height: 6),
              Text('Одоо гарвал энэ шалгалтын явц хадгалагдахгүй.',
                  textAlign: TextAlign.center, style: body(15, color: c.mist300)),
              const SizedBox(height: 20),
              ChunkyButton(label: 'Үргэлжлүүлэх', onPressed: () => Navigator.pop(ctx, false)),
              const SizedBox(height: 6),
              ChunkyButton(label: 'Гарах', variant: ChunkyVariant.ghost, onPressed: () => Navigator.pop(ctx, true)),
            ],
          ),
        ),
      ),
    );
    if (leave == true && mounted) context.pop();
  }

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    return PopScope(
      canPop: _finished || _page == 0,
      onPopInvokedWithResult: (didPop, _) {
        if (!didPop) _exit();
      },
      child: Column(
        children: [
          if (!_finished)
            Padding(
              padding: const EdgeInsets.fromLTRB(4, 8, 16, 4),
              child: Row(
                children: [
                  IconButton(tooltip: 'Хаах', onPressed: _exit, icon: Icon(Icons.close_rounded, color: c.mist400, size: 28)),
                  Expanded(child: RoundedProgress(value: _page / _total)),
                  if (!_inQuiz && _quiz.isNotEmpty) ...[
                    const SizedBox(width: 4),
                    TextButton(
                      onPressed: () => setState(() => _page = _learn.length),
                      child: Text('Шалгалт', style: display(14, color: c.brand)),
                    ),
                  ],
                ],
              ),
            ),
          Expanded(
            child: AnimatedSwitcher(
              duration: const Duration(milliseconds: 220),
              layoutBuilder: (current, previous) => Stack(fit: StackFit.expand, children: [...previous, ?current]),
              transitionBuilder: (child, a) => FadeTransition(
                opacity: a,
                child: SlideTransition(position: Tween(begin: const Offset(0.05, 0), end: Offset.zero).animate(a), child: child),
              ),
              child: KeyedSubtree(key: ValueKey(_finished ? 'done' : _page), child: _content(context)),
            ),
          ),
        ],
      ),
    );
  }

  Widget _content(BuildContext context) {
    if (_finished) return _results(context);
    if (!_inQuiz) {
      return Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Expanded(
            child: SingleChildScrollView(padding: const EdgeInsets.fromLTRB(22, 14, 22, 20), child: _learn[_page](context)),
          ),
          _BottomBar(
            child: Row(
              children: [
                if (_page > 0) ...[
                  ChunkyButton(
                    label: 'Буцах',
                    variant: ChunkyVariant.secondary,
                    expand: false,
                    onPressed: () => setState(() => _page--),
                  ),
                  const SizedBox(width: 12),
                ],
                Expanded(
                  child: ChunkyButton(
                    label: _page == _learn.length - 1 ? 'Шалгалт эхлэх' : 'Үргэлжлүүлэх',
                    onPressed: _next,
                  ),
                ),
              ],
            ),
          ),
        ],
      );
    }
    return _question(context);
  }

  Widget _question(BuildContext context) {
    final c = context.colors;
    final (q, options) = _quiz[_page - _learn.length];
    final ok = _selected == q.answer;

    TileTone toneFor(String o) {
      if (!_checked) return o == _selected ? TileTone.selected : TileTone.normal;
      if (o == q.answer) return TileTone.correct;
      if (o == _selected) return TileTone.wrong;
      return TileTone.muted;
    }

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Expanded(
          child: ListView(
            padding: const EdgeInsets.fromLTRB(22, 14, 22, 20),
            children: [
              Text(q.kindLabel, style: Theme.of(context).textTheme.titleLarge),
              const SizedBox(height: 18),
              Container(
                padding: const EdgeInsets.all(18),
                decoration: BoxDecoration(
                  color: c.ink800,
                  borderRadius: BorderRadius.circular(18),
                  border: Border.all(color: c.ink700, width: 2),
                ),
                child: Text(q.question, style: display(20, weight: FontWeight.w700, color: c.mist50, height: 1.4)),
              ),
              if (q.hint != null && !_checked) ...[
                const SizedBox(height: 8),
                Align(
                  alignment: Alignment.centerLeft,
                  child: TextButton.icon(
                    onPressed: () => setState(() => _showHint = !_showHint),
                    icon: Icon(Icons.lightbulb_rounded, color: c.modifier, size: 20),
                    label: Text(_showHint ? q.hint! : 'Сануулга харах', style: body(14, bold: true, color: c.modifier)),
                  ),
                ),
              ],
              const SizedBox(height: 18),
              for (final o in options)
                Padding(
                  padding: const EdgeInsets.only(bottom: 10),
                  child: SelectTile(
                    title: o,
                    center: true,
                    tone: toneFor(o),
                    onTap: _checked ? null : () => setState(() => _selected = o),
                  ),
                ),
            ],
          ),
        ),
        if (!_checked)
          _BottomBar(child: ChunkyButton(label: 'Шалгах', onPressed: _selected == null ? null : _check))
        else
          _BottomBar(
            color: (ok ? c.success : c.danger).withValues(alpha: 0.12),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Row(
                  children: [
                    Icon(ok ? Icons.check_circle_rounded : Icons.cancel_rounded, color: ok ? c.success : c.danger, size: 30),
                    const SizedBox(width: 10),
                    Text(ok ? 'Зөв байна!' : 'Буруу байна', style: display(21, color: ok ? c.success : c.danger)),
                  ],
                ),
                if (!ok) ...[
                  const SizedBox(height: 6),
                  Text('Зөв хариулт: ${q.answer}', style: body(15, bold: true, color: c.danger)),
                ],
                if (q.explanation.isNotEmpty) ...[
                  const SizedBox(height: 6),
                  Text(q.explanation, style: body(14, color: c.mist200)),
                ],
                const SizedBox(height: 14),
                ChunkyButton(
                  label: 'Үргэлжлүүлэх',
                  variant: ok ? ChunkyVariant.success : ChunkyVariant.danger,
                  onPressed: _next,
                ),
              ],
            ),
          ),
      ],
    );
  }

  Widget _results(BuildContext context) {
    final c = context.colors;
    if (_submitting) return const LoadingView(label: 'Дүнг хадгалж байна…');
    final total = _quiz.length;
    final percent = total == 0 ? 100 : (_correct * 100 / total).round();
    final outcome = _outcome;
    final passed = outcome?.progress.rules[widget.rule.id]?.passed ?? false;
    final unlocked = outcome?.newlyUnlocked.isNotEmpty ?? false;
    final passPercent = outcome?.progress.passPercent;

    return Padding(
      padding: const EdgeInsets.fromLTRB(24, 24, 24, 20),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          const Spacer(),
          Text(percent == 100 ? '🏆' : (passed ? '🎉' : '💪'), textAlign: TextAlign.center, style: const TextStyle(fontSize: 72)),
          const SizedBox(height: 12),
          Text(
            percent == 100 ? 'Төгс гүйцэтгэл!' : (passed ? 'Хичээл дууслаа!' : 'Дахиад нэг оролдоё!'),
            textAlign: TextAlign.center,
            style: Theme.of(context).textTheme.headlineMedium,
          ),
          const SizedBox(height: 8),
          Text(widget.rule.title, textAlign: TextAlign.center, style: body(15, color: c.mist300)),
          const SizedBox(height: 24),
          Row(
            children: [
              Expanded(child: _Stat(label: 'Зөв', value: '$_correct/$total', color: c.success)),
              const SizedBox(width: 12),
              Expanded(child: _Stat(label: 'Оноо', value: '$percent%', color: c.modifier)),
            ],
          ),
          const SizedBox(height: 16),
          if (_submitError != null)
            ErrorBanner(_submitError!)
          else if (outcome != null)
            Text(
              passed
                  ? (unlocked ? 'Дараагийн хичээл нээгдлээ! 🔓' : 'Энэ хичээлд тэнцсэн байна.')
                  : 'Тэнцэхийн тулд ${passPercent ?? 0}%-иас дээш оноо авах хэрэгтэй.',
              textAlign: TextAlign.center,
              style: body(15, bold: true, color: passed ? c.success : c.mist300),
            ),
          const Spacer(),
          if (_submitError != null) ...[
            ChunkyButton(label: 'Дахин хадгалах', icon: Icons.refresh_rounded, onPressed: _submit),
            const SizedBox(height: 8),
          ],
          ChunkyButton(
            label: 'Үргэлжлүүлэх',
            variant: passed || _submitError != null ? ChunkyVariant.primary : ChunkyVariant.secondary,
            onPressed: () => context.pop(),
          ),
          if (!passed && _submitError == null) ...[
            const SizedBox(height: 8),
            ChunkyButton(label: 'Дахин оролдох', onPressed: _restart),
          ],
        ],
      ),
    );
  }
}

class _Stat extends StatelessWidget {
  const _Stat({required this.label, required this.value, required this.color});

  final String label;
  final String value;
  final Color color;

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    return Container(
      decoration: BoxDecoration(color: color, borderRadius: BorderRadius.circular(18)),
      padding: const EdgeInsets.fromLTRB(2, 0, 2, 2),
      child: Column(
        children: [
          Padding(
            padding: const EdgeInsets.symmetric(vertical: 5),
            child: Text(label.toUpperCase(), style: display(12, color: c.ink950).copyWith(letterSpacing: 0.8)),
          ),
          Container(
            width: double.infinity,
            padding: const EdgeInsets.symmetric(vertical: 14),
            decoration: BoxDecoration(color: c.ink800, borderRadius: BorderRadius.circular(16)),
            child: Text(value, textAlign: TextAlign.center, style: display(24, color: color)),
          ),
        ],
      ),
    );
  }
}

class _BottomBar extends StatelessWidget {
  const _BottomBar({required this.child, this.color});

  final Widget child;
  final Color? color;

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    return Container(
      padding: const EdgeInsets.fromLTRB(22, 16, 22, 16),
      decoration: BoxDecoration(
        color: color == null ? null : Color.alphaBlend(color!, c.ink900),
        border: Border(top: BorderSide(color: c.ink700, width: 2)),
      ),
      child: child,
    );
  }
}
