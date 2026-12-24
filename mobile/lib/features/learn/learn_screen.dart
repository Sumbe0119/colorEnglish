import '../../core/providers.dart';

import 'dart:math' as math;

import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:material_ui/material_ui.dart';

import '../../core/theme/app_colors.dart';
import '../../core/theme/app_theme.dart';
import '../../core/widgets/chunky_button.dart';
import '../../core/widgets/chunky_card.dart';
import '../../core/widgets/common.dart';
import '../../core/widgets/section_title.dart';
import '../auth/auth_controller.dart';
import '../content/grammar_content.dart';
import 'learn_data.dart';
import 'path_node.dart';

const levelNames = {
  'a1': 'Анхан шат',
  'a2': 'Дунд анхан',
  'b1': 'Дунд шат',
  'b2': 'Ахисан дунд',
  'c1': 'Ахисан шат',
};

const _unitSize = 5;

/// "Суралцах" таб — дүрмийн хичээлүүдийн Duolingo маягийн зам.
class LearnScreen extends ConsumerWidget {
  const LearnScreen({super.key});

  Future<void> _refresh(WidgetRef ref, String level) async {
    ref.invalidate(overviewProvider);
    ref.invalidate(grammarProgressProvider(level));
    await ref.read(grammarProgressProvider(level).future);
  }

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final level = ref.watch(activeLevelProvider);
    final overview = ref.watch(overviewProvider);
    final progress = ref.watch(grammarProgressProvider(level));
    final index = ref.watch(grammarIndexProvider);

    return Scaffold(
      body: SafeArea(
        bottom: false,
        child: Column(
          children: [
            _TopBar(level: level, overview: overview.value),
            Expanded(
              child: switch ((index, progress)) {
                (AsyncError(:final error), _) ||
                (_, AsyncError(:final error)) => ErrorView(
                  message: error.toString(),
                  onRetry: () => _refresh(ref, level),
                ),
                (AsyncData(value: final idx), AsyncData(value: final prog)) =>
                  RefreshIndicator(
                    onRefresh: () => _refresh(ref, level),
                    child: _PathList(
                      level: level,
                      rules: idx[level] ?? const [],
                      progress: prog,
                      overview: overview.value,
                    ),
                  ),
                _ => const LoadingView(),
              },
            ),
          ],
        ),
      ),
    );
  }
}

class _TopBar extends ConsumerWidget {
  const _TopBar({required this.level, required this.overview});

  final String level;
  final LearningOverview? overview;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final c = context.colors;
    final streak = overview?.streakDays ?? 0;
    return Container(
      padding: const EdgeInsets.fromLTRB(16, 8, 16, 8),
      decoration: BoxDecoration(
        border: Border(bottom: BorderSide(color: c.ink700, width: 2)),
      ),
      child: Row(
        children: [
          // Түвшин солих
          InkWell(
            borderRadius: BorderRadius.circular(12),
            onTap: () => _pickLevel(context, ref),
            child: Padding(
              padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 6),
              child: Row(
                children: [
                  Container(
                    padding: const EdgeInsets.symmetric(
                      horizontal: 8,
                      vertical: 3,
                    ),
                    decoration: BoxDecoration(
                      color: c.brand,
                      borderRadius: BorderRadius.circular(8),
                    ),
                    child: Text(
                      level.toUpperCase(),
                      style: display(14, color: c.onBrand),
                    ),
                  ),
                  const SizedBox(width: 6),
                  Icon(Icons.expand_more_rounded, color: c.mist400),
                ],
              ),
            ),
          ),
          const Spacer(),
          if (overview?.isVip == true) ...[
            Icon(Icons.workspace_premium_rounded, color: c.modifier, size: 24),
            const SizedBox(width: 14),
          ],
          Semantics(
            label: '$streak өдөр дараалан',
            child: Row(
              children: [
                Icon(
                  Icons.local_fire_department_rounded,
                  color: streak > 0 ? c.verb : c.ink500,
                  size: 26,
                ),
                const SizedBox(width: 2),
                Text(
                  '$streak',
                  style: display(17, color: streak > 0 ? c.verb : c.mist500),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  void _pickLevel(BuildContext context, WidgetRef ref) {
    final c = context.colors;
    showModalBottomSheet<void>(
      context: context,
      builder: (ctx) => SafeArea(
        child: Padding(
          padding: const EdgeInsets.fromLTRB(20, 0, 20, 16),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Text('Түвшин сонгох', style: Theme.of(ctx).textTheme.titleLarge),
              const SizedBox(height: 14),
              for (final l in grammarLevels) ...[
                Builder(
                  builder: (_) {
                    final g = overview?.grammar[l];
                    final selected = l == level;
                    return ChunkyCard(
                      radius: 18,
                      borderColor: selected ? c.brand : null,
                      padding: const EdgeInsets.symmetric(
                        horizontal: 16,
                        vertical: 12,
                      ),
                      onTap: () {
                        ref.read(selectedLevelProvider.notifier).select(l);
                        Navigator.pop(ctx);
                      },
                      child: Row(
                        children: [
                          Text(
                            l.toUpperCase(),
                            style: display(
                              18,
                              color: selected ? c.brand : c.mist50,
                            ),
                          ),
                          const SizedBox(width: 12),
                          Expanded(
                            child: Text(
                              levelNames[l]!,
                              style: body(15, bold: true, color: c.mist200),
                            ),
                          ),
                          if (g != null)
                            Text(
                              '${g.passed}/${g.total}',
                              style: display(13, color: c.mist400),
                            ),
                        ],
                      ),
                    );
                  },
                ),
                const SizedBox(height: 8),
              ],
            ],
          ),
        ),
      ),
    );
  }
}

class _PathList extends ConsumerWidget {
  const _PathList({
    required this.level,
    required this.rules,
    required this.progress,
    required this.overview,
  });

  final String level;
  final List<RuleSummary> rules;
  final GrammarLevelProgress progress;
  final LearningOverview? overview;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final c = context.colors;
    final unitColors = [c.brand, c.object, c.verb, c.subject, c.modifier];
    final currentId = rules
        .where(
          (r) =>
              (progress.rules[r.id]?.canOpen ?? false) &&
              !(progress.rules[r.id]?.passed ?? false),
        )
        .map((r) => r.id)
        .firstOrNull;
    final passed = rules
        .where((r) => progress.rules[r.id]?.passed == true)
        .length;
    final units = <List<RuleSummary>>[
      for (var i = 0; i < rules.length; i += _unitSize)
        rules.sublist(i, math.min(i + _unitSize, rules.length)),
    ];
    final name = ref.watch(authControllerProvider).user?.firstName;

    return ListView(
      padding: const EdgeInsets.fromLTRB(16, 16, 16, 40),
      children: [
        _DailyCard(overview: overview, name: name),
        if (overview?.promotion case final Map promotion)
          ListTile(
            leading: Icon(Icons.emoji_events_rounded, color: c.modifier),
            title: const Text('Баяр хүргэе! Түвшин ахилаа'),
            subtitle: Text(promotion['body']),
            trailing: IconButton(
              tooltip: 'Хаах',
              icon: const Icon(Icons.close),
              onPressed: () async {
                try {
                  await ref
                      .read(apiClientProvider)
                      .dio
                      .patch('/notifications/${promotion["id"]}/read');
                  if (context.mounted) ref.invalidate(overviewProvider);
                } catch (_) {
                  if (context.mounted) {
                    ScaffoldMessenger.of(context).showSnackBar(
                      const SnackBar(content: Text('Дахин оролдоорой')),
                    );
                  }
                }
              },
            ),
          ),
        if (overview?.assessment case final Map a)
          ExpansionTile(
            title: Text(
              'Тест · ${a["achieved"] ?? "A1-ээс өмнөх шат"} · ${a["correct"]}/40',
            ),
            subtitle: Text('${a["focus"]["level"]} · Чадварын үнэлгээ'),
            children: [
              if (a['delta'] != null)
                Text('Өмнөх тестээс өөрчлөгдсөн оноо: ${a["delta"]}'),
              for (final s in a['focus']['skills'])
                ListTile(
                  title: Text('${s["label"]} · ${s["correct"]}/${s["total"]}'),
                  subtitle: Text(
                    s['missing'] == 0
                        ? 'Шалгуур хангасан'
                        : '${s["missing"]} зөв хариулт дутуу',
                  ),
                ),
              const Text('Сонсох, ярих, бичихийг энэ тестээр үнэлээгүй.'),
            ],
          ),

        const SizedBox(height: 12),
        SectionTitle('${level.toUpperCase()} · Сурах зам'),
        if (rules.isNotEmpty) ...[
          Text(
            '$passed / ${rules.length} хичээл · ${(100 * passed / rules.length).round()}%',
            style: Theme.of(context).textTheme.labelLarge,
          ),
          const SizedBox(height: 8),
          LinearProgressIndicator(
            value: passed / rules.length,
            minHeight: 8,
            borderRadius: BorderRadius.circular(6),
          ),
        ],
        const SizedBox(height: 20),
        for (var u = 0; u < units.length; u++) ...[
          _UnitBanner(
            color: unitColors[u % unitColors.length],
            title: 'Хэсэг ${u + 1}',
            subtitle:
                '${level.toUpperCase()} · ${units[u].map((r) => r.title).take(2).join(', ')}',
            passed: units[u]
                .where((r) => progress.rules[r.id]?.passed ?? false)
                .length,
            total: units[u].length,
          ),
          const SizedBox(height: 18),
          for (var i = 0; i < units[u].length; i++)
            Builder(
              builder: (context) {
                final rule = units[u][i];
                final p = progress.rules[rule.id] ?? RuleProgress.empty;
                final globalIndex = u * _unitSize + i;
                // Зигзаг: хичээл бүр баруун/зүүн тийш бага зэрэг шилжинэ
                final offset =
                    math.sin(globalIndex * math.pi / 3.2) *
                    math.min(64.0, MediaQuery.sizeOf(context).width * .14);
                return Padding(
                  padding: const EdgeInsets.only(bottom: 14),
                  child: Transform.translate(
                    offset: Offset(offset, 0),
                    child: Center(
                      child: PathNode(
                        color: unitColors[u % unitColors.length],
                        state: nodeStateFor(p, isCurrent: rule.id == currentId),
                        label: '${rule.id}. ${rule.title}',
                        onTap: () => _openRule(context, rule, p),
                      ),
                    ),
                  ),
                );
              },
            ),
          const SizedBox(height: 18),
        ],
        if (rules.isNotEmpty &&
            rules.every((r) => progress.rules[r.id]?.passed ?? false))
          ChunkyCard(
            child: Column(
              children: [
                const Text('🏆', style: TextStyle(fontSize: 44)),
                const SizedBox(height: 8),
                Text(
                  '${level.toUpperCase()} түвшний бүх хичээлийг дуусгалаа!',
                  textAlign: TextAlign.center,
                  style: Theme.of(context).textTheme.titleLarge,
                ),
              ],
            ),
          ),
      ],
    );
  }

  void _openRule(BuildContext context, RuleSummary rule, RuleProgress p) {
    final c = context.colors;
    final (String status, Color tone) = p.passed
        ? (p.mastered ? 'Бүрэн эзэмшсэн ⭐' : 'Тэнцсэн ✓', c.success)
        : p.canOpen
        ? ('Нээлттэй', c.brand)
        : p.requiresVip
        ? ('VIP эрхтэй хэрэглэгчдэд нээлттэй', c.modifier)
        : ('Түгжээтэй', c.mist400);
    showModalBottomSheet<void>(
      context: context,
      builder: (ctx) => SafeArea(
        child: Padding(
          padding: const EdgeInsets.fromLTRB(24, 0, 24, 20),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Text(
                '${level.toUpperCase()} · ХИЧЭЭЛ ${rule.id}',
                style: display(
                  12.5,
                  color: c.mist400,
                ).copyWith(letterSpacing: 0.8),
              ),
              const SizedBox(height: 6),
              Text(rule.title, style: Theme.of(ctx).textTheme.headlineSmall),
              const SizedBox(height: 2),
              Text(rule.titleMn, style: body(15, color: c.mist300)),
              const SizedBox(height: 14),
              Row(
                children: [
                  Pill(label: status, color: tone),
                  if (p.total > 0) ...[
                    const SizedBox(width: 8),
                    Pill(
                      label: 'Шилдэг: ${p.best}/${p.total}',
                      icon: Icons.emoji_events_rounded,
                      color: c.modifier,
                    ),
                  ],
                ],
              ),
              const SizedBox(height: 14),
              if (!p.canOpen)
                Text(
                  p.requiresVip
                      ? 'Энэ хичээл VIP эрхтэй хэрэглэгчдэд нээлттэй. Өмнөх хичээлүүдээ давтаж бэлдээрэй.'
                      : 'Өмнөх хичээлийн шалгалтад тэнцсэний дараа нээгдэнэ.',
                  style: body(14.5, color: c.mist300),
                ),
              const SizedBox(height: 16),
              ChunkyButton(
                label: p.passed
                    ? 'Давтах'
                    : (p.viewed ? 'Үргэлжлүүлэх' : 'Хичээл эхлэх'),
                onPressed: p.canOpen
                    ? () {
                        Navigator.pop(ctx);
                        context.push('/lesson/$level/${rule.id}');
                      }
                    : null,
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _DailyCard extends StatelessWidget {
  const _DailyCard({required this.overview, required this.name});

  final LearningOverview? overview;
  final String? name;

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    final o = overview;
    final streak = o?.streakDays ?? 0;
    final active = o?.activeToday ?? false;
    return ChunkyCard(
      child: Row(
        children: [
          Container(
            width: 56,
            height: 56,
            decoration: BoxDecoration(
              color: (active ? c.verb : c.ink700).withValues(
                alpha: active ? 0.15 : 1,
              ),
              shape: BoxShape.circle,
            ),
            child: Icon(
              Icons.local_fire_department_rounded,
              size: 34,
              color: active ? c.verb : c.mist500,
            ),
          ),
          const SizedBox(width: 14),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  'Сайн байна уу${name == null ? '' : ', $name'} 👋',
                  style: Theme.of(context).textTheme.titleMedium,
                ),
                const SizedBox(height: 3),
                Text(
                  active
                      ? 'Өнөөдөр суралцсан байна — гайхалтай!'
                      : streak > 0
                      ? '$streak өдрийн цувралаа таслахгүй байгаарай!'
                      : 'Өнөөдөр ${o?.dailyGoalMinutes ?? 15} минут суралцаж цувралаа эхлүүл.',
                  style: body(13.5, color: c.mist400),
                ),
                if (o != null) ...[
                  const SizedBox(height: 8),
                  Row(
                    children: [
                      for (var d = 0; d < 7; d++)
                        Container(
                          width: 18,
                          height: 6,
                          margin: const EdgeInsets.only(right: 4),
                          decoration: BoxDecoration(
                            color: d < o.activeDaysLast7 ? c.verb : c.ink700,
                            borderRadius: BorderRadius.circular(4),
                          ),
                        ),
                      const SizedBox(width: 4),
                      Text(
                        '7 хоногт ${o.activeDaysLast7}/7',
                        style: body(11.5, bold: true, color: c.mist400),
                      ),
                    ],
                  ),
                ],
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class _UnitBanner extends StatelessWidget {
  const _UnitBanner({
    required this.color,
    required this.title,
    required this.subtitle,
    required this.passed,
    required this.total,
  });

  final Color color;
  final String title;
  final String subtitle;
  final int passed;
  final int total;

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    final shade = Color.lerp(color, Colors.black, 0.28)!;
    return Container(
      padding: const EdgeInsets.fromLTRB(18, 14, 18, 14),
      decoration: BoxDecoration(
        color: color,
        borderRadius: BorderRadius.circular(18),
        boxShadow: [BoxShadow(color: shade, offset: const Offset(0, 4))],
      ),
      child: Row(
        children: [
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  title.toUpperCase(),
                  style: display(
                    13,
                    color: c.ink950.withValues(alpha: 0.7),
                  ).copyWith(letterSpacing: 0.8),
                ),
                const SizedBox(height: 2),
                Text(
                  subtitle,
                  maxLines: 2,
                  overflow: TextOverflow.ellipsis,
                  style: display(17, color: c.ink950),
                ),
              ],
            ),
          ),
          const SizedBox(width: 10),
          Text('$passed/$total', style: display(16, color: c.ink950)),
        ],
      ),
    );
  }
}
