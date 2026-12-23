import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:material_ui/material_ui.dart';

import '../../../core/theme/app_colors.dart';
import '../../../core/theme/app_theme.dart';
import '../../../core/widgets/common.dart';
import 'games_api.dart';
import 'play_access.dart';

/// Тоглоомын нийтлэг дээд мөр: хаах (X) · гарчиг эсвэл явцын зурвас · өнөөдрийн үлдсэн зүрх.
class GameTopBar extends StatelessWidget {
  const GameTopBar({super.key, required this.game, this.title, this.progress, this.onClose, this.trailing});

  final GameKind game;

  /// progress өгөөгүй бол гарчиг харуулна
  final String? title;

  /// 0..1 — тоглолтын явц (Duolingo-гийн дээд зурвас)
  final double? progress;

  /// Анхдагч нь context.pop()
  final VoidCallback? onClose;

  /// Зүрхний оронд өөр зүйл (жишээ нь оноо, цаг)
  final Widget? trailing;

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    return Padding(
      padding: const EdgeInsets.fromLTRB(4, 8, 16, 4),
      child: Row(
        children: [
          IconButton(
            tooltip: 'Хаах',
            onPressed: onClose ?? () => context.pop(),
            icon: Icon(Icons.close_rounded, color: c.mist400, size: 28),
          ),
          Expanded(
            child: progress != null
                ? RoundedProgress(value: progress!)
                : Text(title ?? game.title, style: Theme.of(context).textTheme.titleLarge, overflow: TextOverflow.ellipsis),
          ),
          const SizedBox(width: 12),
          trailing ?? PlaysLeftBadge(game: game),
        ],
      ),
    );
  }
}

/// Тоглоомын дэлгэцийн суурь: эрх ачаалж байна / дууссан бол блоклогч, үгүй бол [builder].
/// Тоглолт эхлэх бүрт `ref.read(playAccessProvider(game).notifier).begin()` дуудаж шалгана.
class GameAccessGate extends ConsumerWidget {
  const GameAccessGate({super.key, required this.game, required this.builder});

  final GameKind game;
  final WidgetBuilder builder;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final access = ref.watch(playAccessProvider(game));
    return access.when(
      loading: () => const LoadingView(),
      error: (_, _) => builder(context),
      data: (a) => a != null && a.exhausted
          ? Column(
              children: [
                GameTopBar(game: game),
                Expanded(child: GamePlayBlocker(game: game, allowance: a, onBack: () => context.pop())),
              ],
            )
          : builder(context),
    );
  }
}

/// Тоглоомын үр дүнгийн мөр (оноо, шилдэг, байр)
class ResultStat extends StatelessWidget {
  const ResultStat({super.key, required this.label, required this.value, required this.color});

  final String label;
  final String value;
  final Color color;

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    return Container(
      decoration: BoxDecoration(color: color, borderRadius: BorderRadius.circular(18)),
      padding: const EdgeInsets.fromLTRB(2, 0, 2, 2),
      child: Column(
        children: [
          Padding(
            padding: const EdgeInsets.symmetric(vertical: 5),
            child: Text(label.toUpperCase(), style: display(12, color: c.ink950).copyWith(letterSpacing: 0.8)),
          ),
          Container(
            width: double.infinity,
            padding: const EdgeInsets.symmetric(vertical: 14),
            decoration: BoxDecoration(color: c.ink800, borderRadius: BorderRadius.circular(16)),
            child: Text(value, textAlign: TextAlign.center, style: display(24, color: color)),
          ),
        ],
      ),
    );
  }
}
