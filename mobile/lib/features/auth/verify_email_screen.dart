import 'package:material_ui/material_ui.dart';

import 'widgets/auth_widgets.dart';
import 'widgets/register_forms.dart';

/// Нэвтрэх үед и-мэйл баталгаажаагүй байсан хэрэглэгч энд ирнэ. Амжилттай бол router нүүр рүү шилжүүлнэ.
class VerifyEmailScreen extends StatelessWidget {
  const VerifyEmailScreen({super.key, required this.email});

  final String email;

  @override
  Widget build(BuildContext context) {
    return AuthScaffold(
      icon: Icons.mark_email_unread_rounded,
      title: 'И-мэйлээ баталгаажуулна уу',
      children: [VerifyEmailForm(email: email)],
    );
  }
}
