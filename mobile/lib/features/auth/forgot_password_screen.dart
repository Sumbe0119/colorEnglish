import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:material_ui/material_ui.dart';

import '../../core/api/api_exception.dart';
import '../../core/theme/app_colors.dart';
import '../../core/theme/app_theme.dart';
import '../../core/widgets/chunky_button.dart';
import '../../core/widgets/common.dart';
import 'auth_repository.dart';
import 'widgets/auth_widgets.dart';

/// 2 алхам: и-мэйл → код + шинэ нууц үг (вэб: forgot-password-form.tsx)
class ForgotPasswordScreen extends ConsumerStatefulWidget {
  const ForgotPasswordScreen({super.key, this.initialEmail});

  final String? initialEmail;

  @override
  ConsumerState<ForgotPasswordScreen> createState() => _ForgotPasswordScreenState();
}

class _ForgotPasswordScreenState extends ConsumerState<ForgotPasswordScreen> {
  final _emailForm = GlobalKey<FormState>();
  final _resetForm = GlobalKey<FormState>();
  late final _email = TextEditingController(text: widget.initialEmail ?? '');
  final _code = TextEditingController();
  final _password = TextEditingController();
  final _confirm = TextEditingController();
  bool _codeSent = false;
  bool _done = false;
  bool _busy = false;
  String? _error;

  @override
  void dispose() {
    for (final c in [_email, _code, _password, _confirm]) {
      c.dispose();
    }
    super.dispose();
  }

  Future<void> _run(Future<void> Function() fn) async {
    setState(() {
      _busy = true;
      _error = null;
    });
    try {
      await fn();
    } catch (e) {
      if (mounted) setState(() => _error = ApiException.from(e).message);
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  void _sendCode() {
    if (!_emailForm.currentState!.validate()) return;
    _run(() async {
      await ref.read(authRepositoryProvider).requestPasswordReset(_email.text.trim());
      setState(() => _codeSent = true);
    });
  }

  void _reset() {
    if (!_resetForm.currentState!.validate()) return;
    _run(() async {
      await ref.read(authRepositoryProvider).resetPassword(_email.text.trim(), _code.text.trim(), _password.text);
      setState(() => _done = true);
    });
  }

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    if (_done) {
      return AuthScaffold(
        icon: Icons.check_circle_rounded,
        title: 'Нууц үг шинэчлэгдлээ',
        subtitle: 'Шинэ нууц үгээрээ нэвтэрнэ үү.',
        children: [ChunkyButton(label: 'Нэвтрэх', onPressed: () => context.pop())],
      );
    }
    if (!_codeSent) {
      return AuthScaffold(
        icon: Icons.lock_reset_rounded,
        title: 'Нууц үг сэргээх',
        subtitle: 'Бүртгэлтэй и-мэйл хаягаа оруулбал сэргээх код илгээнэ.',
        children: [
          Form(
            key: _emailForm,
            child: AppTextField(
              controller: _email,
              label: 'И-мэйл',
              keyboardType: TextInputType.emailAddress,
              textInputAction: TextInputAction.done,
              validator: Validators.email,
              onSubmitted: (_) => _sendCode(),
            ),
          ),
          if (_error != null) ...[ErrorBanner(_error!), const SizedBox(height: 14)],
          ChunkyButton(label: 'Код илгээх', loading: _busy, onPressed: _sendCode),
        ],
      );
    }
    return AuthScaffold(
      icon: Icons.password_rounded,
      title: 'Шинэ нууц үг',
      subtitle: '${_email.text.trim()} хаяг руу илгээсэн 6 оронтой код болон шинэ нууц үгээ оруулна уу.',
      children: [
        Form(
          key: _resetForm,
          child: Column(
            children: [
              AppTextField(
                controller: _code,
                label: 'Баталгаажуулах код',
                keyboardType: TextInputType.number,
                maxLength: 6,
                inputFormatters: [FilteringTextInputFormatter.digitsOnly],
                validator: Validators.code,
              ),
              AppTextField(
                controller: _password,
                label: 'Шинэ нууц үг',
                password: true,
                validator: Validators.newPassword,
              ),
              AppTextField(
                controller: _confirm,
                label: 'Нууц үг давтах',
                password: true,
                textInputAction: TextInputAction.done,
                onSubmitted: (_) => _reset(),
                validator: (v) {
                  if (v == null || v.isEmpty) return 'Нууц үгээ давтан оруулна уу';
                  if (v != _password.text) return 'Нууц үг таарахгүй байна';
                  return null;
                },
              ),
            ],
          ),
        ),
        if (_error != null) ...[ErrorBanner(_error!), const SizedBox(height: 14)],
        ChunkyButton(label: 'Нууц үг шинэчлэх', loading: _busy, onPressed: _reset),
        const SizedBox(height: 8),
        ChunkyButton(
          label: 'И-мэйл солих',
          variant: ChunkyVariant.ghost,
          onPressed: _busy ? null : () => setState(() => _codeSent = false),
        ),
        const SizedBox(height: 4),
        Text('Код ирэхгүй бол spam хавтсаа шалгаарай.', textAlign: TextAlign.center, style: body(13, color: c.mist400)),
      ],
    );
  }
}
