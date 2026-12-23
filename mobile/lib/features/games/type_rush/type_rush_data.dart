import 'dart:convert';

import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../core/providers.dart';
import '../core/games_api.dart';
import 'type_rush_logic.dart';

/// Өгүүлбэрийн сан, машинууд, түвшин — tool/export_type_rush.cjs-ийн гаргасан JSON
final typeRushContentProvider = FutureProvider<TypeRushContent>((ref) async {
  final raw = jsonDecode(await rootBundle.loadString('assets/content/games/type_rush.json'));
  return TypeRushContent.fromJson(Map<String, dynamic>.from(raw as Map));
});

/// "Бичих уралдаан — шилдгүүд" (top 5)
final typeRushLeaderboardProvider = FutureProvider.autoDispose<Leaderboard>(
  (ref) => ref.read(gamesApiProvider).leaderboard(game: GameKind.typeRush, limit: 5),
);

// ---------- Төхөөрөмж дээрх рекорд, өөрийн өгүүлбэр (вэб: localStorage) ----------

class BestRecord {
  const BestRecord(this.ms, this.wpm);

  final double ms;
  final int wpm;
}

class TypeRushLocalStore {
  TypeRushLocalStore(this._ref);

  final Ref _ref;

  static const _bestKey = 'ce-type-rush-best';
  static const _customKey = 'ce-type-rush-custom';

  /// Түвшин + цагийн хязгаар тус бүрээр (хязгааргүй = хуучин түлхүүр)
  String _key(String level, int limit) => limit > 0 ? '$_bestKey:$level:$limit' : '$_bestKey:$level';

  BestRecord? loadBest(String level, int limit) {
    try {
      final raw = _ref.read(prefsProvider).getString(_key(level, limit));
      if (raw == null) return null;
      final m = jsonDecode(raw) as Map;
      final ms = m['ms'];
      if (ms is! num) return null;
      return BestRecord(ms.toDouble(), (m['wpm'] as num?)?.toInt() ?? 0);
    } catch (_) {
      return null;
    }
  }

  /// Шинэ рекорд бол хадгалаад true
  bool saveBestIfBetter(String level, int limit, BestRecord record) {
    try {
      final prev = loadBest(level, limit);
      if (prev != null && prev.ms <= record.ms) return false;
      _ref.read(prefsProvider).setString(_key(level, limit), jsonEncode({'ms': record.ms, 'wpm': record.wpm}));
      return true;
    } catch (_) {
      return false;
    }
  }

  String loadCustomText() {
    try {
      return _ref.read(prefsProvider).getString(_customKey) ?? '';
    } catch (_) {
      return '';
    }
  }

  void saveCustomText(String text) {
    try {
      final prefs = _ref.read(prefsProvider);
      text.trim().isEmpty ? prefs.remove(_customKey) : prefs.setString(_customKey, text);
    } catch (_) {}
  }
}

final typeRushLocalStoreProvider = Provider<TypeRushLocalStore>(TypeRushLocalStore.new);

// ---------- Онлайн өрөөний төрлүүд (backend/src/type-rush/type-rush.types.ts) ----------

int? _int(Object? v) => (v as num?)?.toInt();

class NetBot {
  const NetBot({required this.lane, required this.name, required this.wpm, required this.delay, required this.phase, required this.finishMs});

  final int lane;
  final String name;
  final int wpm;
  final double delay;
  final double phase;

  /// Серверийн урьдчилан тооцсон бариа хүрэх хугацаа (мс)
  final double finishMs;

  factory NetBot.fromJson(Map j) => NetBot(
        lane: _int(j['lane']) ?? 0,
        name: j['name'] as String? ?? 'Бот',
        wpm: _int(j['wpm']) ?? 0,
        delay: (j['delay'] as num?)?.toDouble() ?? 0,
        phase: (j['phase'] as num?)?.toDouble() ?? 0,
        finishMs: (j['finishMs'] as num?)?.toDouble() ?? 0,
      );
}

class RoomPlayer {
  const RoomPlayer({
    required this.userId,
    required this.name,
    required this.lane,
    required this.isHost,
    required this.progress,
    required this.finishMs,
    required this.wpm,
    required this.connected,
  });

  final String userId;
  final String name;
  final int? lane;
  final bool isHost;

  /// 0..1
  final double progress;
  final double? finishMs;
  final int? wpm;
  final bool connected;

  factory RoomPlayer.fromJson(Map j) => RoomPlayer(
        userId: j['userId'] as String? ?? '',
        name: j['name'] as String? ?? '',
        lane: _int(j['lane']),
        isHost: j['isHost'] == true,
        progress: (j['progress'] as num?)?.toDouble() ?? 0,
        finishMs: (j['finishMs'] as num?)?.toDouble(),
        wpm: _int(j['wpm']),
        connected: j['connected'] != false,
      );
}

/// 'lobby' | 'countdown' | 'racing' | 'finished'
class RoomState {
  const RoomState({
    required this.code,
    required this.level,
    required this.status,
    required this.hostUserId,
    required this.maxPlayers,
    required this.players,
    required this.text,
    required this.startAt,
    required this.bots,
  });

  final String code;
  final String level;
  final String status;
  final String hostUserId;
  final int maxPlayers;
  final List<RoomPlayer> players;
  final String? text;

  /// Серверийн epoch мс — GO болох мөч
  final int? startAt;
  final List<NetBot> bots;

  bool get inRace => status != 'lobby';

  static RoomState? tryParse(Object? raw) {
    if (raw is! Map) return null;
    return RoomState(
      code: raw['code'] as String? ?? '',
      level: raw['level'] as String? ?? 'A1',
      status: raw['status'] as String? ?? 'lobby',
      hostUserId: raw['hostUserId'] as String? ?? '',
      maxPlayers: _int(raw['maxPlayers']) ?? 5,
      players: [for (final p in (raw['players'] as List?) ?? const []) RoomPlayer.fromJson(p as Map)],
      text: raw['text'] as String?,
      startAt: _int(raw['startAt']),
      bots: [for (final b in (raw['bots'] as List?) ?? const []) NetBot.fromJson(b as Map)],
    );
  }
}

class OpenRoomSummary {
  const OpenRoomSummary({required this.code, required this.level, required this.hostName, required this.playerCount, required this.maxPlayers});

  final String code;
  final String level;
  final String hostName;
  final int playerCount;
  final int maxPlayers;

  static List<OpenRoomSummary> parseList(Object? raw) => [
        if (raw is List)
          for (final r in raw)
            if (r is Map)
              OpenRoomSummary(
                code: r['code'] as String? ?? '',
                level: r['level'] as String? ?? 'A1',
                hostName: r['hostName'] as String? ?? '—',
                playerCount: _int(r['playerCount']) ?? 0,
                maxPlayers: _int(r['maxPlayers']) ?? 5,
              ),
      ];
}
