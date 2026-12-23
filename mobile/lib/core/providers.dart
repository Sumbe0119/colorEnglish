import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:shared_preferences/shared_preferences.dart';

import 'api/api_client.dart';

/// main.dart-д async үүсгээд override хийнэ.
final apiClientProvider = Provider<ApiClient>((ref) => throw UnimplementedError('apiClientProvider'));
final prefsProvider = Provider<SharedPreferences>((ref) => throw UnimplementedError('prefsProvider'));
