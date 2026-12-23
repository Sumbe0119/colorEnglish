import 'dart:convert';

import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../core/api/api_exception.dart';
import '../../core/providers.dart';
import '../auth/auth_controller.dart';

enum OnboardingStep { goals, level, time, survey, mbti, register, result }

const stepLabels = {
  OnboardingStep.goals: 'Зорилго',
  OnboardingStep.level: 'Түвшин',
  OnboardingStep.time: 'Хугацаа',
  OnboardingStep.survey: 'Арга барил',
  OnboardingStep.mbti: 'Зан чанар',
  OnboardingStep.register: 'Бүртгэл',
  OnboardingStep.result: 'Үр дүн',
};

class OnboardingState {
  const OnboardingState({
    this.step = OnboardingStep.goals,
    this.goals = const [],
    this.level,
    this.dailyMinutes = 30,
    this.styleAnswers = const [],
    this.mbtiAnswers = const [],
    this.registeredEmail,
    this.saving = false,
    this.error,
    this.saved = false,
  });

  final OnboardingStep step;
  final List<String> goals;
  final String? level;
  final int dailyMinutes;

  /// Асуулт бүрийн хариулт (null = хариулаагүй)
  final List<String?> styleAnswers;
  final List<String?> mbtiAnswers;
  final String? registeredEmail;
  final bool saving;
  final String? error;
  final bool saved;

  bool get surveyComplete => styleAnswers.isNotEmpty && styleAnswers.every((a) => a != null);
  bool get mbtiComplete => mbtiAnswers.isNotEmpty && mbtiAnswers.every((a) => a != null);
  bool get complete => goals.isNotEmpty && level != null && surveyComplete && mbtiComplete;
  bool get isEmpty => goals.isEmpty && level == null && styleAnswers.every((a) => a == null) && mbtiAnswers.every((a) => a == null);

  OnboardingState copyWith({
    OnboardingStep? step,
    List<String>? goals,
    String? level,
    int? dailyMinutes,
    List<String?>? styleAnswers,
    List<String?>? mbtiAnswers,
    String? registeredEmail,
    bool clearEmail = false,
    bool? saving,
    String? error,
    bool clearError = false,
    bool? saved,
  }) {
    return OnboardingState(
      step: step ?? this.step,
      goals: goals ?? this.goals,
      level: level ?? this.level,
      dailyMinutes: dailyMinutes ?? this.dailyMinutes,
      styleAnswers: styleAnswers ?? this.styleAnswers,
      mbtiAnswers: mbtiAnswers ?? this.mbtiAnswers,
      registeredEmail: clearEmail ? null : (registeredEmail ?? this.registeredEmail),
      saving: saving ?? this.saving,
      error: clearError ? null : (error ?? this.error),
      saved: saved ?? this.saved,
    );
  }

  Map<String, dynamic> toJson() => {
        'step': step.name,
        'goals': goals,
        'level': level,
        'dailyMinutes': dailyMinutes,
        'styleAnswers': styleAnswers,
        'mbtiAnswers': mbtiAnswers,
        'registeredEmail': registeredEmail,
      };

  static OnboardingState? fromJson(Map<String, dynamic> j) {
    try {
      return OnboardingState(
        step: OnboardingStep.values.byName(j['step'] as String),
        goals: List<String>.from(j['goals'] as List),
        level: j['level'] as String?,
        dailyMinutes: (j['dailyMinutes'] as num).toInt(),
        styleAnswers: List<String?>.from(j['styleAnswers'] as List),
        mbtiAnswers: List<String?>.from(j['mbtiAnswers'] as List),
        registeredEmail: j['registeredEmail'] as String?,
      );
    } catch (_) {
      return null;
    }
  }
}

final onboardingProvider = NotifierProvider<OnboardingController, OnboardingState>(OnboardingController.new);

/// Onboarding-ийн хариултууд (вэб: app/onboarding/page.tsx + lib/onboarding-draft.ts).
/// Апп хаагдсан ч, бүртгүүлэх/нэвтрэх рүү гарсан ч хариулт алдагдахгүй — SharedPreferences-д хадгална.
class OnboardingController extends Notifier<OnboardingState> {
  static const _key = 'ce_onboarding_draft';

  @override
  OnboardingState build() {
    final raw = ref.read(prefsProvider).getString(_key);
    if (raw != null) {
      final restored = OnboardingState.fromJson(jsonDecode(raw) as Map<String, dynamic>);
      if (restored != null) return restored;
    }
    return const OnboardingState();
  }

  void _set(OnboardingState next) {
    state = next;
    if (!next.saved && !next.isEmpty) {
      ref.read(prefsProvider).setString(_key, jsonEncode(next.toJson()));
    }
  }

  /// Асуултын тоогоор хариултын жагсаалтыг бэлдэнэ (контент ачаалсны дараа)
  void ensureSizes(int styleCount, int mbtiCount) {
    if (state.styleAnswers.length == styleCount && state.mbtiAnswers.length == mbtiCount) return;
    List<String?> fit(List<String?> a, int n) => List<String?>.generate(n, (i) => i < a.length ? a[i] : null);
    state = state.copyWith(styleAnswers: fit(state.styleAnswers, styleCount), mbtiAnswers: fit(state.mbtiAnswers, mbtiCount));
  }

  void goTo(OnboardingStep step) => _set(state.copyWith(step: step, clearError: true));

  void toggleGoal(String id) {
    final goals = [...state.goals];
    goals.contains(id) ? goals.remove(id) : goals.add(id);
    _set(state.copyWith(goals: goals));
  }

  void setLevel(String code) => _set(state.copyWith(level: code));

  void setMinutes(int m) => _set(state.copyWith(dailyMinutes: m));

  void answerStyle(int index, String value) {
    final a = [...state.styleAnswers]..[index] = value;
    _set(state.copyWith(styleAnswers: a));
  }

  void answerMbti(int index, String value) {
    final a = [...state.mbtiAnswers]..[index] = value;
    _set(state.copyWith(mbtiAnswers: a));
  }

  void setRegisteredEmail(String? email) =>
      _set(email == null ? state.copyWith(clearEmail: true) : state.copyWith(registeredEmail: email));

  /// MBTI дууссан: нэвтэрсэн бол шууд хадгална, үгүй бол бүртгүүлэх алхам руу
  Future<void> finishSurveys() async {
    if (ref.read(authControllerProvider).signedIn) {
      await submit();
    } else {
      goTo(OnboardingStep.register);
    }
  }

  /// Хариултыг нэвтэрсэн хэрэглэгчийн профайлд хадгална → "Үр дүн" алхам
  Future<void> submit() async {
    final s = state;
    if (!s.complete || s.saving) return;
    state = s.copyWith(saving: true, clearError: true);
    try {
      await ref.read(apiClientProvider).dio.post<void>('/profile/onboarding', data: {
        'interests': s.goals,
        'selfAssessedLevel': s.level,
        'dailyGoalMinutes': s.dailyMinutes,
        'learningStyleAnswers': s.styleAnswers,
        'mbtiAnswers': s.mbtiAnswers,
      });
      await ref.read(prefsProvider).remove(_key);
      state = state.copyWith(saving: false, saved: true, step: OnboardingStep.result);
      await ref.read(authControllerProvider.notifier).reloadUser();
    } catch (e) {
      state = state.copyWith(
        saving: false,
        error: ApiException.from(e, fallback: 'Үр дүнг хадгалахад алдаа гарлаа. Дахин оролдоно уу.').message,
      );
    }
  }

  /// "Суралцаж эхлэх" дарсны дараа дараагийн onboarding-д цэвэр төлөвөөс эхэлнэ
  void reset() {
    ref.read(prefsProvider).remove(_key);
    state = const OnboardingState();
  }
}
