import '../auth/auth_controller.dart';

import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../core/api/api_exception.dart';
import '../../core/providers.dart';
import '../content/grammar_content.dart';

/// GET /progress/overview (вэб: lib/learning-overview.ts) — нүүрэнд хэрэгтэй хэсэг нь.
class LearningOverview {
  const LearningOverview({
    required this.recommendedLevel,
    required this.dailyGoalMinutes,
    required this.onboardingCompleted,
    required this.learningStyleCompleted,
    required this.dominantLearningStyle,
    required this.mbtiType,
    required this.isVip,
    required this.staff,
    required this.streakDays,
    required this.activeToday,
    required this.activeDaysLast7,
    required this.grammar,
    required this.placementLevel,
    this.assessment,
    this.promotion,
  });

  final String recommendedLevel;
  final int dailyGoalMinutes;
  final bool onboardingCompleted;
  final bool learningStyleCompleted;
  final String? dominantLearningStyle;
  final String? mbtiType;
  final bool isVip;
  final bool staff;
  final int streakDays;
  final bool activeToday;
  final int activeDaysLast7;

  /// level → (total, viewed, passed)
  final Map<String, ({int total, int viewed, int passed})> grammar;
  final String? placementLevel;
  final Map? assessment, promotion;

  factory LearningOverview.fromJson(Map<String, dynamic> j) {
    final profile = j['profile'] as Map?;
    final access = (j['access'] as Map?) ?? const {};
    final activity = (j['activity'] as Map?) ?? const {};
    int n(Object? v) => (v as num?)?.toInt() ?? 0;
    return LearningOverview(
      assessment: j['assessment'] as Map?,
      promotion: j['promotion'] as Map?,
      recommendedLevel: (j['recommendedLevel'] as String?) ?? 'A1',
      dailyGoalMinutes: n(profile?['dailyGoalMinutes']) == 0
          ? 15
          : n(profile?['dailyGoalMinutes']),
      onboardingCompleted: profile?['onboardingCompleted'] == true,
      learningStyleCompleted: profile?['learningStyleCompleted'] == true,
      dominantLearningStyle: profile?['dominantLearningStyle'] as String?,
      mbtiType: profile?['mbtiType'] as String?,
      isVip: access['isVip'] == true,
      staff: access['staff'] == true,
      streakDays: n(activity['streakDays']),
      activeToday: activity['activeToday'] == true,
      activeDaysLast7: n(activity['activeDaysLast7']),
      grammar: {
        for (final g in (j['grammar'] as List?) ?? const [])
          g['level'] as String: (
            total: n(g['total']),
            viewed: n(g['viewed']),
            passed: n(g['passed']),
          ),
      },
      placementLevel: (j['placementTest'] as Map?)?['level'] as String?,
    );
  }
}

/// Нэг дүрмийн явц (вэб: lib/grammar/progress.ts → RuleProgress)
class RuleProgress {
  const RuleProgress({
    required this.viewed,
    required this.best,
    required this.total,
    required this.attempts,
    required this.passed,
    required this.unlocked,
    required this.requiresVip,
    required this.canOpen,
  });

  final bool viewed;
  final int best;
  final int total;
  final int attempts;
  final bool passed;
  final bool unlocked;
  final bool requiresVip;
  final bool canOpen;

  bool get mastered => total > 0 && best == total;

  static const empty = RuleProgress(
    viewed: false,
    best: 0,
    total: 0,
    attempts: 0,
    passed: false,
    unlocked: false,
    requiresVip: false,
    canOpen: false,
  );
}

class GrammarLevelProgress {
  const GrammarLevelProgress({
    required this.isPro,
    required this.staffAccess,
    required this.freeRuleCount,
    required this.passPercent,
    required this.rules,
  });

  final bool isPro;
  final bool staffAccess;
  final int freeRuleCount;
  final int passPercent;
  final Map<int, RuleProgress> rules;

  factory GrammarLevelProgress.fromJson(Map<String, dynamic> j) =>
      GrammarLevelProgress(
        isPro: j['isPro'] == true,
        staffAccess: j['staffAccess'] == true,
        freeRuleCount: (j['freeRuleCount'] as num?)?.toInt() ?? 0,
        passPercent: (j['passPercent'] as num?)?.toInt() ?? 0,
        rules: {
          for (final r in (j['rules'] as List?) ?? const [])
            (r['ruleId'] as num).toInt(): RuleProgress(
              viewed: r['viewed'] == true,
              best: (r['bestCorrect'] as num?)?.toInt() ?? 0,
              total: (r['bestTotal'] as num?)?.toInt() ?? 0,
              attempts: (r['attempts'] as num?)?.toInt() ?? 0,
              passed: r['passed'] == true,
              unlocked: r['unlocked'] == true,
              requiresVip: r['requiresVip'] == true,
              canOpen: r['canOpen'] == true,
            ),
        },
      );
}

class QuizOutcome {
  const QuizOutcome(this.progress, this.newlyPassed, this.newlyUnlocked);

  final GrammarLevelProgress progress;
  final List<int> newlyPassed;
  final List<int> newlyUnlocked;
}

final overviewProvider = FutureProvider<LearningOverview>((ref) async {
  ref.watch(authControllerProvider.select((s) => s.user?.id));
  try {
    final res = await ref
        .watch(apiClientProvider)
        .dio
        .get<Map<String, dynamic>>('/progress/overview');
    return LearningOverview.fromJson(res.data!);
  } catch (e) {
    throw ApiException.from(
      e,
      fallback: 'Самбарын мэдээлэл татахад алдаа гарлаа',
    );
  }
});

final grammarProgressProvider =
    FutureProvider.family<GrammarLevelProgress, String>((ref, level) async {
      try {
        final res = await ref
            .watch(apiClientProvider)
            .dio
            .get<Map<String, dynamic>>('/grammar/$level/progress');
        return GrammarLevelProgress.fromJson(res.data!);
      } catch (e) {
        throw ApiException.from(e, fallback: 'Хичээлийн явцыг татаж чадсангүй');
      }
    });

/// Замын дээр сонгосон түвшин (null = санал болгох түвшин)
final selectedLevelProvider = NotifierProvider<SelectedLevel, String?>(
  SelectedLevel.new,
);

class SelectedLevel extends Notifier<String?> {
  @override
  String? build() => null;

  void select(String level) => state = level;
}

/// Харуулах түвшин: сонгосон эсвэл overview-ийн санал болгосон
final activeLevelProvider = Provider<String>((ref) {
  final selected = ref.watch(selectedLevelProvider);
  if (selected != null) return selected;
  final overview = ref.watch(overviewProvider).value;
  return grammarLevelFor(overview?.recommendedLevel);
});

class GrammarApi {
  GrammarApi(this._ref);

  final Ref _ref;

  Future<void> markViewed(String level, int ruleId) async {
    try {
      await _ref
          .read(apiClientProvider)
          .dio
          .post<void>('/grammar/$level/rules/$ruleId/view');
    } catch (_) {
      // Үзсэн гэж тэмдэглэх нь заавал биш — хичээлийг үргэлжлүүлнэ
    }
  }

  Future<QuizOutcome> submitQuiz(
    String level,
    int ruleId,
    int correct,
    int total,
  ) async {
    try {
      final res = await _ref
          .read(apiClientProvider)
          .dio
          .post<Map<String, dynamic>>(
            '/grammar/$level/quiz',
            data: {
              'results': [
                {'ruleId': ruleId, 'correct': correct, 'total': total},
              ],
            },
          );
      final data = res.data!;
      return QuizOutcome(
        GrammarLevelProgress.fromJson(
          Map<String, dynamic>.from(data['progress'] as Map),
        ),
        [
          for (final x in (data['newlyPassed'] as List?) ?? const [])
            (x as num).toInt(),
        ],
        [
          for (final x in (data['newlyUnlocked'] as List?) ?? const [])
            (x as num).toInt(),
        ],
      );
    } catch (e) {
      throw ApiException.from(e, fallback: 'Дүнг хадгалж чадсангүй');
    }
  }
}

final grammarApiProvider = Provider<GrammarApi>(GrammarApi.new);
