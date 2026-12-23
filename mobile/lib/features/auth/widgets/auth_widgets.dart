import 'package:flutter/services.dart';
import 'package:material_ui/material_ui.dart';

import '../../../core/theme/app_colors.dart';
import '../../../core/theme/app_theme.dart';

/// Auth дэлгэцүүдийн нийтлэг бүтэц: буцах товч, гарчиг, тайлбар, scroll.
class AuthScaffold extends StatelessWidget {
  const AuthScaffold({super.key, required this.title, this.subtitle, required this.children, this.icon});

  final String title;
  final String? subtitle;
  final IconData? icon;
  final List<Widget> children;

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    return Scaffold(
      appBar: AppBar(),
      body: SafeArea(
        top: false,
        child: SingleChildScrollView(
          padding: const EdgeInsets.fromLTRB(24, 4, 24, 32),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              if (icon != null) ...[
                Align(
                  alignment: Alignment.centerLeft,
                  child: Container(
                    width: 52,
                    height: 52,
                    decoration: BoxDecoration(
                      color: c.brand.withValues(alpha: 0.12),
                      borderRadius: BorderRadius.circular(16),
                      border: Border(
                        top: BorderSide(color: c.brand.withValues(alpha: 0.4), width: 2),
                        left: BorderSide(color: c.brand.withValues(alpha: 0.4), width: 2),
                        right: BorderSide(color: c.brand.withValues(alpha: 0.4), width: 2),
                        bottom: BorderSide(color: c.brand.withValues(alpha: 0.4), width: 4),
                      ),
                    ),
                    child: Icon(icon, color: c.brand, size: 26),
                  ),
                ),
                const SizedBox(height: 16),
              ],
              Text(title, style: Theme.of(context).textTheme.headlineMedium),
              if (subtitle != null) ...[
                const SizedBox(height: 8),
                Text(subtitle!, style: body(15, color: c.mist300)),
              ],
              const SizedBox(height: 24),
              ...children,
            ],
          ),
        ),
      ),
    );
  }
}

class AppTextField extends StatefulWidget {
  const AppTextField({
    super.key,
    required this.controller,
    required this.label,
    this.validator,
    this.keyboardType,
    this.password = false,
    this.textInputAction = TextInputAction.next,
    this.autofillHints,
    this.onSubmitted,
    this.maxLength,
    this.inputFormatters,
    this.textCapitalization = TextCapitalization.none,
  });

  final TextEditingController controller;
  final String label;
  final String? Function(String?)? validator;
  final TextInputType? keyboardType;
  final bool password;
  final TextInputAction textInputAction;
  final Iterable<String>? autofillHints;
  final ValueChanged<String>? onSubmitted;
  final int? maxLength;
  final List<TextInputFormatter>? inputFormatters;
  final TextCapitalization textCapitalization;

  @override
  State<AppTextField> createState() => _AppTextFieldState();
}

class _AppTextFieldState extends State<AppTextField> {
  bool _obscure = true;

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    return Padding(
      padding: const EdgeInsets.only(bottom: 14),
      child: TextFormField(
        controller: widget.controller,
        validator: widget.validator,
        keyboardType: widget.keyboardType,
        obscureText: widget.password && _obscure,
        textInputAction: widget.textInputAction,
        autofillHints: widget.autofillHints,
        onFieldSubmitted: widget.onSubmitted,
        maxLength: widget.maxLength,
        inputFormatters: widget.inputFormatters,
        textCapitalization: widget.textCapitalization,
        autocorrect: false,
        enableSuggestions: !widget.password,
        style: body(16, color: c.mist50),
        decoration: InputDecoration(
          labelText: widget.label,
          counterText: '',
          suffixIcon: widget.password
              ? IconButton(
                  tooltip: _obscure ? 'Нууц үг харуулах' : 'Нууц үг нуух',
                  icon: Icon(_obscure ? Icons.visibility_outlined : Icons.visibility_off_outlined, color: c.mist400),
                  onPressed: () => setState(() => _obscure = !_obscure),
                )
              : null,
        ),
      ),
    );
  }
}

/// Вэбийн lib/auth-schemas.ts-тэй ижил шалгалтууд
class Validators {
  Validators._();

  static final _email = RegExp(r'^[^\s@]+@[^\s@]+\.[^\s@]+$');
  static final _strong = RegExp(r'(?=.*[a-z])(?=.*[A-Z])(?=.*\d)');
  static final _code = RegExp(r'^\d{6}$');

  static String? email(String? v) {
    final s = v?.trim() ?? '';
    if (s.isEmpty) return 'И-мэйл хаягаа оруулна уу';
    if (!_email.hasMatch(s)) return 'И-мэйл хаяг буруу байна';
    return null;
  }

  static String? required(String? v, String message) => (v == null || v.trim().isEmpty) ? message : null;

  static String? newPassword(String? v) {
    final s = v ?? '';
    if (s.length < 8) return 'Нууц үг доод тал нь 8 тэмдэгт байх ёстой';
    if (!_strong.hasMatch(s)) return 'Том, жижиг үсэг, тоо хослуулна уу';
    return null;
  }

  static String? code(String? v) {
    final s = v?.trim() ?? '';
    if (s.isEmpty) return 'Баталгаажуулах кодоо оруулна уу';
    if (!_code.hasMatch(s)) return 'Баталгаажуулах код 6 оронтой байх ёстой';
    return null;
  }
}
