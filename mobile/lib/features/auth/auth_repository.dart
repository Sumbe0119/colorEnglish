import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../core/api/api_client.dart';
import '../../core/api/api_exception.dart';
import '../../core/providers.dart';
import 'auth_models.dart';

final authRepositoryProvider = Provider<AuthRepository>((ref) => AuthRepository(ref.watch(apiClientProvider)));

/// Вэбийн lib/services.ts-ийн auth хэсэг. Бүх алдааг ApiException болгон шиднэ.
class AuthRepository {
  AuthRepository(this._api);

  final ApiClient _api;
  Dio get _dio => _api.dio;

  Future<T> _call<T>(Future<T> Function() fn, {String? fallback}) async {
    try {
      return await fn();
    } catch (e) {
      throw ApiException.from(e, fallback: fallback ?? 'Алдаа гарлаа. Дахин оролдоно уу.');
    }
  }

  Future<Map<String, dynamic>> _post(String path, [Map<String, dynamic>? data]) async {
    final res = await _dio.post<dynamic>(path, data: data);
    return res.data is Map ? Map<String, dynamic>.from(res.data as Map) : <String, dynamic>{};
  }

  /// {user, accessToken}
  Future<Map<String, dynamic>> login(String email, String password) => _call(
        () async => _post('/auth/login', {'email': email, 'password': password, 'deviceId': await _api.tokens.deviceId()}),
        fallback: 'Нэвтэрч чадсангүй. Интернэт холболтоо шалгаад дахин оролдоно уу.',
      );

  Future<Map<String, dynamic>> loginReplace(String ticket, List<String> revokeSessionIds) => _call(
        () => _post('/auth/login/replace', {'ticket': ticket, 'revokeSessionIds': revokeSessionIds}),
        fallback: 'Нэвтэрч чадсангүй. Дахин оролдоно уу.',
      );

  /// Бүртгүүлэхэд token өгөхгүй — и-мэйлээр 6 оронтой код ирнэ.
  Future<void> register(String firstName, String email, String password) => _call(
        () => _post('/auth/register', {'firstName': firstName, 'email': email, 'password': password}),
        fallback: 'Бүртгүүлж чадсангүй. Дахин оролдоно уу.',
      );

  Future<Map<String, dynamic>> verifyEmail(String email, String code) => _call(
        () async => _post('/auth/verify-email', {'email': email, 'code': code, 'deviceId': await _api.tokens.deviceId()}),
        fallback: 'Код буруу эсвэл хугацаа нь дууссан байна.',
      );

  Future<void> resendVerification(String email) =>
      _call(() => _post('/auth/resend-verification', {'email': email}), fallback: 'Код дахин илгээж чадсангүй.');

  Future<void> requestPasswordReset(String email) =>
      _call(() => _post('/auth/forgot-password', {'email': email}), fallback: 'Код илгээж чадсангүй.');

  Future<void> resetPassword(String email, String code, String newPassword) => _call(
        () => _post('/auth/reset-password', {'email': email, 'code': code, 'newPassword': newPassword}),
        fallback: 'Нууц үг сэргээж чадсангүй.',
      );

  Future<AppUser> me() => _call(() async {
        final res = await _dio.get<Map<String, dynamic>>('/auth/me');
        return AppUser.fromJson(Map<String, dynamic>.from(res.data!['user'] as Map));
      });

  Future<void> logout() async {
    try {
      await _dio.post<void>('/auth/logout');
    } catch (_) {
      // Сервер хүрэхгүй байсан ч төхөөрөмж дээрх session-ийг цэвэрлэнэ
    }
    await _api.clearSession();
  }

  Future<List<DeviceSession>> sessions() => _call(() async {
        final res = await _dio.get<Map<String, dynamic>>('/auth/sessions');
        return ((res.data!['sessions'] as List?) ?? const [])
            .map((e) => DeviceSession.fromJson(Map<String, dynamic>.from(e as Map)))
            .toList();
      });

  /// Буцаах утга: хаасан нь энэ төхөөрөмж мөн эсэх
  Future<bool> revokeSession(String id) => _call(() async {
        final res = await _dio.delete<Map<String, dynamic>>('/auth/sessions/$id');
        return res.data?['isCurrent'] == true;
      });

  Future<int> revokeOtherSessions() => _call(() async {
        final data = await _post('/auth/sessions/revoke-others');
        return (data['revoked'] as num?)?.toInt() ?? 0;
      });
}
