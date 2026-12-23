import 'dart:convert';
import 'package:flutter/services.dart';
import 'package:colorenglish_mobile/core/theme/app_theme.dart';

import 'package:colorenglish_mobile/core/providers.dart';
import 'package:colorenglish_mobile/features/auth/auth_controller.dart';
import 'package:colorenglish_mobile/features/practice/esh_screen.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:shared_preferences/shared_preferences.dart';

class Guest extends AuthController {
  @override
  AuthState build() => const AuthState(AuthStatus.signedOut);
}

void main() {
  for (final brightness in Brightness.values) {
    testWidgets(
      '320px $brightness timed attempt persists and can be reviewed',
      (tester) async {
        tester.view.physicalSize = const Size(320, 800);
        tester.view.devicePixelRatio = 1;
        addTearDown(tester.view.resetPhysicalSize);
        addTearDown(tester.view.resetDevicePixelRatio);
        rootBundle.evict('assets/content/esh-2026-a.json');
        SharedPreferences.setMockInitialValues({});
        final prefs = await SharedPreferences.getInstance();
        await tester.pumpWidget(
          ProviderScope(
            overrides: [
              prefsProvider.overrideWithValue(prefs),
              authControllerProvider.overrideWith(Guest.new),
            ],
            child: MaterialApp(
              theme: buildTheme(brightness),
              home: const EshScreen(),
            ),
          ),
        );
        for (
          var i = 0;
          i < 60 && find.text('80 минутын сорил').evaluate().isEmpty;
          i++
        ) {
          await tester.runAsync(
            () => Future<void>.delayed(const Duration(milliseconds: 50)),
          );
          await tester.pump();
        }
        expect(find.text('80 минутын сорил'), findsOneWidget);
        await tester.tap(find.text('80 минутын сорил'));
        await tester.pump();
        await tester.tap(find.byType(OutlinedButton).first);
        await tester.pump();
        expect(
          jsonDecode(prefs.getString('esh:2026-a:guest')!)['picks'].length,
          1,
        );
        await tester.tap(find.text('Дуусгах'));
        await tester.pumpAndSettle();
        await tester.tap(find.text('Тийм'));
        await tester.pumpAndSettle();
        expect(find.text('Алдсан ба алгассан'), findsOneWidget);
        expect(tester.takeException(), isNull);
      },
    );
  }
}
