import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:material_ui/material_ui.dart';
import 'package:shared_preferences/shared_preferences.dart';

import 'core/api/api_client.dart';
import 'core/api/token_store.dart';
import 'core/providers.dart';
import 'core/theme/app_theme.dart';
import 'core/theme/theme_mode.dart';
import 'router.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  final api = await ApiClient.create(TokenStore());
  final prefs = await SharedPreferences.getInstance();
  runApp(
    ProviderScope(
      overrides: [
        apiClientProvider.overrideWithValue(api),
        prefsProvider.overrideWithValue(prefs),
      ],
      // API алдааг автоматаар дахин оролдохгүй — хэрэглэгч "Дахин оролдох" дарна
      retry: (_, _) => null,
      child: const ColorEnglishApp(),
    ),
  );
}

final _messengerKey = GlobalKey<ScaffoldMessengerState>();

class ColorEnglishApp extends ConsumerStatefulWidget {
  const ColorEnglishApp({super.key});

  @override
  ConsumerState<ColorEnglishApp> createState() => _ColorEnglishAppState();
}

class _ColorEnglishAppState extends ConsumerState<ColorEnglishApp> {
  @override
  void initState() {
    super.initState();
    // Backend-ийн анхааруулга (жишээ нь бүртгэл өөр төхөөрөмж дээр идэвхтэй)
    ref.read(apiClientProvider).onNotice = (message) {
      _messengerKey.currentState?.showSnackBar(SnackBar(content: Text(message)));
    };
  }

  @override
  Widget build(BuildContext context) {
    return MaterialApp.router(
      title: 'ColorEnglish',
      debugShowCheckedModeBanner: false,
      scaffoldMessengerKey: _messengerKey,
      theme: buildTheme(Brightness.light),
      darkTheme: buildTheme(Brightness.dark),
      themeMode: ref.watch(themeModeProvider),
      routerConfig: ref.watch(routerProvider),
    );
  }
}
