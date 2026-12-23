import 'package:material_ui/material_ui.dart';

import 'app_colors.dart';

/// Гарчиг — Nunito (variable font тул жинг wght тэнхлэгээр заана).
TextStyle display(double size, {FontWeight weight = FontWeight.w800, Color? color, double? height}) {
  return TextStyle(
    fontFamily: 'Nunito',
    fontSize: size,
    fontWeight: weight,
    fontVariations: [FontVariation.weight(weight.value.toDouble())],
    color: color,
    height: height,
  );
}

/// Үндсэн текст — Andika (400/700).
TextStyle body(double size, {bool bold = false, Color? color, double? height}) {
  return TextStyle(
    fontFamily: 'Andika',
    fontSize: size,
    fontWeight: bold ? FontWeight.w700 : FontWeight.w400,
    color: color,
    height: height ?? 1.4,
  );
}

ThemeData buildTheme(Brightness brightness) {
  final c = brightness == Brightness.dark ? AppColors.dark : AppColors.light;
  final scheme = ColorScheme(
    brightness: brightness,
    primary: c.brand,
    onPrimary: c.onBrand,
    secondary: c.object,
    onSecondary: c.ink950,
    error: c.danger,
    onError: c.ink950,
    surface: c.ink900,
    onSurface: c.mist100,
    surfaceContainerHighest: c.ink700,
    outline: c.ink600,
  );

  final textTheme = TextTheme(
    displaySmall: display(32, color: c.mist50),
    headlineMedium: display(26, color: c.mist50),
    headlineSmall: display(22, color: c.mist50),
    titleLarge: display(19, color: c.mist50),
    titleMedium: display(16, weight: FontWeight.w700, color: c.mist50),
    titleSmall: display(14, weight: FontWeight.w700, color: c.mist100),
    bodyLarge: body(16, color: c.mist100),
    bodyMedium: body(14, color: c.mist200),
    bodySmall: body(12.5, color: c.mist400),
    labelLarge: display(15, color: c.mist50),
    labelMedium: body(13, bold: true, color: c.mist300),
    labelSmall: body(11.5, bold: true, color: c.mist400),
  );

  final inputBorder = OutlineInputBorder(
    borderRadius: BorderRadius.circular(16),
    borderSide: BorderSide(color: c.ink600, width: 2),
  );

  return ThemeData(
    useMaterial3: true,
    brightness: brightness,
    colorScheme: scheme,
    scaffoldBackgroundColor: c.ink900,
    fontFamily: 'Andika',
    textTheme: textTheme,
    extensions: [c],
    splashFactory: NoSplash.splashFactory,
    appBarTheme: AppBarTheme(
      backgroundColor: c.ink900,
      foregroundColor: c.mist50,
      elevation: 0,
      scrolledUnderElevation: 0,
      centerTitle: true,
      titleTextStyle: display(18, color: c.mist50),
    ),
    dividerTheme: DividerThemeData(color: c.ink700, thickness: 2, space: 2),
    inputDecorationTheme: InputDecorationTheme(
      filled: true,
      fillColor: c.ink800,
      contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 16),
      hintStyle: body(15, color: c.mist500),
      labelStyle: body(15, color: c.mist400),
      errorStyle: body(12.5, color: c.danger),
      border: inputBorder,
      enabledBorder: inputBorder,
      focusedBorder: inputBorder.copyWith(borderSide: BorderSide(color: c.brand, width: 2)),
      errorBorder: inputBorder.copyWith(borderSide: BorderSide(color: c.danger, width: 2)),
      focusedErrorBorder: inputBorder.copyWith(borderSide: BorderSide(color: c.danger, width: 2)),
    ),
    snackBarTheme: SnackBarThemeData(
      behavior: SnackBarBehavior.floating,
      backgroundColor: c.mist100,
      contentTextStyle: body(14, color: c.ink900),
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
    ),
    bottomSheetTheme: BottomSheetThemeData(
      backgroundColor: c.ink800,
      showDragHandle: true,
      dragHandleColor: c.ink600,
      shape: const RoundedRectangleBorder(borderRadius: BorderRadius.vertical(top: Radius.circular(28))),
    ),
    progressIndicatorTheme: ProgressIndicatorThemeData(color: c.brand),
    checkboxTheme: CheckboxThemeData(
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(6)),
      side: BorderSide(color: c.ink500, width: 2),
    ),
  );
}
