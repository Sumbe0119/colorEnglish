// Зураг таах — socket container (вэб: frontend/src/components/draw-guess/draw-guess-game.tsx).
// Өрөө үүсгэх / нэгдэх → lobby → ээлж бүрт нэг хүн 3 үгнээс сонгож зурна, бусад нь таана.
// Socket протокол, самбарын op buffer/replay, серверийн цагийн зөрүү, 250мс tick энд; дүрслэл нь draw_guess_screen.dart.
import 'dart:async';
import 'dart:math';

import 'package:flutter/services.dart';
import 'package:material_ui/material_ui.dart';

import '../core/game_socket.dart';
import '../core/games_api.dart';
import '../core/play_access.dart';
import 'draw_board.dart';
import 'draw_guess_models.dart';

class DrawGuessController extends ChangeNotifier {
  DrawGuessController({required this.socket, required this.access, required this.toast});

  final GameSocket socket;

  /// playAccessProvider(GameKind.drawGuess).notifier
  final PlayAccessController Function() access;
  final void Function(String message) toast;

  final board = BoardModel();
  final clock = ServerClock();

  /// 250мс tick — зөвхөн цаг харуулдаг хэсгүүд сонсоно
  final tick = ValueNotifier<int>(0);

  /// Graphics hooks: a player just guessed correctly (room:state diff) / the game finished
  void Function(RoomPlayer player)? onGuessed;
  VoidCallback? onFinished;

  ConnState conn = ConnState.connecting;
  String? connError;
  RoomState? room;
  List<OpenRoom> openRooms = const [];
  bool busy = false;
  List<FeedItem> feed = const [];

  /// Өрөөн дэх өөрийн id ("session:me")
  String userId = '';
  String myName = '';

  TurnSecret? _secret;
  int _turnKey = 0;
  int _feedSeq = 0;
  int _authFails = 0;
  bool _prevInMatch = false;
  Timer? _ticker;
  bool _disposed = false;

  /// Энэ ээлжийн нууц (turnKey таарсан)
  TurnSecret? get secret {
    final s = _secret, r = room;
    return s != null && r != null && s.turnKey == r.turnKey ? s : null;
  }

  RoomPlayer? get me => room?.player(userId);
  bool get isHost => room != null && room!.hostUserId == userId;
  bool get isDrawer => room != null && room!.drawerUserId == userId;
  bool get inGame => room?.inGame ?? false;

  bool get canGuess =>
      room?.status == RoomStatus.drawing && !isDrawer && !(me?.guessed ?? false) && conn == ConnState.online;

  /// Ээлжийн үлдсэн секунд (серверийн цагаар)
  int? get remaining {
    final end = room?.turnEndAt;
    return end == null ? null : max(0, ((end - clock.nowMs) / 1000).ceil());
  }

  /// Үг сонгох үлдсэн секунд
  int? get chooseRemaining {
    final end = room?.chooseEndAt;
    return end == null ? null : max(0, ((end - clock.nowMs) / 1000).ceil());
  }

  // ---------- Socket ----------

  void start() {
    final s = socket;
    s.on('connect', (_) {
      conn = ConnState.online;
      connError = null;
      _authFails = 0;
      _notify();
      // Сервер өмнөх өрөөнд автоматаар буцааж оруулдаг; өрөө устсан эсэхийг баталгаажуулна
      if (room != null) unawaited(_rejoin());
    });
    s.on('disconnect', (_) {
      conn = ConnState.offline;
      _notify();
    });
    s.on('connect_error', (err) {
      final msg = '$err';
      if (msg.contains('UNAUTHORIZED') && _authFails++ == 0) {
        // GameSocket token-оо шинэчлээд дахин оролдоно
        conn = ConnState.connecting;
      } else {
        conn = ConnState.offline;
        connError = msg.contains('UNAUTHORIZED')
            ? 'Нэвтрэлт баталгаажсангүй. Дахин нэвтэрнэ үү.'
            : 'Сервертэй холбогдож чадсангүй.';
      }
      _notify();
    });
    s.on('session:me', (data) {
      if (data is Map && data['userId'] is String) {
        userId = data['userId'] as String;
        myName = data['name'] as String? ?? '';
        _notify();
      }
    });
    s.on('room:state', (data) {
      if (data is! Map) return;
      final sn = data['serverNow'];
      if (sn is num) clock.sync(sn);
      final next = RoomState.tryParse(data['room']);
      if (next != null) _applyRoom(next);
    });
    s.on('room:closed', (_) {
      _secret = null;
      _applyRoom(null);
      toast('Өрөө хаагдлаа');
    });
    s.on('rooms:open', (data) {
      openRooms = OpenRoom.listFrom(data);
      _notify();
    });
    s.on('turn:secret', (data) {
      _secret = TurnSecret.tryParse(data);
      _notify();
    });
    s.on('feed:event', (data) {
      if (data is! Map) return;
      final kind = switch (data['kind']) {
        'correct' => FeedKind.correct,
        'system' => FeedKind.system,
        _ => FeedKind.guess,
      };
      final uid = data['userId'] as String?;
      // Өөрийн буруу таалтыг локал нэмсэн
      if (kind == FeedKind.guess && uid == userId) return;
      _pushFeed(kind, data['name'] as String?, data['text'] as String? ?? '', mine: uid == userId);
      if (kind == FeedKind.correct && uid != userId) HapticFeedback.selectionClick();
    });
    // Тоглоом эхлэхэд өдрийн эрх дууссан тул сервер өрөөнөөс гаргасан
    s.on('play:limit', (data) {
      final m = data is Map ? data : const {};
      _secret = null;
      _applyRoom(null);
      access().markExhausted(PlayAllowance.tryParse(m['allowance']));
      toast((m['message'] as String?)?.isNotEmpty == true ? m['message'] as String : 'Өнөөдрийн тоглолт дууслаа');
    });
    s.on('draw:op', (data) {
      final op = DrawOp.tryParse(data);
      if (op != null) board.apply(op);
    });
    s.on('draw:undo', (data) {
      if (data is Map && data['id'] is String) board.removeId(data['id'] as String);
    });
    s.on('draw:clear', (_) => board.clear());
    s.on('draw:sync', (data) {
      if (data is! Map) return;
      final raw = data['ops'];
      board.replay((raw is List ? raw : const []).map(DrawOp.tryParse).whereType<DrawOp>().toList());
    });
    s.connect();
  }

  /// Шинэ ээлж → самбар цэвэрлэх, системийн мэдээ; тоглолтын эрхийг ажиглах (вэб: useOnlineMatchGate)
  void _applyRoom(RoomState? next) {
    final prev = room;
    room = next;
    if (prev != null && next != null && prev.turnKey == next.turnKey && next.status != RoomStatus.lobby) {
      for (final p in next.players) {
        if (p.guessed && !(prev.player(p.userId)?.guessed ?? true)) onGuessed?.call(p);
      }
    }
    if (next == null) {
      _turnKey = 0;
      feed = const [];
      board.clear();
    } else if (next.status == RoomStatus.lobby) {
      _turnKey = 0;
    } else if (next.turnKey != _turnKey) {
      _turnKey = next.turnKey;
      board.clear();
      final drawer = next.drawer;
      if (next.status == RoomStatus.choosing && drawer != null) {
        final mine = drawer.userId == userId;
        _pushFeed(FeedKind.system, null, 'Ээлж ${next.turn}/${next.totalTurns} · ${mine ? 'Та' : drawer.name} зурна',
            mine: false, notify: false);
        if (mine) HapticFeedback.heavyImpact();
      }
    }

    final inMatch = next?.inGame ?? false;
    if (inMatch && !_prevInMatch) {
      // Тоглолтыг сервер бүртгэсэн — үлдсэн зүрхийг шинэчилнэ
      unawaited(access().begin(record: false));
    }
    if (next?.status == RoomStatus.finished && _prevInMatch) {
      HapticFeedback.heavyImpact();
      onFinished?.call();
    }
    _prevInMatch = inMatch;
    // Эрх дууссан хүн lobby-д үлдвэл эзэн эхлүүлэхэд сервер гаргана — хүлээлгүй гарна
    if (next?.status == RoomStatus.lobby && access().blocked) unawaited(leaveRoom());

    if (inMatch) {
      _ticker ??= Timer.periodic(const Duration(milliseconds: 250), (_) => tick.value++);
    } else {
      _ticker?.cancel();
      _ticker = null;
    }
    _notify();
  }

  void _pushFeed(FeedKind kind, String? name, String text, {required bool mine, bool notify = true}) {
    final next = [...feed, FeedItem(id: 'l-${++_feedSeq}', kind: kind, name: name, text: text, mine: mine)];
    feed = next.length > maxFeed ? next.sublist(next.length - maxFeed) : next;
    if (notify) _notify();
  }

  Future<void> _rejoin() async {
    final code = room?.code;
    if (code == null) return;
    final ack = await socket.emitAck('room:join', {'code': code});
    if (_disposed || room?.code != code) return;
    if (ack.ok) {
      final r = RoomState.tryParse(ack.data);
      if (r != null) _applyRoom(r);
      return;
    }
    if (ack.code == 'TIMEOUT') return;
    if (ack.code == dailyPlayLimit) access().markExhausted(ack.allowance);
    _secret = null;
    _applyRoom(null);
    toast(ack.code == 'NOT_FOUND' ? 'Өрөө хаагдлаа' : ack.message ?? 'Өрөө хаагдлаа');
  }

  Future<Ack?> _call(String event, [Map<String, dynamic>? payload]) async {
    if (!socket.connected) {
      toast('Сервертэй холбогдоогүй байна');
      return null;
    }
    busy = true;
    _notify();
    try {
      final ack = await socket.emitAck(event, payload);
      if (_disposed) return null;
      if (!ack.ok) {
        // Өдрийн лимит — эрхийг шинэчилнэ, GamePlayBlocker тайлбарлана
        if (ack.code == dailyPlayLimit) {
          access().markExhausted(ack.allowance);
        } else {
          toast(ack.message ?? 'Алдаа гарлаа');
        }
        return null;
      }
      return ack;
    } finally {
      busy = false;
      _notify();
    }
  }

  // ---------- Үйлдлүүд ----------

  /// Өрөөнд орохын өмнө эрхийг шалгана (тоглолтыг сервер тоглоом эхлэхэд бүртгэнэ)
  Future<bool> _canEnter() async {
    busy = true;
    _notify();
    try {
      return await access().begin(record: false);
    } finally {
      busy = false;
      _notify();
    }
  }

  Future<void> createRoom() async {
    if (busy || !await _canEnter() || _disposed) return;
    final ack = await _call('room:create');
    final r = ack == null ? null : RoomState.tryParse(ack.data);
    if (r != null) _applyRoom(r);
  }

  Future<void> joinRoom(String raw) async {
    final code = raw.trim().toUpperCase();
    if (code.length < 4) {
      toast('Өрөөний кодоо оруулна уу');
      return;
    }
    if (busy || !await _canEnter() || _disposed) return;
    final ack = await _call('room:join', {'code': code});
    final r = ack == null ? null : RoomState.tryParse(ack.data);
    if (r != null) _applyRoom(r);
  }

  Future<void> leaveRoom() async {
    await _call('room:leave');
    if (_disposed) return;
    _secret = null;
    _applyRoom(null);
  }

  /// Гарах үед (дэлгэц хаагдахад) хариу хүлээлгүй
  void leaveQuietly() {
    if (room != null && socket.connected) socket.emit('room:leave');
  }

  Future<void> startGame() async {
    // Эзний эрх дууссан бол өрөөнөөс гарна — GamePlayBlocker гарна (сервер ч мөн адил шалгана)
    if (!await access().begin(record: false)) {
      await leaveRoom();
      return;
    }
    await _call('room:start');
  }

  Future<void> again() => _call('room:again');

  Future<void> chooseWord(int index) async {
    HapticFeedback.selectionClick();
    await _call('turn:choose', {'index': index});
  }

  Future<void> refreshRooms() async {
    if (!socket.connected) return;
    final ack = await socket.emitAck('rooms:list');
    if (_disposed || !ack.ok) return;
    openRooms = OpenRoom.listFrom(ack.data);
    _notify();
  }

  void reconnect() {
    conn = ConnState.connecting;
    connError = null;
    _notify();
    socket.connect();
  }

  /// Таах. Урсгалд өөрийн таалт / ойрхон / зөв таасан мөрийг нэмнэ.
  Future<GuessResult?> guess(String text) async {
    if (!socket.connected) {
      toast('Сервертэй холбогдоогүй байна');
      return null;
    }
    final ack = await socket.emitAck('turn:guess', {'text': text});
    if (_disposed) return null;
    if (!ack.ok) {
      toast(ack.message ?? 'Алдаа гарлаа');
      return null;
    }
    final res = GuessResult.fromJson(ack.map);
    if (res.correct) {
      HapticFeedback.heavyImpact();
      _pushFeed(FeedKind.mineCorrect, null, 'Зөв таалаа! +${res.points} оноо', mine: true);
    } else {
      HapticFeedback.lightImpact();
      _pushFeed(FeedKind.guess, me?.name ?? 'Та', text.toLowerCase().trim(), mine: true, notify: !res.close);
      if (res.close) _pushFeed(FeedKind.close, null, 'Ойрхон байна! Нэг үсгээр зөрж байна.', mine: true);
    }
    return res;
  }

  // ---------- Зурах (ack-гүй) ----------

  void sendOp(DrawOp op) {
    if (socket.connected) socket.emit('draw:op', {'op': op.toJson()});
  }

  void undo() {
    if (!isDrawer || board.popLast() == null) return;
    HapticFeedback.selectionClick();
    socket.emit('draw:undo');
  }

  void clearBoard() {
    if (!isDrawer) return;
    board.clear();
    HapticFeedback.mediumImpact();
    socket.emit('draw:clear');
  }

  void _notify() {
    if (!_disposed) notifyListeners();
  }

  @override
  void dispose() {
    _disposed = true;
    _ticker?.cancel();
    socket.dispose();
    board.dispose();
    tick.dispose();
    super.dispose();
  }
}
