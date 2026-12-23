import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:material_ui/material_ui.dart';

import '../../../core/api/api_exception.dart';
import '../../../core/theme/app_colors.dart';
import '../../../core/theme/app_theme.dart';
import '../../../core/widgets/chunky_button.dart';
import 'games_api.dart';

/// Тоглоом тус бүрийн өнөөдрийн эрх (вэб: components/games/play-access.tsx → useGamePlayAccess).
/// App-д зөвхөн нэвтэрсэн хэрэглэгч тоглоно: VIP биш — өдөрт 3, VIP — хязгааргүй.
/// null = эрхийг мэдэхгүй (сүлжээ) → тоглуулна, backend эцсийн шалгалтыг хийнэ.
final playAccessProvider =
    AsyncNotifierProvider.family<PlayAccessController, PlayAllowance?, GameKind>(PlayAccessController.new);

class PlayAccessController extends AsyncNotifier<PlayAllowance?> {
  PlayAccessController(this.game);

  final GameKind game;

  GamesApi get _api => ref.read(gamesApiProvider);

  @override
  Future<PlayAllowance?> build() async {
    try {
      return await _api.allowance(game);
    } catch (_) {
      return null;
    }
  }

  bool get blocked => state.value?.exhausted ?? false;

  /// Тоглолт эхлэхийн өмнө дуудна. true бол тоглуул; false бол өнөөдрийн эрх дууссан (блоклогч харуул).
  /// [record] = false — онлайн (socket) тоглоом: тоглолтыг сервер өөрөө бүртгэдэг тул зөвхөн эрхийг шалгана.
  Future<bool> begin({bool record = true}) async {
    if (!record) {
      try {
        final a = await _api.allowance(game);
        state = AsyncData(a);
        return !a.exhausted;
      } catch (_) {
        return true;
      }
    }
    try {
      state = AsyncData(await _api.startPlay(game));
      return true;
    } on ApiException catch (e) {
      if (e.status == 403 && e.code == dailyPlayLimit) {
        state = AsyncData(PlayAllowance.tryParse(e.data?['allowance']) ??
            const PlayAllowance(unlimited: false, limit: 3, used: 3, remaining: 0));
        return false;
      }
      // Сүлжээний алдаа — тоглуулна (оноо нь NO_ACTIVE_PLAY-аар татгалзагдаж магадгүй)
      return true;
    }
  }

  /// Socket-оос "play:limit" / DAILY_PLAY_LIMIT ack ирэхэд
  void markExhausted(PlayAllowance? allowance) {
    state = AsyncData(allowance ?? const PlayAllowance(unlimited: false, limit: 3, used: 3, remaining: 0));
  }
}

/// "5 цаг 20 мин"
String untilReset(DateTime? resetsAt) {
  if (resetsAt == null) return 'маргааш';
  final d = resetsAt.difference(DateTime.now());
  if (d.isNegative) return 'удахгүй';
  final h = d.inHours;
  final m = d.inMinutes % 60;
  return h > 0 ? '$h цаг $m мин' : '$m мин';
}

/// Duolingo-гийн зүрх шиг — өнөөдрийн үлдсэн тоглолт (тоглоомын дээд мөрөнд)
class PlaysLeftBadge extends ConsumerWidget {
  const PlaysLeftBadge({super.key, required this.game});

  final GameKind game;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final c = context.colors;
    final a = ref.watch(playAccessProvider(game)).value;
    if (a == null) return const SizedBox.shrink();
    if (a.unlimited) {
      return Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(Icons.workspace_premium_rounded, color: c.modifier, size: 20),
          const SizedBox(width: 4),
          Text('∞', style: display(18, color: c.modifier)),
        ],
      );
    }
    final left = a.remaining ?? 0;
    return Semantics(
      label: 'Өнөөдөр $left/${a.limit} тоглолт үлдлээ',
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(Icons.favorite_rounded, color: left > 0 ? c.danger : c.ink500, size: 22),
          const SizedBox(width: 3),
          Text('$left', style: display(17, color: left > 0 ? c.danger : c.mist500)),
        ],
      ),
    );
  }
}

/// Өнөөдрийн тоглолт дууссан үеийн дэлгэц (VIP худалдан авах холбоосгүй — төлбөрийн шийдвэр хойшилсон).
class GamePlayBlocker extends StatelessWidget {
  const GamePlayBlocker({super.key, required this.game, required this.allowance, this.onBack});

  final GameKind game;
  final PlayAllowance? allowance;
  final VoidCallback? onBack;

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    final limit = allowance?.limit ?? 3;
    return Center(
      child: Padding(
        padding: const EdgeInsets.all(28),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Row(
              mainAxisSize: MainAxisSize.min,
              children: [for (var i = 0; i < limit; i++) Icon(Icons.heart_broken_rounded, size: 40, color: c.ink500)],
            ),
            const SizedBox(height: 18),
            Text('Өнөөдрийн тоглолт дууслаа', textAlign: TextAlign.center, style: Theme.of(context).textTheme.headlineSmall),
            const SizedBox(height: 8),
            Text(
              '«${game.title}»-д өдөрт $limit удаа тоглож оноо цуглуулна. '
              '${untilReset(allowance?.resetsAt)}-ийн дараа сэргэнэ. Энэ хооронд дүрмийн хичээлээ давтаарай!',
              textAlign: TextAlign.center,
              style: body(15, color: c.mist300),
            ),
            if (onBack != null) ...[
              const SizedBox(height: 24),
              ChunkyButton(label: 'Буцах', onPressed: onBack),
            ],
          ],
        ),
      ),
    );
  }
}
