import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:material_ui/material_ui.dart';

import '../../../core/widgets/common.dart';
import 'tug_data.dart';
import 'tug_online.dart';
import 'tug_solo.dart';
import 'tug_widgets.dart';

/// "Олс татах" — ганцаараа (боттой) эсвэл онлайн 1 vs 1 (Socket.IO).
/// Вэб: components/tug-of-war/tug-of-war-game.tsx. Горим солиход нөгөө горимын төлөв/socket устана.
class TugOfWarScreen extends ConsumerStatefulWidget {
  const TugOfWarScreen({super.key});

  @override
  ConsumerState<TugOfWarScreen> createState() => _TugOfWarScreenState();
}

class _TugOfWarScreenState extends ConsumerState<TugOfWarScreen> {
  TugMode _mode = TugMode.solo;

  @override
  Widget build(BuildContext context) {
    final bank = ref.watch(tugBankProvider);
    return Scaffold(
      body: SafeArea(
        child: bank.when(
          loading: () => const LoadingView(),
          error: (_, _) => ErrorView(
            message: 'Тоглоомыг ачаалж чадсангүй',
            onRetry: () => ref.invalidate(tugBankProvider),
          ),
          data: (b) {
            final modeSwitch = TugModeSwitch(mode: _mode, onMode: (m) => setState(() => _mode = m));
            return _mode == TugMode.solo
                ? SoloTug(key: const ValueKey('solo'), bank: b, modeSwitch: modeSwitch)
                : OnlineTug(key: const ValueKey('online'), bank: b, modeSwitch: modeSwitch);
          },
        ),
      ),
    );
  }
}
