import 'dart:async';

import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:material_ui/material_ui.dart';

import '../../../core/api/api_exception.dart';
import '../../../core/theme/app_colors.dart';
import '../../../core/theme/app_theme.dart';
import '../../../core/widgets/chunky_button.dart';
import '../../../core/widgets/common.dart';
import '../auth_controller.dart';
import '../auth_repository.dart';
import 'auth_widgets.dart';

/// Бүртгүүлэх форм — амжилттай бол и-мэйл рүү код илгээгдэж `onRegistered(email)` дуудагдана.
class RegisterForm extends ConsumerStatefulWidget {
  const RegisterForm({super.key, required this.onRegistered});

  final ValueChanged<String> onRegistered;

  @override
  ConsumerState<RegisterForm> createState() => _RegisterFormState();
}

class _RegisterFormState extends ConsumerState<RegisterForm> {
  final _form = GlobalKey<FormState>();
  final _name = TextEditingController();
  final _email = TextEditingController();
  final _password = TextEditingController();
  final _confirm = TextEditingController();
  bool _busy = false;
  String? _error;

  @override
  void dispose() {
    for (final c in [_name, _email, _password, _confirm]) {
      c.dispose();
    }
    super.dispose();
  }

  Future<void> _submit() async {
    if (!_form.currentState!.validate()) return;
    setState(() {
      _busy = true;
      _error = null;
    });
    final email = _email.text.trim();
    try {
      await ref.read(authRepositoryProvider).register(_name.text.trim(), email, _password.text);
      widget.onRegistered(email);
    } catch (e) {
      setState(() => _error = ApiException.from(e).message);
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return AutofillGroup(
      child: Form(
        key: _form,
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            AppTextField(
              controller: _name,
              label: 'Нэр',
              textCapitalization: TextCapitalization.words,
              autofillHints: const [AutofillHints.givenName],
              maxLength: 50,
              validator: (v) => Validators.required(v, 'Нэрээ оруулна уу'),
            ),
            AppTextField(
              controller: _email,
              label: 'И-мэйл',
              keyboardType: TextInputType.emailAddress,
              autofillHints: const [AutofillHints.email],
              validator: Validators.email,
            ),
            AppTextField(
              controller: _password,
              label: 'Нууц үг',
              password: true,
              autofillHints: const [AutofillHints.newPassword],
              validator: Validators.newPassword,
            ),
            AppTextField(
              controller: _confirm,
              label: 'Нууц үг давтах',
              password: true,
              textInputAction: TextInputAction.done,
              onSubmitted: (_) => _submit(),
              validator: (v) {
                if (v == null || v.isEmpty) return 'Нууц үгээ давтан оруулна уу';
                if (v != _password.text) return 'Нууц үг таарахгүй байна';
                return null;
              },
            ),
            if (_error != null) ...[ErrorBanner(_error!), const SizedBox(height: 14)],
            ChunkyButton(label: 'Бүртгүүлэх', loading: _busy, onPressed: _submit),
          ],
        ),
      ),
    );
  }
}

/// И-мэйлээр ирсэн 6 оронтой кодоор баталгаажуулна → нэвтэрсэн төлөвт орно.
class VerifyEmailForm extends ConsumerStatefulWidget {
  const VerifyEmailForm({super.key, required this.email, this.onVerified, this.onBack});

  final String email;
  final VoidCallback? onVerified;
  final VoidCallback? onBack;

  @override
  ConsumerState<VerifyEmailForm> createState() => _VerifyEmailFormState();
}

class _VerifyEmailFormState extends ConsumerState<VerifyEmailForm> {
  final _form = GlobalKey<FormState>();
  final _code = TextEditingController();
  bool _busy = false;
  String? _error;
  String? _info;
  int _cooldown = 0;
  Timer? _timer;

  @override
  void dispose() {
    _timer?.cancel();
    _code.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    if (!_form.currentState!.validate()) return;
    setState(() {
      _busy = true;
      _error = null;
    });
    try {
      final auth = await ref.read(authRepositoryProvider).verifyEmail(widget.email, _code.text.trim());
      await ref.read(authControllerProvider.notifier).completeLogin(auth);
      widget.onVerified?.call();
    } catch (e) {
      if (mounted) setState(() => _error = ApiException.from(e).message);
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  Future<void> _resend() async {
    setState(() {
      _error = null;
      _info = null;
    });
    try {
      await ref.read(authRepositoryProvider).resendVerification(widget.email);
      setState(() {
        _info = 'Шинэ код илгээлээ. И-мэйлээ шалгана уу.';
        _cooldown = 60;
      });
      _timer?.cancel();
      _timer = Timer.periodic(const Duration(seconds: 1), (t) {
        if (!mounted) return t.cancel();
        setState(() => _cooldown--);
        if (_cooldown <= 0) t.cancel();
      });
    } catch (e) {
      setState(() => _error = ApiException.from(e).message);
    }
  }

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    return Form(
      key: _form,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Text.rich(
            TextSpan(
              style: body(15, color: c.mist300),
              children: [
                TextSpan(text: widget.email, style: body(15, bold: true, color: c.mist50)),
                const TextSpan(text: ' хаяг руу 6 оронтой код илгээлээ. Spam хавтсаа ч шалгаарай.'),
              ],
            ),
          ),
          const SizedBox(height: 20),
          AppTextField(
            controller: _code,
            label: 'Баталгаажуулах код',
            keyboardType: TextInputType.number,
            maxLength: 6,
            textInputAction: TextInputAction.done,
            autofillHints: const [AutofillHints.oneTimeCode],
            inputFormatters: [FilteringTextInputFormatter.digitsOnly],
            validator: Validators.code,
            onSubmitted: (_) => _submit(),
          ),
          if (_error != null) ...[ErrorBanner(_error!), const SizedBox(height: 14)],
          if (_info != null) ...[
            Text(_info!, style: body(13.5, color: c.success)),
            const SizedBox(height: 14),
          ],
          ChunkyButton(label: 'Баталгаажуулах', loading: _busy, onPressed: _submit),
          const SizedBox(height: 8),
          ChunkyButton(
            label: _cooldown > 0 ? 'Дахин илгээх ($_cooldown)' : 'Код дахин илгээх',
            variant: ChunkyVariant.ghost,
            onPressed: _cooldown > 0 || _busy ? null : _resend,
          ),
          if (widget.onBack != null)
            ChunkyButton(label: 'И-мэйл солих', variant: ChunkyVariant.ghost, onPressed: widget.onBack),
        ],
      ),
    );
  }
}
