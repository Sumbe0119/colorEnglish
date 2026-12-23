import 'dart:async';

import 'package:go_router/go_router.dart';
import 'package:material_ui/material_ui.dart';

import '../../core/theme/app_colors.dart';
import '../../core/theme/app_theme.dart';
import '../../core/widgets/brand_logo.dart';
import '../../core/widgets/chunky_button.dart';
import '../../core/widgets/chunky_card.dart';
import '../../core/widgets/colored_sentence.dart';

const _demo = [
  ('[I](s) [learn](v) [English](o) [every day](m).', 'Би өдөр бүр англи хэл сурдаг.'),
  ('[She](s) [is](v) [a teacher](o).', 'Тэр багш.'),
  ('[We](s) [played](v) [football](o) [yesterday](m).', 'Бид өчигдөр хөл бөмбөг тоглосон.'),
];

/// Нэвтрээгүй хэрэглэгчийн эхний дэлгэц — ColorEnglish-ийн өнгөт аргыг шууд харуулна.
class WelcomeScreen extends StatefulWidget {
  const WelcomeScreen({super.key});

  @override
  State<WelcomeScreen> createState() => _WelcomeScreenState();
}

class _WelcomeScreenState extends State<WelcomeScreen> {
  int _i = 0;
  late final Timer _timer;

  @override
  void initState() {
    super.initState();
    _timer = Timer.periodic(const Duration(seconds: 4), (_) => setState(() => _i = (_i + 1) % _demo.length));
  }

  @override
  void dispose() {
    _timer.cancel();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    final (en, mn) = _demo[_i];
    return Scaffold(
      body: SafeArea(
        child: Padding(
          padding: const EdgeInsets.fromLTRB(24, 24, 24, 20),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              const Center(child: BrandLogo(size: 30)),
              const Spacer(),
              Text(
                'Англи хэлийг өнгөөр нь ойлгоорой',
                textAlign: TextAlign.center,
                style: display(28, color: c.mist50, height: 1.2),
              ),
              const SizedBox(height: 10),
              Text(
                'Өгүүлбэрийн гишүүн бүр өөрийн өнгөтэй — дүрэм нүдэнд харагдана.',
                textAlign: TextAlign.center,
                style: body(15.5, color: c.mist300),
              ),
              const SizedBox(height: 28),
              ChunkyCard(
                padding: const EdgeInsets.fromLTRB(20, 22, 20, 18),
                child: Column(
                  children: [
                    AnimatedSwitcher(
                      duration: const Duration(milliseconds: 350),
                      transitionBuilder: (child, a) => FadeTransition(
                        opacity: a,
                        child: SlideTransition(
                          position: Tween(begin: const Offset(0, 0.15), end: Offset.zero).animate(a),
                          child: child,
                        ),
                      ),
                      child: Column(
                        key: ValueKey(_i),
                        children: [
                          ColoredSentence(en, size: 22, center: true),
                          const SizedBox(height: 8),
                          Text(mn, textAlign: TextAlign.center, style: body(14.5, color: c.mist400)),
                        ],
                      ),
                    ),
                    const SizedBox(height: 18),
                    const PartLegend(),
                  ],
                ),
              ),
              const Spacer(flex: 2),
              ChunkyButton(label: 'Эхлэх', onPressed: () => context.push('/onboarding')),
              const SizedBox(height: 10),
              ChunkyButton(
                label: 'Надад бүртгэл бий',
                variant: ChunkyVariant.secondary,
                onPressed: () => context.push('/login'),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
