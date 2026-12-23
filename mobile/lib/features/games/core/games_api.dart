import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../core/api/api_client.dart';
import '../../../core/api/api_exception.dart';
import '../../../core/providers.dart';

/// Вэб: lib/games-services.ts — оноо бүртгэх, өдрийн тоглолтын лимит, leaderboard, "Өгүүлбэр бүтээх"-ийн эзэмшил.
enum GameKind {
  sentenceBuilder('SENTENCE_BUILDER', 'Өгүүлбэр бүтээх', 'оноо'),
  typeRush('TYPE_RUSH', 'Бичих уралдаан', 'WPM'),
  drawGuess('DRAW_GUESS', 'Зураг таах', 'оноо'),
  tugOfWar('TUG_OF_WAR', 'Олс татах', 'оноо'),
  listening('LISTENING', 'Сонсох', 'оноо');

  const GameKind(this.api, this.title, this.unit);

  /// Backend-ийн enum утга
  final String api;
  final String title;
  final String unit;
}

const dailyPlayLimit = 'DAILY_PLAY_LIMIT';
const noActivePlay = 'NO_ACTIVE_PLAY';

class PlayAllowance {
  const PlayAllowance({required this.unlimited, required this.limit, required this.used, this.remaining, this.resetsAt});

  /// VIP / admin / editor
  final bool unlimited;
  final int limit;
  final int used;

  /// null — хязгааргүй
  final int? remaining;

  /// Дараагийн Улаанбаатарын шөнө дунд
  final DateTime? resetsAt;

  bool get exhausted => !unlimited && (remaining ?? 1) <= 0;

  factory PlayAllowance.fromJson(Map<String, dynamic> j) => PlayAllowance(
        unlimited: j['unlimited'] == true,
        limit: (j['limit'] as num?)?.toInt() ?? 3,
        used: (j['used'] as num?)?.toInt() ?? 0,
        remaining: (j['remaining'] as num?)?.toInt(),
        resetsAt: DateTime.tryParse(j['resetsAt'] as String? ?? '')?.toLocal(),
      );

  static PlayAllowance? tryParse(Object? raw) =>
      raw is Map ? PlayAllowance.fromJson(Map<String, dynamic>.from(raw)) : null;
}

class SubmitScoreResult {
  const SubmitScoreResult({required this.score, required this.best, required this.isNewBest, required this.rank, required this.plays});

  final int score;
  final int best;
  final bool isNewBest;
  final int rank;
  final int plays;

  factory SubmitScoreResult.fromJson(Map<String, dynamic> j) => SubmitScoreResult(
        score: (j['score'] as num?)?.toInt() ?? 0,
        best: (j['best'] as num?)?.toInt() ?? 0,
        isNewBest: j['isNewBest'] == true,
        rank: (j['rank'] as num?)?.toInt() ?? 0,
        plays: (j['plays'] as num?)?.toInt() ?? 0,
      );
}

class LeaderboardEntry {
  const LeaderboardEntry({required this.rank, required this.userId, required this.name, required this.score, required this.plays});

  final int rank;
  final String userId;
  final String name;
  final int score;
  final int plays;

  factory LeaderboardEntry.fromJson(Map<String, dynamic> j) => LeaderboardEntry(
        rank: (j['rank'] as num?)?.toInt() ?? 0,
        userId: j['userId'] as String? ?? '',
        name: j['name'] as String? ?? '',
        score: (j['score'] as num?)?.toInt() ?? 0,
        plays: (j['plays'] as num?)?.toInt() ?? 0,
      );
}

class Leaderboard {
  const Leaderboard({required this.entries, required this.total, this.myRank, this.myScore});

  final List<LeaderboardEntry> entries;
  final int total;
  final int? myRank;
  final int? myScore;
}

final gamesApiProvider = Provider<GamesApi>((ref) => GamesApi(ref.watch(apiClientProvider)));

class GamesApi {
  GamesApi(this._api);

  final ApiClient _api;

  Future<T> _call<T>(Future<T> Function() fn, String fallback) async {
    try {
      return await fn();
    } catch (e) {
      throw ApiException.from(e, fallback: fallback);
    }
  }

  Future<PlayAllowance> allowance(GameKind game) => _call(() async {
        final res = await _api.dio.get<Map<String, dynamic>>('/games/plays/allowance', queryParameters: {'game': game.api});
        return PlayAllowance.fromJson(res.data!);
      }, 'Тоглолтын эрхийг шалгаж чадсангүй');

  /// Тоглолт эхлүүлэх (solo тоглоом). Эрх дууссан бол 403 { code: DAILY_PLAY_LIMIT, allowance } → ApiException.
  Future<PlayAllowance> startPlay(GameKind game) => _call(() async {
        final res = await _api.dio.post<Map<String, dynamic>>('/games/plays', data: {'game': game.api});
        return PlayAllowance.fromJson(res.data!);
      }, 'Тоглолт эхлүүлж чадсангүй');

  /// Solo тоглоомын оноо (startPlay-ийн дараа). Онлайн тоглоомын оноог сервер өөрөө бүртгэнэ.
  Future<SubmitScoreResult> submitScore(GameKind game, int score, {Map<String, dynamic>? meta}) => _call(() async {
        final res = await _api.dio.post<Map<String, dynamic>>('/games/scores', data: {
          'game': game.api,
          'score': score,
          'meta': ?meta,
        });
        return SubmitScoreResult.fromJson(res.data!);
      }, 'Оноог хадгалж чадсангүй');

  /// [game] null бол бүх тоглоомын нийлбэр (ALL)
  Future<Leaderboard> leaderboard({GameKind? game, int limit = 50}) => _call(() async {
        final res = await _api.dio.get<Map<String, dynamic>>(
          '/games/leaderboard',
          queryParameters: {'game': game?.api ?? 'ALL', 'limit': limit},
        );
        final d = res.data!;
        final me = d['me'] as Map?;
        return Leaderboard(
          entries: [for (final e in (d['entries'] as List?) ?? const []) LeaderboardEntry.fromJson(Map<String, dynamic>.from(e as Map))],
          total: (d['total'] as num?)?.toInt() ?? 0,
          myRank: (me?['rank'] as num?)?.toInt(),
          myScore: (me?['score'] as num?)?.toInt(),
        );
      }, 'Тэргүүлэгчдийг татаж чадсангүй');

  /// "Өгүүлбэр бүтээх"-д эзэмшсэн өгүүлбэрийн түлхүүрүүд
  Future<({List<String> keys, Map<String, int> byLevel})> sentenceMastery() => _call(() async {
        final res = await _api.dio.get<Map<String, dynamic>>('/games/sentence-mastery');
        final d = res.data!;
        return (
          keys: List<String>.from((d['keys'] as List?) ?? const []),
          byLevel: ((d['byLevel'] as Map?) ?? const {}).map((k, v) => MapEntry(k as String, (v as num).toInt())),
        );
      }, 'Явцыг татаж чадсангүй');

  Future<void> addSentenceMastery(List<({String key, int? level})> items) => _call(() async {
        await _api.dio.post<void>('/games/sentence-mastery', data: {
          'items': [
            for (final i in items) {'key': i.key, 'level': ?i.level},
          ],
        });
      }, 'Явцыг хадгалж чадсангүй');

  Future<void> resetSentenceMastery() =>
      _call(() => _api.dio.delete<void>('/games/sentence-mastery'), 'Явцыг цэвэрлэж чадсангүй');
}
