import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:material_ui/material_ui.dart';

import '../../core/theme/app_colors.dart';
import '../../core/theme/app_theme.dart';
import '../../core/widgets/chunky_button.dart';
import '../../core/widgets/common.dart';
import '../../core/widgets/select_tile.dart';
import '../auth/auth_controller.dart';
import '../auth/widgets/register_forms.dart';
import '../content/survey_content.dart';
import 'onboarding_controller.dart';
import 'survey_stepper.dart';

const _goals = [
  ('TRAVEL', 'Аялал', 'Гадаадад аялахад', Icons.flight_takeoff_rounded),
  ('WORK_CAREER', 'Ажил, карьер', 'Ажлын орчинд', Icons.work_rounded),
  ('EXAM_IELTS_TOEFL', 'IELTS / TOEFL', 'Шалгалтанд бэлдэх', Icons.school_rounded),
  ('DAILY_CONVERSATION', 'Өдөр тутмын яриа', 'Чөлөөтэй харилцах', Icons.coffee_rounded),
  ('MOVIES_SERIES', 'Кино, цуврал', 'Subtitle гаргахгүйгээр', Icons.live_tv_rounded),
  ('STUDY_ABROAD', 'Гадаадад суралцах', 'Их сургуульд элсэх', Icons.menu_book_rounded),
  ('BUSINESS', 'Бизнес', 'Мэргэжлийн анги', Icons.trending_up_rounded),
  ('OTHER', 'Бусад', 'Өөр зорилгоор', Icons.auto_awesome_rounded),
];

const _levels = [
  ('A1', 'A1 — Анхан шат', '🌱', 'Англи хэлийг ойлгодоггүй / зүгээр л эхэлж байна'),
  ('A2', 'A2 — Дунд анхан', '🌿', 'Зарим үг мэддэг, энгийн өгүүлбэр зохиож чаддаг'),
  ('B1', 'B1 — Дунд шат', '🌳', 'Өдөр тутмын ярианд хэсэгчлэн оролцож чаддаг'),
  ('B1_PLUS', 'B1+ — Дунд дэвшсэн', '🎯', 'Нилээд чөлөөтэй ярьдаг, дүрмийн алдаа гарна'),
  ('B2', 'B2 — Ахисан дунд', '🚀', 'Ихэнх нөхцөлд чөлөөтэй харилцаж чаддаг'),
];

const _minutes = [
  (10, 'Хөнгөн', '🌱'),
  (20, 'Тогтмол', '🙂'),
  (30, 'Тохиромжтой', '🎯'),
  (45, 'Идэвхтэй', '💪'),
  (60, 'Эрчимтэй', '🔥'),
  (90, 'Хурдан ахих', '🚀'),
];

class OnboardingScreen extends ConsumerStatefulWidget {
  const OnboardingScreen({super.key});

  @override
  ConsumerState<OnboardingScreen> createState() => _OnboardingScreenState();
}

class _OnboardingScreenState extends ConsumerState<OnboardingScreen> {
  // Эхлэхдээ нэвтрээгүй байсан бол бүртгэлийн алхмыг харуулна; бүртгүүлсний дараа ч жагсаалт өөрчлөгдөхгүй.
  late final bool _needsAuth = !ref.read(authControllerProvider).signedIn;
  bool _autoSubmitChecked = false;

  List<OnboardingStep> get _steps =>
      _needsAuth ? OnboardingStep.values : OnboardingStep.values.where((s) => s != OnboardingStep.register).toList();

  @override
  void initState() {
    super.initState();
    // Судалгаагаа бөглөөд нэвтэрсэн (эсвэл и-мэйлээ баталгаажуулсан) — хариултыг шууд хадгална
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (_autoSubmitChecked) return;
      _autoSubmitChecked = true;
      final s = ref.read(onboardingProvider);
      if (ref.read(authControllerProvider).signedIn && s.complete && !s.saved && s.step == OnboardingStep.register) {
        ref.read(onboardingProvider.notifier).submit();
      }
    });
  }

  void _back() {
    final s = ref.read(onboardingProvider);
    final i = _steps.indexOf(s.step);
    if (i <= 0 || s.step == OnboardingStep.result) {
      if (context.canPop()) context.pop();
      return;
    }
    ref.read(onboardingProvider.notifier).goTo(_steps[i - 1]);
  }

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    final s = ref.watch(onboardingProvider);
    final surveys = ref.watch(surveysProvider);
    final steps = _steps;
    final index = steps.indexOf(s.step).clamp(0, steps.length - 1);

    return PopScope(
      canPop: s.step == OnboardingStep.goals || s.step == OnboardingStep.result,
      onPopInvokedWithResult: (didPop, _) {
        if (!didPop) _back();
      },
      child: Scaffold(
        body: SafeArea(
          child: surveys.when(
            loading: () => const LoadingView(),
            error: (e, _) => ErrorView(message: 'Судалгааг ачаалж чадсангүй', onRetry: () => ref.invalidate(surveysProvider)),
            data: (content) {
              if (s.styleAnswers.length != content.styleQuestions.length ||
                  s.mbtiAnswers.length != content.mbtiQuestions.length) {
                // Provider-ийг build дотор өөрчилж болохгүй тул frame-ийн дараа
                WidgetsBinding.instance.addPostFrameCallback((_) => ref
                    .read(onboardingProvider.notifier)
                    .ensureSizes(content.styleQuestions.length, content.mbtiQuestions.length));
              }
              return Column(
                children: [
                  if (s.step != OnboardingStep.result)
                    Padding(
                      padding: const EdgeInsets.fromLTRB(8, 8, 20, 0),
                      child: Row(
                        children: [
                          IconButton(
                            tooltip: 'Буцах',
                            onPressed: s.saving ? null : _back,
                            icon: Icon(index == 0 ? Icons.close_rounded : Icons.arrow_back_rounded, color: c.mist400),
                          ),
                          Expanded(child: RoundedProgress(value: (index + 1) / steps.length, color: c.brand)),
                          const SizedBox(width: 12),
                          Text(stepLabels[s.step]!, style: display(13, color: c.brand)),
                        ],
                      ),
                    ),
                  Expanded(
                    child: AnimatedSwitcher(
                      duration: const Duration(milliseconds: 250),
                      // Анхдагч нь голлуулдаг — scroll-той алхам дээрээс эхлэх ёстой
                      layoutBuilder: (current, previous) =>
                          Stack(fit: StackFit.expand, children: [...previous, ?current]),
                      transitionBuilder: (child, a) => FadeTransition(
                        opacity: a,
                        child: SlideTransition(
                          position: Tween(begin: const Offset(0.06, 0), end: Offset.zero).animate(a),
                          child: child,
                        ),
                      ),
                      child: KeyedSubtree(
                        key: ValueKey('${s.step}-${s.saving}-${s.error != null}'),
                        child: _body(s, content),
                      ),
                    ),
                  ),
                ],
              );
            },
          ),
        ),
      ),
    );
  }

  Widget _body(OnboardingState s, Surveys content) {
    final ctrl = ref.read(onboardingProvider.notifier);
    if (s.saving) return const LoadingView(label: 'Үр дүнг тань бэлдэж, профайлд хадгалж байна…');
    if (s.error != null && s.step != OnboardingStep.result) {
      return _Padded(
        children: [
          const Spacer(),
          ErrorBanner(s.error!),
          const Spacer(),
          ChunkyButton(label: 'Дахин оролдох', icon: Icons.refresh_rounded, onPressed: s.complete ? ctrl.submit : null),
          const SizedBox(height: 8),
          ChunkyButton(label: 'Хариултаа өөрчлөх', variant: ChunkyVariant.ghost, onPressed: () => ctrl.goTo(OnboardingStep.mbti)),
        ],
      );
    }

    switch (s.step) {
      case OnboardingStep.goals:
        return _Padded(
          title: 'Яагаад сурах гэж байна вэ?',
          subtitle: 'Хэд хэдэн зорилго сонгож болно',
          scroll: [
            for (final g in _goals)
              Padding(
                padding: const EdgeInsets.only(bottom: 10),
                child: SelectTile(
                  leading: Icon(g.$4),
                  title: g.$2,
                  subtitle: g.$3,
                  tone: s.goals.contains(g.$1) ? TileTone.selected : TileTone.normal,
                  onTap: () => ctrl.toggleGoal(g.$1),
                ),
              ),
          ],
          children: [
            ChunkyButton(
              label: 'Үргэлжлүүлэх',
              onPressed: s.goals.isEmpty ? null : () => ctrl.goTo(OnboardingStep.level),
            ),
          ],
        );

      case OnboardingStep.level:
        return _Padded(
          title: 'Одоогийн түвшингөө тодорхойл',
          subtitle: 'Санаа зовох хэрэггүй — дараа нь шалгалтаар дахин тогтооно',
          scroll: [
            for (final l in _levels)
              Padding(
                padding: const EdgeInsets.only(bottom: 10),
                child: SelectTile(
                  leading: Text(l.$3, style: const TextStyle(fontSize: 26)),
                  title: l.$2,
                  subtitle: l.$4,
                  tone: s.level == l.$1 ? TileTone.selected : TileTone.normal,
                  onTap: () => ctrl.setLevel(l.$1),
                ),
              ),
          ],
          children: [
            ChunkyButton(label: 'Үргэлжлүүлэх', onPressed: s.level == null ? null : () => ctrl.goTo(OnboardingStep.time)),
          ],
        );

      case OnboardingStep.time:
        final m = s.dailyMinutes;
        return _Padded(
          title: 'Өдөрт хэдэн минут зориулах вэ?',
          subtitle: 'Тогтвортой байх нь хамгийн чухал — өдөрт 30 минут хангалттай',
          scroll: [
            for (final t in _minutes)
              Padding(
                padding: const EdgeInsets.only(bottom: 10),
                child: SelectTile(
                  leading: Text(t.$3, style: const TextStyle(fontSize: 24)),
                  title: '${t.$1} минут',
                  trailing: Text(t.$2, style: body(13.5, bold: true, color: context.colors.mist400)),
                  tone: m == t.$1 ? TileTone.selected : TileTone.normal,
                  onTap: () => ctrl.setMinutes(t.$1),
                ),
              ),
          ],
          children: [
            ChunkyButton(label: 'Үргэлжлүүлэх', onPressed: () => ctrl.goTo(OnboardingStep.survey)),
          ],
        );

      case OnboardingStep.survey:
        return SurveyStepper(
          key: const ValueKey('style'),
          intro: 'Суралцах арга барил',
          questions: content.styleQuestions,
          answers: s.styleAnswers,
          onAnswer: ctrl.answerStyle,
          onComplete: () => ctrl.goTo(OnboardingStep.mbti),
          onBackAtStart: () => ctrl.goTo(OnboardingStep.time),
        );

      case OnboardingStep.mbti:
        return SurveyStepper(
          key: const ValueKey('mbti'),
          intro: 'Зан чанарын тест',
          questions: content.mbtiQuestions,
          answers: s.mbtiAnswers,
          onAnswer: ctrl.answerMbti,
          onComplete: ctrl.finishSurveys,
          onBackAtStart: () => ctrl.goTo(OnboardingStep.survey),
          startAtEnd: s.mbtiComplete,
        );

      case OnboardingStep.register:
        return _RegisterStep(state: s);

      case OnboardingStep.result:
        return _Padded(
          children: [
            const Spacer(),
            const Text('🎉', textAlign: TextAlign.center, style: TextStyle(fontSize: 64)),
            const SizedBox(height: 16),
            Text(
              'Суралцах арга барил, зан чанар тань тодорхойлогдлоо',
              textAlign: TextAlign.center,
              style: Theme.of(context).textTheme.headlineSmall,
            ),
            const SizedBox(height: 10),
            Text(
              'Хариултууд тань профайлд хадгалагдлаа. Үр дүн болон танд тохирох зөвлөмжийг профайлаас хараарай.',
              textAlign: TextAlign.center,
              style: body(15, color: context.colors.mist300),
            ),
            const Spacer(),
            ChunkyButton(
              label: 'Суралцаж эхлэх',
              onPressed: () {
                ctrl.reset();
                context.go('/learn');
              },
            ),
            const SizedBox(height: 8),
            ChunkyButton(
              label: 'Үр дүнгээ харах',
              variant: ChunkyVariant.ghost,
              onPressed: () {
                ctrl.reset();
                context.go('/profile');
              },
            ),
          ],
        );
    }
  }
}

class _RegisterStep extends ConsumerWidget {
  const _RegisterStep({required this.state});

  final OnboardingState state;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final ctrl = ref.read(onboardingProvider.notifier);
    final signedIn = ref.watch(authControllerProvider).signedIn;
    if (signedIn) {
      return _Padded(
        children: [
          const Spacer(),
          Text('Бүртгэл тань үүслээ', textAlign: TextAlign.center, style: Theme.of(context).textTheme.headlineSmall),
          const SizedBox(height: 8),
          Text(
            'Хариултуудаа профайлдаа хадгалаад үр дүнгээ хараарай',
            textAlign: TextAlign.center,
            style: body(15, color: context.colors.mist300),
          ),
          const Spacer(),
          ChunkyButton(label: 'Хариултаа хадгалах', onPressed: state.complete ? ctrl.submit : null),
        ],
      );
    }
    final email = state.registeredEmail;
    return SingleChildScrollView(
      padding: const EdgeInsets.fromLTRB(24, 20, 24, 28),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Text(email == null ? 'Бүртгүүлэх' : 'И-мэйлээ баталгаажуулна уу', style: Theme.of(context).textTheme.headlineSmall),
          const SizedBox(height: 8),
          if (email == null)
            Text(
              'Та 2 минутын дотор бүртгэлээ үүсгээд өөрийн суралцах арга барилаа хараарай.',
              style: body(15, color: context.colors.mist300),
            ),
          const SizedBox(height: 20),
          if (email == null) ...[
            RegisterForm(onRegistered: ctrl.setRegisteredEmail),
            const SizedBox(height: 12),
            ChunkyButton(label: 'Бүртгэлтэй юу? Нэвтрэх', variant: ChunkyVariant.ghost, onPressed: () => context.push('/login')),
          ] else
            VerifyEmailForm(email: email, onVerified: ctrl.submit, onBack: () => ctrl.setRegisteredEmail(null)),
          ChunkyButton(label: 'Хариултаа өөрчлөх', variant: ChunkyVariant.ghost, onPressed: () => ctrl.goTo(OnboardingStep.mbti)),
        ],
      ),
    );
  }
}

/// Алхмын нийтлэг байрлал: гарчиг, scroll хийгдэх сонголтууд, доор нь товч.
class _Padded extends StatelessWidget {
  const _Padded({this.title, this.subtitle, this.scroll, required this.children});

  final String? title;
  final String? subtitle;
  final List<Widget>? scroll;
  final List<Widget> children;

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    final header = [
      if (title != null) Text(title!, style: Theme.of(context).textTheme.headlineSmall),
      if (subtitle != null) ...[const SizedBox(height: 6), Text(subtitle!, style: body(14.5, color: c.mist400))],
      if (title != null) const SizedBox(height: 20),
    ];
    if (scroll == null) {
      return Padding(
        padding: const EdgeInsets.fromLTRB(24, 20, 24, 20),
        child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [...header, ...children]),
      );
    }
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Expanded(
          child: ListView(padding: const EdgeInsets.fromLTRB(24, 20, 24, 8), children: [...header, ...scroll!]),
        ),
        Container(
          padding: const EdgeInsets.fromLTRB(24, 12, 24, 16),
          decoration: BoxDecoration(border: Border(top: BorderSide(color: c.ink700, width: 2))),
          child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: children),
        ),
      ],
    );
  }
}
