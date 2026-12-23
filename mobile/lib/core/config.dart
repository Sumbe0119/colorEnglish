import 'package:flutter/foundation.dart';

/// Орчны тохиргоо. API хаягийг build хийхдээ өөрчилж болно:
///   flutter run --dart-define=API_BASE_URL=http://192.168.1.10:8080/api
class AppConfig {
  AppConfig._();

  static const _apiFromEnv = String.fromEnvironment('API_BASE_URL');

  static String get apiBaseUrl {
    if (_apiFromEnv.isNotEmpty) return _apiFromEnv;
    if (kReleaseMode) return 'https://colorenglish.mn/api';
    // Android emulator дотроос хост компьютерийн localhost нь 10.0.2.2
    if (defaultTargetPlatform == TargetPlatform.android) return 'http://10.0.2.2:8080/api';
    return 'http://localhost:8080/api';
  }
}
