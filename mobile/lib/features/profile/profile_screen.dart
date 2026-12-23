import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:material_ui/material_ui.dart';

import '../../core/api/api_exception.dart';
import '../../core/providers.dart';
import '../../core/theme/app_colors.dart';
import '../../core/theme/app_theme.dart';
import '../../core/theme/theme_mode.dart';
import '../../core/widgets/chunky_button.dart';
import '../../core/widgets/chunky_card.dart';
import '../../core/widgets/common.dart';
import '../auth/auth_controller.dart';
import '../content/survey_content.dart';
import '../learn/learn_data.dart';

/// GET /profile (вэб: StudentProfile)
class StudentProfile {
  const StudentProfile({
    required this.currentLevel,
    required this.dailyGoalMinutes,
    required this.interests,
    this.selfAssessedLevel,
    this.placementLevel,
    this.dominantStyle,
    this.styleScores,
    this.mbtiType,
    this.mbtiScores,
  });

  final String currentLevel;
  final String? selfAssessedLevel;
  final String? placementLevel;
  final int dailyGoalMinutes;
  final List<String> interests;
  final String? dominantStyle;
  final Map<String, num>? styleScores;
  final String? mbtiType;
  final Map<String, num>? mbtiScores;

  static Map<String, num>? _scores(Object? raw) =>
      raw is Map ? raw.map((k, v) => MapEntry(k as String, v is num ? v : 0)) : null;

  factory StudentProfile.fromJson(Map<String, dynamic> j) => StudentProfile(
        currentLevel: (j['currentLevel'] as String?) ?? 'A1',
        selfAssessedLevel: j['selfAssessedLevel'] as String?,
        placementLevel: j['placementLevel'] as String?,
        dailyGoalMinutes: (j['dailyGoalMinutes'] as num?)?.toInt() ?? 15,
        interests: List<String>.from((j['interests'] as List?) ?? const []),
        dominantStyle: j['dominantLearningStyle'] as String?,
        styleScores: _scores(j['learningStyleScores']),
        mbtiType: j['mbtiType'] as String?,
        mbtiScores: _scores(j['mbtiScores']),
      );
}

final profileProvider = FutureProvider<StudentProfile>((ref) async {
  try {
    final res = await ref.watch(apiClientProvider).dio.get<Map<String, dynamic>>('/profile');
    return StudentProfile.fromJson(res.data!);
  } catch (e) {
    throw ApiException.from(e, fallback: 'Профайлыг татаж чадсангүй');
  }
});

String formatLevel(String code) => code.replaceAll('_', '+');

class ProfileScreen extends ConsumerWidget {
  const ProfileScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final c = context.colors;
    final user = ref.watch(authControllerProvider).user;
    final profile = ref.watch(profileProvider);
    final overview = ref.watch(overviewProvider).value;
    final surveys = ref.watch(surveysProvider).value;

    return Scaffold(
      appBar: AppBar(title: const Text('Профайл')),
      body: RefreshIndicator(
        onRefresh: () async {
          ref.invalidate(overviewProvider);
          ref.invalidate(profileProvider);
          await ref.read(profileProvider.future);
        },
        child: ListView(
          padding: const EdgeInsets.fromLTRB(16, 8, 16, 40),
          children: [
            // Толгой
            Row(
              children: [
                Container(
                  width: 72,
                  height: 72,
                  alignment: Alignment.center,
                  decoration: BoxDecoration(
                    color: c.brand.withValues(alpha: 0.15),
                    shape: BoxShape.circle,
                    border: Border.all(color: c.brand, width: 3),
                  ),
                  child: Text(user?.initial ?? '?', style: display(30, color: c.brand)),
                ),
                const SizedBox(width: 16),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(user?.displayName ?? '', style: Theme.of(context).textTheme.headlineSmall),
                      Text(user?.email ?? '', style: body(14, color: c.mist400)),
                      const SizedBox(height: 6),
                      Wrap(
                        spacing: 6,
                        runSpacing: 6,
                        children: [
                          if (profile.value != null)
                            Pill(label: 'Түвшин ${formatLevel(profile.value!.currentLevel)}', icon: Icons.school_rounded, color: c.brand),
                          if (overview?.isVip == true)
                            Pill(label: overview!.staff ? 'Бүх контент нээлттэй' : 'VIP', icon: Icons.workspace_premium_rounded, color: c.modifier),
                        ],
                      ),
                    ],
                  ),
                ),
              ],
            ),
            const SizedBox(height: 20),
            if (overview != null)
              Row(
                children: [
                  Expanded(child: _StatBox(icon: Icons.local_fire_department_rounded, color: c.verb, value: '${overview.streakDays}', label: 'Өдөр дараалан')),
                  const SizedBox(width: 10),
                  Expanded(
                    child: _StatBox(
                      icon: Icons.check_circle_rounded,
                      color: c.success,
                      value: '${overview.grammar.values.fold<int>(0, (s, g) => s + g.passed)}',
                      label: 'Тэнцсэн хичээл',
                    ),
                  ),
                  const SizedBox(width: 10),
                  Expanded(child: _StatBox(icon: Icons.timer_rounded, color: c.subject, value: '${overview.dailyGoalMinutes}', label: 'Өдрийн зорилго (мин)')),
                ],
              ),
            const SizedBox(height: 20),
            profile.when(
              loading: () => const Padding(padding: EdgeInsets.all(24), child: LoadingView()),
              error: (e, _) => ErrorView(message: e.toString(), onRetry: () => ref.invalidate(profileProvider)),
              data: (p) => surveys == null
                  ? const SizedBox.shrink()
                  : Column(
                      children: [
                        if (p.dominantStyle != null && p.styleScores != null) _LearningStyleCard(profile: p, surveys: surveys),
                        if (p.mbtiType != null) ...[const SizedBox(height: 14), _MbtiCard(profile: p, surveys: surveys)],
                      ],
                    ),
            ),
            const SizedBox(height: 24),
            Text('Тохиргоо', style: Theme.of(context).textTheme.titleLarge),
            const SizedBox(height: 12),
            const _ThemePicker(),
            const SizedBox(height: 12),
            ChunkyCard(
              padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 14),
              onTap: () => context.push('/devices'),
              child: Row(
                children: [
                  Icon(Icons.devices_rounded, color: c.mist300),
                  const SizedBox(width: 12),
                  Expanded(child: Text('Төхөөрөмжүүд', style: body(15.5, bold: true, color: c.mist100))),
                  Icon(Icons.chevron_right_rounded, color: c.mist500),
                ],
              ),
            ),
            const SizedBox(height: 24),
            ChunkyButton(
              label: 'Гарах',
              icon: Icons.logout_rounded,
              variant: ChunkyVariant.secondary,
              onPressed: () => ref.read(authControllerProvider.notifier).logout(),
            ),
          ],
        ),
      ),
    );
  }
}

class _StatBox extends StatelessWidget {
  const _StatBox({required this.icon, required this.color, required this.value, required this.label});

  final IconData icon;
  final Color color;
  final String value;
  final String label;

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    return ChunkyCard(
      radius: 18,
      padding: const EdgeInsets.fromLTRB(12, 12, 12, 10),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Icon(icon, color: color, size: 22),
              const SizedBox(width: 4),
              Text(value, style: display(20, color: c.mist50)),
            ],
          ),
          const SizedBox(height: 2),
          Text(label, maxLines: 2, style: body(11.5, bold: true, color: c.mist400)),
        ],
      ),
    );
  }
}

class _Bar extends StatelessWidget {
  const _Bar({required this.label, required this.value, required this.color});

  final String label;
  final num value;
  final Color color;

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    return Padding(
      padding: const EdgeInsets.only(bottom: 10),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Expanded(child: Text(label, style: body(13.5, bold: true, color: c.mist200))),
              Text('${value.round()}%', style: display(13, color: c.mist300)),
            ],
          ),
          const SizedBox(height: 4),
          RoundedProgress(value: value / 100, color: color, height: 10),
        ],
      ),
    );
  }
}

class _LearningStyleCard extends StatelessWidget {
  const _LearningStyleCard({required this.profile, required this.surveys});

  final StudentProfile profile;
  final Surveys surveys;

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    final dominant = surveys.styleLabels[profile.dominantStyle];
    final scores = profile.styleScores!;
    final colors = {'VISUAL': c.subject, 'AUDITORY': c.verb, 'READING_WRITING': c.object, 'KINESTHETIC': c.modifier};
    return ChunkyCard(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text('СУРАЛЦАХ АРГА БАРИЛ', style: display(12.5, color: c.brand).copyWith(letterSpacing: 0.8)),
          const SizedBox(height: 8),
          if (dominant != null) ...[
            Row(
              children: [
                Text(dominant.emoji, style: const TextStyle(fontSize: 30)),
                const SizedBox(width: 10),
                Expanded(child: Text(dominant.label, style: Theme.of(context).textTheme.titleLarge)),
              ],
            ),
            const SizedBox(height: 6),
            Text(dominant.desc, style: body(14.5, color: c.mist300)),
            const SizedBox(height: 14),
          ],
          for (final s in surveys.rankStyles(scores))
            _Bar(label: surveys.styleLabels[s]?.short ?? s, value: scores[s] ?? 0, color: colors[s] ?? c.brand),
          if (surveys.styleTips[profile.dominantStyle] case final tips?) ...[
            const SizedBox(height: 6),
            Text('Танд тохирох зөвлөмж', style: Theme.of(context).textTheme.titleSmall),
            const SizedBox(height: 8),
            for (final t in tips)
              Padding(
                padding: const EdgeInsets.only(bottom: 6),
                child: Row(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Padding(padding: const EdgeInsets.only(top: 2), child: Icon(Icons.check_rounded, size: 18, color: c.success)),
                    const SizedBox(width: 8),
                    Expanded(child: Text(t, style: body(14, color: c.mist200))),
                  ],
                ),
              ),
          ],
        ],
      ),
    );
  }
}

class _MbtiCard extends StatelessWidget {
  const _MbtiCard({required this.profile, required this.surveys});

  final StudentProfile profile;
  final Surveys surveys;

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    final type = profile.mbtiType!;
    final info = surveys.mbtiTypes[type];
    final scores = profile.mbtiScores ?? const {};
    return ChunkyCard(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text('ЗАН ЧАНАР', style: display(12.5, color: c.brand).copyWith(letterSpacing: 0.8)),
          const SizedBox(height: 8),
          Row(
            children: [
              Text(info?.emoji ?? '✨', style: const TextStyle(fontSize: 30)),
              const SizedBox(width: 10),
              Expanded(child: Text('$type${info == null ? '' : ' · ${info.name}'}', style: Theme.of(context).textTheme.titleLarge)),
            ],
          ),
          if (info != null) ...[const SizedBox(height: 6), Text(info.desc, style: body(14.5, color: c.mist300))],
          const SizedBox(height: 14),
          for (final d in surveys.mbtiDimensions)
            Builder(builder: (_) {
              final letter = type.contains(d.letters[0]) ? d.letters[0] : d.letters[1];
              return _Bar(
                label: '${d.labels[letter] ?? letter} ($letter)',
                value: scores[letter] ?? 0,
                color: c.subject,
              );
            }),
          const SizedBox(height: 6),
          for (final l in type.split(''))
            if (surveys.mbtiLetterTips[l] case final tip?)
              Padding(
                padding: const EdgeInsets.only(bottom: 6),
                child: Row(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Padding(padding: const EdgeInsets.only(top: 2), child: Icon(Icons.check_rounded, size: 18, color: c.success)),
                    const SizedBox(width: 8),
                    Expanded(child: Text(tip, style: body(14, color: c.mist200))),
                  ],
                ),
              ),
        ],
      ),
    );
  }
}

class _ThemePicker extends ConsumerWidget {
  const _ThemePicker();

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final c = context.colors;
    final mode = ref.watch(themeModeProvider);
    const options = [
      (ThemeMode.system, 'Систем', Icons.brightness_auto_rounded),
      (ThemeMode.light, 'Цайвар', Icons.light_mode_rounded),
      (ThemeMode.dark, 'Бараан', Icons.dark_mode_rounded),
    ];
    return Row(
      children: [
        for (final o in options) ...[
          Expanded(
            child: ChunkyCard(
              radius: 16,
              borderColor: mode == o.$1 ? c.brand : null,
              padding: const EdgeInsets.symmetric(vertical: 12),
              onTap: () => ref.read(themeModeProvider.notifier).set(o.$1),
              child: Column(
                children: [
                  Icon(o.$3, color: mode == o.$1 ? c.brand : c.mist400),
                  const SizedBox(height: 4),
                  Text(o.$2, style: body(13, bold: true, color: mode == o.$1 ? c.brand : c.mist300)),
                ],
              ),
            ),
          ),
          if (o != options.last) const SizedBox(width: 10),
        ],
      ],
    );
  }
}
