import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:material_ui/material_ui.dart';

import '../../core/api/api_exception.dart';
import '../../core/theme/app_colors.dart';
import '../../core/theme/app_theme.dart';
import '../../core/widgets/chunky_button.dart';
import '../../core/widgets/common.dart';
import 'auth_controller.dart';
import 'auth_models.dart';
import 'auth_repository.dart';
import 'widgets/auth_widgets.dart';
import 'widgets/device_session_list.dart';

class LoginScreen extends ConsumerStatefulWidget {
  const LoginScreen({super.key});

  @override
  ConsumerState<LoginScreen> createState() => _LoginScreenState();
}

class _LoginScreenState extends ConsumerState<LoginScreen> {
  final _form = GlobalKey<FormState>();
  final _email = TextEditingController();
  final _password = TextEditingController();
  bool _busy = false;
  String? _error;

  // Төхөөрөмжийн лимит дүүрсэн — аль төхөөрөмжөөс гарахаа сонгоно
  SessionLimit? _limit;
  final Set<String> _selected = {};

  @override
  void dispose() {
    _email.dispose();
    _password.dispose();
    super.dispose();
  }

  void _handleError(Object e, {String? email}) {
    final err = ApiException.from(e);
    if (err.status == 403 && err.code == emailNotVerified) {
      // Нууц үг зөв, и-мэйл баталгаажаагүй — backend шинэ код илгээсэн
      final to = (err.data?['email'] as String?) ?? email ?? '';
      context.push('/verify-email?email=${Uri.encodeComponent(to)}');
      return;
    }
    if (err.status == 409 && err.code == sessionLimitReached && err.data != null) {
      setState(() {
        _selected.clear();
        _limit = SessionLimit.fromJson(err.data!);
      });
      return;
    }
    setState(() => _error = err.message);
  }

  Future<void> _submit() async {
    if (!_form.currentState!.validate()) return;
    setState(() {
      _busy = true;
      _error = null;
    });
    final email = _email.text.trim();
    try {
      final auth = await ref.read(authRepositoryProvider).login(email, _password.text);
      await ref.read(authControllerProvider.notifier).completeLogin(auth);
      // Router redirect нь onboarding / нүүр рүү шилжүүлнэ
    } catch (e) {
      _handleError(e, email: email);
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  Future<void> _replace() async {
    final limit = _limit!;
    setState(() {
      _busy = true;
      _error = null;
    });
    try {
      final auth = await ref.read(authRepositoryProvider).loginReplace(limit.ticket, _selected.toList());
      await ref.read(authControllerProvider.notifier).completeLogin(auth);
    } catch (e) {
      final err = ApiException.from(e);
      setState(() {
        if (err.status == 409 && err.code == sessionLimitReached && err.data != null) {
          // Хангалттай төхөөрөмж хаагаагүй — шинэчлэгдсэн жагсаалт, шинэ ticket
          _selected.clear();
          _limit = SessionLimit.fromJson(err.data!);
          _error = err.message;
        } else if (err.status == 401) {
          _limit = null;
          _error = 'Хугацаа дууссан байна. Дахин нэвтэрнэ үү.';
        } else {
          _error = err.message;
        }
      });
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    final limit = _limit;
    if (limit != null) {
      return AuthScaffold(
        icon: Icons.devices_rounded,
        title: 'Төхөөрөмжийн лимит дүүрсэн',
        subtitle: limit.message,
        children: [
          Text(
            'Хамгийн ихдээ ${limit.maxDevices} төхөөрөмж · дор хаяж ${limit.needed} төхөөрөмжөөс гарна',
            style: body(13, color: c.mist400),
          ),
          const SizedBox(height: 14),
          if (_error != null) ...[ErrorBanner(_error!), const SizedBox(height: 14)],
          DeviceSessionList(
            sessions: limit.sessions,
            selected: _selected,
            onToggle: (id) => setState(() => _selected.contains(id) ? _selected.remove(id) : _selected.add(id)),
          ),
          const SizedBox(height: 18),
          ChunkyButton(
            label: 'Сонгосноос гараад нэвтрэх',
            loading: _busy,
            onPressed: _selected.length >= limit.needed ? _replace : null,
          ),
          const SizedBox(height: 8),
          ChunkyButton(
            label: 'Буцах',
            variant: ChunkyVariant.ghost,
            onPressed: _busy ? null : () => setState(() => _limit = null),
          ),
        ],
      );
    }

    return AuthScaffold(
      title: 'Тавтай морил!',
      subtitle: 'Бүртгэлтэй и-мэйл, нууц үгээрээ нэвтэрнэ үү.',
      children: [
        AutofillGroup(
          child: Form(
            key: _form,
            child: Column(
              children: [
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
                  textInputAction: TextInputAction.done,
                  autofillHints: const [AutofillHints.password],
                  validator: (v) => Validators.required(v, 'Нууц үгээ оруулна уу'),
                  onSubmitted: (_) => _submit(),
                ),
              ],
            ),
          ),
        ),
        Align(
          alignment: Alignment.centerRight,
          child: TextButton(
            onPressed: () => context.push('/forgot-password?email=${Uri.encodeComponent(_email.text.trim())}'),
            child: Text('Нууц үгээ мартсан уу?', style: body(14, bold: true, color: c.brand)),
          ),
        ),
        const SizedBox(height: 8),
        if (_error != null) ...[ErrorBanner(_error!), const SizedBox(height: 14)],
        ChunkyButton(label: 'Нэвтрэх', loading: _busy, onPressed: _submit),
        const SizedBox(height: 18),
        Row(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Text('Бүртгэлгүй юу? ', style: body(14, color: c.mist400)),
            GestureDetector(
              onTap: () => context.pushReplacement('/onboarding'),
              child: Text('Эхлэх', style: body(14, bold: true, color: c.brand)),
            ),
          ],
        ),
      ],
    );
  }
}
