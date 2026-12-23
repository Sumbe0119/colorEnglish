import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../core/providers.dart';
import 'auth_models.dart';
import 'auth_repository.dart';

enum AuthStatus { unknown, signedOut, signedIn }

class AuthState {
  const AuthState(this.status, [this.user]);

  final AuthStatus status;
  final AppUser? user;

  bool get signedIn => status == AuthStatus.signedIn && user != null;
}

final authControllerProvider = NotifierProvider<AuthController, AuthState>(AuthController.new);

/// Нэвтрэлтийн төлөв (вэб: store/auth-store.ts + restoreSession).
class AuthController extends Notifier<AuthState> {
  AuthRepository get _repo => ref.read(authRepositoryProvider);

  @override
  AuthState build() {
    final api = ref.read(apiClientProvider);
    api.onSessionExpired = () {
      if (state.signedIn) state = const AuthState(AuthStatus.signedOut);
    };
    Future.microtask(_restore);
    return const AuthState(AuthStatus.unknown);
  }

  /// Апп эхлэхэд: хадгалсан access token → /auth/me, болохгүй бол refresh cookie-оор сэргээнэ.
  Future<void> _restore() async {
    final api = ref.read(apiClientProvider);
    final stored = await api.tokens.load();
    if (stored != null) {
      try {
        // 401 бол interceptor өөрөө refresh хийгээд дахин оролдоно
        state = AuthState(AuthStatus.signedIn, await _repo.me());
        return;
      } catch (_) {}
    }
    final refreshed = await api.refresh();
    if (refreshed != null) {
      try {
        state = AuthState(AuthStatus.signedIn, await _repo.me());
        return;
      } catch (_) {}
    }
    state = const AuthState(AuthStatus.signedOut);
  }

  /// login / verify-email / login-replace-ийн {user, accessToken} хариуг хүлээн авна.
  Future<AppUser> completeLogin(Map<String, dynamic> auth) async {
    await ref.read(apiClientProvider).tokens.save(auth['accessToken'] as String);
    final user = await _repo.me();
    state = AuthState(AuthStatus.signedIn, user);
    return user;
  }

  /// Профайл өөрчлөгдсөн (onboarding дууссан гэх мэт) үед дахин татна.
  Future<void> reloadUser() async {
    if (!state.signedIn) return;
    state = AuthState(AuthStatus.signedIn, await _repo.me());
  }

  Future<void> logout() async {
    await _repo.logout();
    state = const AuthState(AuthStatus.signedOut);
  }

  /// Энэ төхөөрөмжийн session-ийг өөр газраас хаасан үед
  Future<void> forgetLocalSession() async {
    await ref.read(apiClientProvider).clearSession();
    state = const AuthState(AuthStatus.signedOut);
  }
}
