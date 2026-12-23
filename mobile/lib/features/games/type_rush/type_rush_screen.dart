import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:material_ui/material_ui.dart';

import '../../../core/widgets/common.dart';
import 'online_race.dart';
import 'solo_race.dart';
import 'type_rush_data.dart';
import 'type_rush_widgets.dart';

/// "Бичих уралдаан" (вэб: components/type-rush/type-rush-game.tsx).
/// Ганцаараа — 4 боттой; Онлайн — Socket.IO өрөө (/type-rush). Горимыг сонголтын дэлгэц дээрээс солино.
class TypeRushScreen extends ConsumerStatefulWidget {
  const TypeRushScreen({super.key});

  @override
  ConsumerState<TypeRushScreen> createState() => _TypeRushScreenState();
}

class _TypeRushScreenState extends ConsumerState<TypeRushScreen> {
  RaceMode _mode = RaceMode.solo;

  @override
  Widget build(BuildContext context) {
    final content = ref.watch(typeRushContentProvider);
    return Scaffold(
      body: SafeArea(
        child: content.when(
          loading: () => const LoadingView(),
          error: (_, _) => ErrorView(
            message: 'Тоглоомыг ачаалж чадсангүй',
            onRetry: () => ref.invalidate(typeRushContentProvider),
          ),
          data: (data) => switch (_mode) {
            // Онлайн горимоос гарахад socket dispose хийгдэнэ
            RaceMode.solo => SoloRace(key: const ValueKey('solo'), content: data, onMode: (m) => setState(() => _mode = m)),
            RaceMode.online => OnlineRace(key: const ValueKey('online'), content: data, onMode: (m) => setState(() => _mode = m)),
          },
        ),
      ),
    );
  }
}
