import 'package:material_ui/material_ui.dart';

/// Вэбийн өнгөний токенууд (frontend/src/app/globals.css) — бараан ба цайвар горим.
/// ink = гадаргуу (950 хамгийн гүн), mist = текст (50 хамгийн тод),
/// subject/verb/object/modifier = ColorEnglish-ийн өгүүлбэрийн гишүүдийн өнгө.
@immutable
class AppColors extends ThemeExtension<AppColors> {
  const AppColors({
    required this.ink950,
    required this.ink900,
    required this.ink800,
    required this.ink700,
    required this.ink600,
    required this.ink500,
    required this.mist500,
    required this.mist400,
    required this.mist300,
    required this.mist200,
    required this.mist100,
    required this.mist50,
    required this.subject,
    required this.verb,
    required this.object,
    required this.modifier,
    required this.brand,
    required this.brandHover,
    required this.brandMuted,
    required this.brandShade,
    required this.danger,
    required this.success,
    required this.warning,
  });

  final Color ink950, ink900, ink800, ink700, ink600, ink500;
  final Color mist500, mist400, mist300, mist200, mist100, mist50;
  final Color subject, verb, object, modifier;
  final Color brand, brandHover, brandMuted, brandShade;
  final Color danger, success, warning;

  /// Chunky товчны өнгө дээрх текст (вэб: text-ink-950)
  Color get onBrand => ink950;

  static const dark = AppColors(
    ink950: Color(0xFF070A12),
    ink900: Color(0xFF0C1220),
    ink800: Color(0xFF141C2E),
    ink700: Color(0xFF1E2A40),
    ink600: Color(0xFF2A3A55),
    ink500: Color(0xFF3D5070),
    mist500: Color(0xFF92A1BA),
    mist400: Color(0xFF8B9BB5),
    mist300: Color(0xFFA8B6CC),
    mist200: Color(0xFFCDD6E4),
    mist100: Color(0xFFE6ECF5),
    mist50: Color(0xFFF5F8FC),
    subject: Color(0xFF6EA8FF),
    verb: Color(0xFFFF9A6B),
    object: Color(0xFF3DDC97),
    modifier: Color(0xFFFFD166),
    brand: Color(0xFF4F8CFF),
    brandHover: Color(0xFF6BA0FF),
    brandMuted: Color(0xFF1A335F),
    brandShade: Color(0xFF2F63C8),
    danger: Color(0xFFFF6B7A),
    success: Color(0xFF3DDC97),
    warning: Color(0xFFFFB020),
  );

  static const light = AppColors(
    ink950: Color(0xFFFFFFFF),
    ink900: Color(0xFFF6F7FB),
    ink800: Color(0xFFFFFFFF),
    ink700: Color(0xFFE3E7EF),
    ink600: Color(0xFFCDD5E1),
    ink500: Color(0xFFA9B4C6),
    mist500: Color(0xFF506077),
    mist400: Color(0xFF526075),
    mist300: Color(0xFF404E63),
    mist200: Color(0xFF334155),
    mist100: Color(0xFF1E293B),
    mist50: Color(0xFF0F172A),
    subject: Color(0xFF2563EB),
    verb: Color(0xFFC2410C),
    object: Color(0xFF047857),
    modifier: Color(0xFFA16207),
    brand: Color(0xFF2563EB),
    brandHover: Color(0xFF1D4ED8),
    brandMuted: Color(0xFFDBEAFE),
    brandShade: Color(0xFF1E40AF),
    danger: Color(0xFFDC2626),
    success: Color(0xFF047857),
    warning: Color(0xFFB45309),
  );

  @override
  AppColors copyWith() => this;

  @override
  AppColors lerp(ThemeExtension<AppColors>? other, double t) {
    if (other is! AppColors) return this;
    Color l(Color a, Color b) => Color.lerp(a, b, t)!;
    return AppColors(
      ink950: l(ink950, other.ink950),
      ink900: l(ink900, other.ink900),
      ink800: l(ink800, other.ink800),
      ink700: l(ink700, other.ink700),
      ink600: l(ink600, other.ink600),
      ink500: l(ink500, other.ink500),
      mist500: l(mist500, other.mist500),
      mist400: l(mist400, other.mist400),
      mist300: l(mist300, other.mist300),
      mist200: l(mist200, other.mist200),
      mist100: l(mist100, other.mist100),
      mist50: l(mist50, other.mist50),
      subject: l(subject, other.subject),
      verb: l(verb, other.verb),
      object: l(object, other.object),
      modifier: l(modifier, other.modifier),
      brand: l(brand, other.brand),
      brandHover: l(brandHover, other.brandHover),
      brandMuted: l(brandMuted, other.brandMuted),
      brandShade: l(brandShade, other.brandShade),
      danger: l(danger, other.danger),
      success: l(success, other.success),
      warning: l(warning, other.warning),
    );
  }
}

extension AppColorsX on BuildContext {
  AppColors get colors => Theme.of(this).extension<AppColors>()!;
}
