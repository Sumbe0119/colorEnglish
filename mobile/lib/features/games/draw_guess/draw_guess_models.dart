// Зураг таах — socket протоколын төрлүүд.
// Вэб: frontend/src/lib/draw-guess-socket.ts, backend: backend/src/draw-guess/draw-guess.types.ts

enum RoomStatus { lobby, choosing, drawing, reveal, finished }

enum DrawTool { pen, eraser, fill }

/// backend TURN_MS
const turnSeconds = 40;

/// backend HINT_EVERY_MS
const hintEverySeconds = 10;

/// backend CHOOSE_MS
const chooseSeconds = 15;

const minPlayers = 2;

/// backend MAX_GUESS_LEN
const maxGuessLen = 40;

/// Урсгалд хадгалах дээд тоо (вэб: MAX_FEED)
const maxFeed = 120;

int _int(Object? v, [int fallback = 0]) => v is num ? v.toInt() : fallback;
int? _intOrNull(Object? v) => v is num ? v.toInt() : null;
String _str(Object? v, [String fallback = '']) => v is String ? v : fallback;
String? _strOrNull(Object? v) => v is String ? v : null;
Map<String, dynamic>? _map(Object? v) => v is Map ? Map<String, dynamic>.from(v) : null;

RoomStatus _status(Object? v) => RoomStatus.values.firstWhere((s) => s.name == v, orElse: () => RoomStatus.lobby);

class WordEntry {
  const WordEntry({required this.word, required this.meaning});

  final String word;
  final String meaning;

  static WordEntry? tryParse(Object? raw) {
    final m = _map(raw);
    if (m == null) return null;
    return WordEntry(word: _str(m['word']), meaning: _str(m['meaning']));
  }
}

/// Зураасны нэг хэсэг. points = [x0,y0,x1,y1,...] — 0..1 (самбарын 800×600 өргөн/өндөрт харьцуулсан).
/// Ижил id-тай op дараалан ирвэл нэг зураасны үргэлжлэл (цэгүүдийг залгана).
class DrawOp {
  DrawOp({required this.id, required this.tool, required this.color, required this.size, required this.points});

  final String id;
  final DrawTool tool;

  /// '#rrggbb'
  final String color;

  /// 800 өргөнтэй самбарын пикселээр
  final int size;
  final List<double> points;

  DrawOp copy() => DrawOp(id: id, tool: tool, color: color, size: size, points: [...points]);

  Map<String, dynamic> toJson() => {'id': id, 'tool': tool.name, 'color': color, 'size': size, 'points': points};

  static DrawOp? tryParse(Object? raw) {
    final m = _map(raw);
    if (m == null) return null;
    final tool = DrawTool.values.where((t) => t.name == m['tool']).firstOrNull;
    final pts = m['points'];
    if (tool == null || pts is! List) return null;
    final points = <double>[];
    for (final v in pts) {
      if (v is! num) return null;
      points.add(v.toDouble());
    }
    return DrawOp(
      id: _str(m['id']),
      tool: tool,
      color: _str(m['color'], '#000000'),
      size: _int(m['size'], 6),
      points: points,
    );
  }
}

class RoomPlayer {
  const RoomPlayer({
    required this.userId,
    required this.name,
    required this.isHost,
    required this.score,
    required this.connected,
    required this.guessedAt,
    required this.turnPoints,
  });

  final String userId;
  final String name;
  final bool isHost;
  final int score;
  final bool connected;

  /// Энэ ээлжинд зөв таасан мөч (серверийн epoch мс)
  final int? guessedAt;
  final int turnPoints;

  bool get guessed => guessedAt != null;

  factory RoomPlayer.fromJson(Map<String, dynamic> j) => RoomPlayer(
        userId: _str(j['userId']),
        name: _str(j['name'], '—'),
        isHost: j['isHost'] == true,
        score: _int(j['score']),
        connected: j['connected'] != false,
        guessedAt: _intOrNull(j['guessedAt']),
        turnPoints: _int(j['turnPoints']),
      );
}

class RoomState {
  const RoomState({
    required this.code,
    required this.status,
    required this.hostUserId,
    required this.maxPlayers,
    required this.players,
    required this.round,
    required this.totalRounds,
    required this.turn,
    required this.totalTurns,
    required this.turnKey,
    required this.drawerUserId,
    required this.masked,
    required this.revealedWord,
    required this.chooseEndAt,
    required this.turnStartAt,
    required this.turnEndAt,
  });

  final String code;
  final RoomStatus status;
  final String hostUserId;
  final int maxPlayers;
  final List<RoomPlayer> players;
  final int round;
  final int totalRounds;
  final int turn;
  final int totalTurns;

  /// Ээлж бүрт нэмэгдэнэ — самбар цэвэрлэх түлхүүр
  final int turnKey;
  final String? drawerUserId;

  /// Таагчдад харагдах үг: нээгдсэн үсэг эсвэл "_"
  final String? masked;
  final WordEntry? revealedWord;
  final int? chooseEndAt;
  final int? turnStartAt;
  final int? turnEndAt;

  bool get inGame => status != RoomStatus.lobby && status != RoomStatus.finished;

  RoomPlayer? player(String? userId) => userId == null ? null : players.where((p) => p.userId == userId).firstOrNull;

  RoomPlayer? get drawer => player(drawerUserId);

  static RoomState? tryParse(Object? raw) {
    final j = _map(raw);
    if (j == null || j['code'] is! String) return null;
    final players = (j['players'] is List ? j['players'] as List : const [])
        .whereType<Map>()
        .map((p) => RoomPlayer.fromJson(Map<String, dynamic>.from(p)))
        .toList();
    return RoomState(
      code: _str(j['code']),
      status: _status(j['status']),
      hostUserId: _str(j['hostUserId']),
      maxPlayers: _int(j['maxPlayers'], 8),
      players: players,
      round: _int(j['round']),
      totalRounds: _int(j['totalRounds'], 3),
      turn: _int(j['turn']),
      totalTurns: _int(j['totalTurns']),
      turnKey: _int(j['turnKey']),
      drawerUserId: _strOrNull(j['drawerUserId']),
      masked: _strOrNull(j['masked']),
      revealedWord: WordEntry.tryParse(j['revealedWord']),
      chooseEndAt: _intOrNull(j['chooseEndAt']),
      turnStartAt: _intOrNull(j['turnStartAt']),
      turnEndAt: _intOrNull(j['turnEndAt']),
    );
  }
}

/// Зөвхөн зурж буй тоглогч руу ирнэ
class TurnSecret {
  const TurnSecret({required this.turnKey, required this.options, required this.word});

  final int turnKey;
  final List<WordEntry>? options;
  final WordEntry? word;

  static TurnSecret? tryParse(Object? raw) {
    final j = _map(raw);
    if (j == null) return null;
    final opts = j['options'];
    return TurnSecret(
      turnKey: _int(j['turnKey']),
      options: opts is List ? opts.map(WordEntry.tryParse).whereType<WordEntry>().toList() : null,
      word: WordEntry.tryParse(j['word']),
    );
  }
}

class GuessResult {
  const GuessResult({required this.correct, required this.points, required this.close});

  final bool correct;
  final int points;

  /// Буруу ч нэг үсгээр л зөрсөн
  final bool close;

  factory GuessResult.fromJson(Map<String, dynamic> j) =>
      GuessResult(correct: j['correct'] == true, points: _int(j['points']), close: j['close'] == true);
}

class OpenRoom {
  const OpenRoom({required this.code, required this.hostName, required this.playerCount, required this.maxPlayers});

  final String code;
  final String hostName;
  final int playerCount;
  final int maxPlayers;

  static List<OpenRoom> listFrom(Object? raw) => (raw is List ? raw : const [])
      .whereType<Map>()
      .map((m) => OpenRoom(
            code: _str(m['code']),
            hostName: _str(m['hostName'], '—'),
            playerCount: _int(m['playerCount']),
            maxPlayers: _int(m['maxPlayers'], 8),
          ))
      .toList();
}

enum FeedKind { guess, correct, system, close, mineCorrect }

/// Урсгалын мөр (вэб: guess-feed.tsx FeedItem)
class FeedItem {
  const FeedItem({required this.id, required this.kind, required this.name, required this.text, required this.mine});

  final String id;
  final FeedKind kind;
  final String? name;
  final String text;
  final bool mine;
}

enum ConnState { connecting, online, offline }

/// Ээлжийн дараагийн тип хүртэлх секунд (вэб: draw-guess-game.tsx nextHintIn)
int? nextHintIn(int? remaining) {
  if (remaining == null) return null;
  final elapsed = turnSeconds - remaining;
  final nextAt = (elapsed ~/ hintEverySeconds + 1) * hintEverySeconds;
  if (nextAt >= turnSeconds) return null;
  return nextAt - elapsed;
}

/// Өрөөний кодын оролт: том үсэг, A-Z0-9, 5 тэмдэгт (вэб: lobby input)
String sanitizeRoomCode(String raw) {
  final up = raw.toUpperCase().replaceAll(RegExp('[^A-Z0-9]'), '');
  return up.length > 5 ? up.substring(0, 5) : up;
}
