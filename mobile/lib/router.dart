import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:material_ui/material_ui.dart';

import 'features/auth/auth_controller.dart';
import 'features/auth/forgot_password_screen.dart';
import 'features/auth/login_screen.dart';
import 'features/auth/verify_email_screen.dart';
import 'features/auth/welcome_screen.dart';
import 'features/games/draw_guess/draw_guess_screen.dart';
import 'features/games/sentence_builder/sentence_builder_screen.dart';
import 'features/games/tug_of_war/tug_of_war_screen.dart';
import 'features/games/type_rush/type_rush_screen.dart';
import 'features/learn/learn_screen.dart';
import 'features/lesson/lesson_screen.dart';
import 'features/onboarding/onboarding_screen.dart';
import 'features/practice/practice_screen.dart';
import 'features/profile/devices_screen.dart';
import 'features/profile/profile_screen.dart';
import 'shell.dart';
import 'splash_screen.dart';

/// Нэвтрээгүй хэрэглэгч үзэж болох замууд
const _publicPaths = {'/welcome', '/login', '/verify-email', '/forgot-password', '/onboarding'};

final routerProvider = Provider<GoRouter>((ref) {
  final refresh = ValueNotifier<int>(0);
  ref.listen(authControllerProvider, (_, _) => refresh.value++);
  ref.onDispose(refresh.dispose);

  return GoRouter(
    initialLocation: '/splash',
    refreshListenable: refresh,
    redirect: (context, state) {
      final auth = ref.read(authControllerProvider);
      final loc = state.matchedLocation;
      if (auth.status == AuthStatus.unknown) return loc == '/splash' ? null : '/splash';
      if (!auth.signedIn) return _publicPaths.contains(loc) ? null : '/welcome';
      // Onboarding дуусаагүй бол заавал тэнд (вэб: useFinishLogin)
      if (!auth.user!.onboardingCompleted) return loc == '/onboarding' ? null : '/onboarding';
      if (loc == '/onboarding') return null; // "Үр дүн" алхмыг харуулна
      if (loc == '/splash' || _publicPaths.contains(loc)) return '/learn';
      return null;
    },
    routes: [
      GoRoute(path: '/splash', builder: (_, _) => const SplashScreen()),
      GoRoute(path: '/welcome', builder: (_, _) => const WelcomeScreen()),
      GoRoute(path: '/login', builder: (_, _) => const LoginScreen()),
      GoRoute(
        path: '/verify-email',
        builder: (_, s) => VerifyEmailScreen(email: s.uri.queryParameters['email'] ?? ''),
      ),
      GoRoute(
        path: '/forgot-password',
        builder: (_, s) => ForgotPasswordScreen(initialEmail: s.uri.queryParameters['email']),
      ),
      GoRoute(path: '/onboarding', builder: (_, _) => const OnboardingScreen()),
      GoRoute(
        path: '/lesson/:level/:ruleId',
        builder: (_, s) => LessonScreen(
          level: s.pathParameters['level']!,
          ruleId: int.tryParse(s.pathParameters['ruleId']!) ?? 0,
        ),
      ),
      GoRoute(path: '/devices', builder: (_, _) => const DevicesScreen()),
      // Тоглоомууд — бүтэн дэлгэцээр (доод навигацигүй)
      GoRoute(path: '/games/sentence-builder', builder: (_, _) => const SentenceBuilderScreen()),
      GoRoute(path: '/games/type-rush', builder: (_, _) => const TypeRushScreen()),
      GoRoute(path: '/games/tug-of-war', builder: (_, _) => const TugOfWarScreen()),
      GoRoute(path: '/games/draw-guess', builder: (_, _) => const DrawGuessScreen()),
      StatefulShellRoute.indexedStack(
        builder: (_, _, shell) => AppShell(shell: shell),
        branches: [
          StatefulShellBranch(routes: [GoRoute(path: '/learn', builder: (_, _) => const LearnScreen())]),
          StatefulShellBranch(routes: [GoRoute(path: '/practice', builder: (_, _) => const PracticeScreen())]),
          StatefulShellBranch(routes: [GoRoute(path: '/profile', builder: (_, _) => const ProfileScreen())]),
        ],
      ),
    ],
  );
});
