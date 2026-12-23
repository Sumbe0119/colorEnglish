import 'tug_logic.dart';

/// Онлайн өрөөний төлөв — backend/src/tug-of-war/tug-of-war.types.ts (вэб: lib/tug-of-war-socket.ts)
enum RoomStatus {
  lobby,
  countdown,
  playing,
  finished;

  static RoomStatus parse(Object? v) => values.firstWhere((s) => s.name == v, orElse: () => lobby);
}

int? _int(Object? v) => (v as num?)?.toInt();

class RoomPlayer {
  const RoomPlayer({
    required this.userId,
    required this.name,
    required this.team,
    required this.isHost,
    required this.connected,
    required this.qIndex,
    required this.correct,
    required this.wrong,
    this.lastCorrect,
    this.lastOption,
  });

  final String userId;
  final String name;
  final Team team;
  final bool isHost;
  final bool connected;

  /// Одоо харж буй асуултын индекс (questions массивт)
  final int qIndex;
  final int correct;
  final int wrong;

  /// Сүүлийн хариулт зөв эсэх (null — хараахан хариулаагүй)
  final bool? lastCorrect;
  final int? lastOption;

  factory RoomPlayer.fromJson(Map<String, dynamic> j) => RoomPlayer(
        userId: j['userId'] as String? ?? '',
        name: j['name'] as String? ?? '—',
        team: Team.parse(j['team']),
        isHost: j['isHost'] == true,
        connected: j['connected'] != false,
        qIndex: _int(j['qIndex']) ?? 0,
        correct: _int(j['correct']) ?? 0,
        wrong: _int(j['wrong']) ?? 0,
        lastCorrect: switch (j['lastResult']) { 'correct' => true, 'wrong' => false, _ => null },
        lastOption: _int(j['lastOption']),
      );
}

class RoomState {
  const RoomState({
    required this.code,
    required this.status,
    required this.hostUserId,
    required this.difficulty,
    required this.durationSec,
    required this.players,
    required this.questions,
    required this.pos,
    this.startAt,
    this.endAt,
    this.winner,
    this.reason,
  });

  final String code;
  final RoomStatus status;
  final String hostUserId;
  final Difficulty difficulty;
  final int durationSec;
  final List<RoomPlayer> players;

  /// Lobby-д null; тоглолт эхлэхэд бүх асуулт
  final List<TugQuestion>? questions;

  /// -1 улаан шугам … +1 цэнхэр шугам
  final double pos;

  /// Серверийн epoch мс — GO болох мөч
  final int? startAt;

  /// Серверийн epoch мс — хугацаа дуусах мөч
  final int? endAt;
  final Winner? winner;
  final FinishReason? reason;

  bool get inGame => status != RoomStatus.lobby;

  RoomPlayer? player(String userId) => players.where((p) => p.userId == userId).firstOrNull;

  RoomPlayer? opponentOf(String userId) => players.where((p) => p.userId != userId).firstOrNull;

  RoomPlayer? onTeam(Team t) => players.where((p) => p.team == t).firstOrNull;

  TugQuestion? questionAt(int index) {
    final qs = questions;
    if (qs == null || qs.isEmpty) return null;
    return qs[index % qs.length];
  }

  factory RoomState.fromJson(Map<String, dynamic> j) => RoomState(
        code: j['code'] as String? ?? '',
        status: RoomStatus.parse(j['status']),
        hostUserId: j['hostUserId'] as String? ?? '',
        difficulty: Difficulty.parse(j['difficulty']),
        durationSec: _int(j['durationSec']) ?? 180,
        players: [for (final p in (j['players'] as List?) ?? const []) RoomPlayer.fromJson(Map<String, dynamic>.from(p as Map))],
        questions: j['questions'] is List
            ? [for (final q in j['questions'] as List) TugQuestion.fromJson(Map<String, dynamic>.from(q as Map))]
            : null,
        pos: (j['pos'] as num?)?.toDouble() ?? 0,
        startAt: _int(j['startAt']),
        endAt: _int(j['endAt']),
        winner: Winner.parse(j['winner']),
        reason: FinishReason.parse(j['reason']),
      );
}

class OpenRoom {
  const OpenRoom({
    required this.code,
    required this.hostName,
    required this.hostTeam,
    required this.difficulty,
    required this.durationSec,
    required this.playerCount,
    required this.maxPlayers,
  });

  final String code;
  final String hostName;
  final Team hostTeam;
  final Difficulty difficulty;
  final int durationSec;
  final int playerCount;
  final int maxPlayers;

  factory OpenRoom.fromJson(Map<String, dynamic> j) => OpenRoom(
        code: j['code'] as String? ?? '',
        hostName: j['hostName'] as String? ?? '—',
        hostTeam: Team.parse(j['hostTeam']),
        difficulty: Difficulty.parse(j['difficulty']),
        durationSec: _int(j['durationSec']) ?? 180,
        playerCount: _int(j['playerCount']) ?? 1,
        maxPlayers: _int(j['maxPlayers']) ?? 2,
      );

  static List<OpenRoom> listFrom(Object? raw) =>
      raw is List ? [for (final r in raw) if (r is Map) OpenRoom.fromJson(Map<String, dynamic>.from(r))] : const [];
}

/// "game:answer"-ийн ack
class AnswerResult {
  const AnswerResult({required this.correct, required this.answer, required this.pos, required this.nextIndex, required this.lockedMs});

  final bool correct;
  final int answer;
  final double pos;
  final int nextIndex;
  final int lockedMs;

  factory AnswerResult.fromJson(Map<String, dynamic> j) => AnswerResult(
        correct: j['correct'] == true,
        answer: _int(j['answer']) ?? 0,
        pos: (j['pos'] as num?)?.toDouble() ?? 0,
        nextIndex: _int(j['nextIndex']) ?? 0,
        lockedMs: _int(j['lockedMs']) ?? correctLockMs,
      );
}
