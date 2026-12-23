import 'dart:async';
import 'dart:io';

import 'package:cookie_jar/cookie_jar.dart';
import 'package:dio/dio.dart';
import 'package:dio_cookie_manager/dio_cookie_manager.dart';
import 'package:path_provider/path_provider.dart';

import '../config.dart';
import 'token_store.dart';

/// Вэбийн lib/api.ts-тэй ижил: Bearer access token + httpOnly refresh cookie.
/// 401 ирвэл /auth/refresh-ийг нэг л удаа дуудаж (зэрэг ирсэн хүсэлтүүд хүлээнэ), дараа нь дахин илгээнэ.
class ApiClient {
  ApiClient._(this.dio, this.tokens, this._jar);

  final Dio dio;
  final TokenStore tokens;
  final CookieJar _jar;

  /// Refresh амжилтгүй — session дууссан (auth controller гаргана).
  void Function()? onSessionExpired;

  /// Backend-ийн анхааруулга (жишээ нь өөр төхөөрөмж дээр идэвхтэй) — snackbar-аар харуулна.
  void Function(String message)? onNotice;

  Future<Map<String, dynamic>?>? _refreshing;
  DateTime _lastNoticeAt = DateTime.fromMillisecondsSinceEpoch(0);

  static const _authPaths = [
    '/auth/refresh',
    '/auth/login',
    '/auth/google',
    '/auth/register',
    '/auth/verify-email',
    '/auth/resend-verification',
    '/auth/forgot-password',
    '/auth/reset-password',
  ];

  static Future<ApiClient> create(TokenStore tokens) async {
    final dir = await getApplicationSupportDirectory();
    final jar = PersistCookieJar(storage: FileStorage('${dir.path}/.cookies/'));
    final dio = Dio(
      BaseOptions(
        baseUrl: AppConfig.apiBaseUrl,
        connectTimeout: const Duration(seconds: 15),
        receiveTimeout: const Duration(seconds: 30),
        // Backend нь төхөөрөмжийн нэр/төрлийг User-Agent-аас таньдаг (sessions.service.ts)
        headers: {'User-Agent': _userAgent()},
      ),
    );
    final client = ApiClient._(dio, tokens, jar);
    dio.interceptors
      ..add(CookieManager(jar))
      ..add(InterceptorsWrapper(onRequest: client._onRequest, onError: client._onError));
    return client;
  }

  static String _userAgent() {
    final os = Platform.isIOS ? 'iPhone; CPU iPhone OS' : 'Linux; Android';
    return 'ColorEnglish/1.0 ($os ${Platform.operatingSystemVersion}; Mobile)';
  }

  void _onRequest(RequestOptions options, RequestInterceptorHandler handler) {
    final token = tokens.token;
    if (token != null && options.extra['skipAuth'] != true) {
      options.headers['Authorization'] = 'Bearer $token';
    }
    handler.next(options);
  }

  Future<void> _onError(DioException err, ErrorInterceptorHandler handler) async {
    final res = err.response;
    final path = err.requestOptions.path;
    final body = res?.data is Map ? res!.data as Map : const {};

    if (res?.statusCode == 409 && body['code'] == 'SESSION_ACTIVE_LIMIT') {
      if (DateTime.now().difference(_lastNoticeAt) > const Duration(seconds: 10)) {
        _lastNoticeAt = DateTime.now();
        final message = body['message'];
        if (message is String) onNotice?.call(message);
      }
      return handler.next(err);
    }

    final isAuthCall = _authPaths.any(path.contains);
    if (res?.statusCode != 401 || isAuthCall || err.requestOptions.extra['retried'] == true) {
      return handler.next(err);
    }

    final refreshed = await refresh();
    if (refreshed == null) {
      onSessionExpired?.call();
      return handler.next(err);
    }
    try {
      final opts = err.requestOptions
        ..extra['retried'] = true
        ..headers['Authorization'] = 'Bearer ${tokens.token}';
      handler.resolve(await dio.fetch(opts));
    } on DioException catch (e) {
      handler.next(e);
    }
  }

  /// Refresh cookie-оор шинэ access token авна. Амжилттай бол {user, accessToken}.
  Future<Map<String, dynamic>?> refresh() {
    return _refreshing ??= _doRefresh().whenComplete(() => _refreshing = null);
  }

  Future<Map<String, dynamic>?> _doRefresh() async {
    try {
      final res = await dio.post<Map<String, dynamic>>('/auth/refresh', options: Options(extra: {'skipAuth': true}));
      final data = res.data!;
      await tokens.save(data['accessToken'] as String);
      return data;
    } catch (_) {
      await tokens.save(null);
      return null;
    }
  }

  Future<void> clearSession() async {
    await tokens.save(null);
    await _jar.deleteAll();
  }
}
