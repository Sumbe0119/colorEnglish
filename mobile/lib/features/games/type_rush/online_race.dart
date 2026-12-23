import 'dart:async';
import 'dart:math';

import 'package:flutter/scheduler.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:material_ui/material_ui.dart';

import '../../../core/theme/app_colors.dart';
import '../../../core/theme/app_theme.dart';
import '../../../core/widgets/chunky_button.dart';
import '../../../core/widgets/chunky_card.dart';
import '../../../core/widgets/common.dart';
import '../../auth/auth_controller.dart';
import '../core/art/art.dart';
import '../core/game_socket.dart';
import '../core/game_widgets.dart';
import '../core/games_api.dart';
import '../core/play_access.dart';
import 'race_scene.dart';
import 'type_rush_data.dart';
import 'type_rush_logic.dart';
import 'type_rush_widgets.dart';

/// Онлайн горим (вэб: components/type-rush/online-race.tsx): өрөө үүсгэх / кодоор эсвэл жагсаалтаас нэгдэх,
/// 5 хүртэл тоглогч, хоосон замд бот. Серверийн цагаар зэрэг эхэлж, бусдын явцыг socket-оор аваад гөлгөр хөдөлгөнө.
/// Socket протокол (үйл явдал, payload) backend/src/type-rush/type-rush.gateway.ts-тэй яг ижил.
class OnlineRace extends ConsumerStatefulWidget {
  const OnlineRace({super.key, required this.content, required this.onMode});

  final TypeRushContent content;
  final ValueChanged<RaceMode> onMode;

  @override
  ConsumerState<OnlineRace> createState() => _OnlineRaceState();
}

enum _Conn { connecting, online, reconnecting, offline }

const _progressEmitMs = 80;
const _resultsDelayMs = 1500;

class _OnlineRaceState extends ConsumerState<OnlineRace> with SingleTickerProviderStateMixin {
  late final Ticker _ticker = createTicker(_onTick);
  final _mono = Stopwatch()..start();
  final _clock = ServerClock();
  late final RaceProgress _progress = RaceProgress(widget.content.lanes);
  final _hud = RaceHud();
  final _engine = TypingEngine();
  final _input = TextEditingController();
  final _focus = FocusNode();
  final _joinCode = TextEditingController();
  final List<Timer> _timers = [];

  GameSocket? _socket;
  _Conn _conn = _Conn.connecting;
  String? _connError;
  bool _everConnected = false;
  RoomState? _room;
  List<OpenRoomSummary> _openRooms = const [];
  String _createLevel = 'A1';
  bool _busy = false;

  /// Өрөөн дэх өөрийн id — серверийн "session:me"-ээр баталгаажна
  String _userId = '';

  // Уралдааны локал төлөв
  String _raceKey = '';
  double _localStartEpoch = 0;
  bool _goReached = false;
  double? _localFinishMs;
  bool _resultsReady = false;
  bool _showResults = false;
  String? _countStep;
  final Map<String, double> _targets = {};
  final Map<String, double> _display = {};
  final Set<String> _arrived = {};
  double _lastEmit = 0;
  double _lastWpmAt = 0;
  int _correct = 0;
  bool _prevInMatch = false;
  int _errorTick = 0;
  int _wordTick = 0;
  String? _burst;

  TypeRushContent get _c => widget.content;
  double get _now => _mono.elapsedMicroseconds / 1000;
  double get _epochNow => DateTime.now().microsecondsSinceEpoch / 1000;
  PlayAccessController get _play => ref.read(playAccessProvider(GameKind.typeRush).notifier);

  RoomPlayer? get _me => _room?.players.where((p) => p.userId == _userId).firstOrNull;
  int? get _myLane => _me?.lane;
  bool get _isHost => _room != null && _room!.hostUserId == _userId;
  String get _text => _room?.text ?? '';
  bool get _inRace => _room != null && _room!.inRace;
  double? get _myFinishMs => _localFinishMs ?? _me?.finishMs;
  bool get _canType => _inRace && _myLane != null && _myFinishMs == null && _room!.status != 'finished';

  @override
  void initState() {
    super.initState();
    _userId = ref.read(authControllerProvider).user?.id ?? '';
    _connect();
  }

  @override
  void dispose() {
    _cancelTimers();
    _ticker.dispose();
    _socket?.dispose();
    _socket = null;
    _progress.dispose();
    _hud.dispose();
    _input.dispose();
    _focus.dispose();
    _joinCode.dispose();
    super.dispose();
  }

  void _cancelTimers() {
    for (final t in _timers) {
      t.cancel();
    }
    _timers.clear();
  }

  void _after(int ms, VoidCallback fn) => _timers.add(Timer(Duration(milliseconds: ms), () {
        if (mounted) fn();
      }));

  void _set(VoidCallback fn) {
    if (mounted) setState(fn);
  }

  void _snack(String msg) {
    if (mounted) showRaceSnack(context, msg);
  }

  /// TextField дараагийн кадрт мод руу орсны дараа фокуслана
  void _requestFocus() => WidgetsBinding.instance.addPostFrameCallback((_) {
        if (mounted) _focus.requestFocus();
      });

  void _syncInput(String text) =>
      _input.value = TextEditingValue(text: text, selection: TextSelection.collapsed(offset: text.length));

  // ---------- Socket ----------

  void _connect() {
    final s = ref.read(gameSocketFactoryProvider).create('/type-rush');
    _socket = s;

    s.on('connect', (_) {
      final reconnected = _everConnected;
      _everConnected = true;
      _set(() {
        _conn = _Conn.online;
        _connError = null;
      });
      // Сүлжээ тасарч дахин холбогдсон — өрөөндөө буцаж орно
      if (reconnected && _room != null) _rejoin();
    });
    s.on('disconnect', (reason) {
      // Сервер өөрөө салгасан бол автоматаар дахин холбогдохгүй
      _set(() => _conn = '$reason' == 'io server disconnect' ? _Conn.offline : _Conn.reconnecting);
    });
    s.on('connect_error', (err) {
      final msg = '$err';
      _set(() {
        if (msg.contains('UNAUTHORIZED')) {
          _conn = _Conn.offline;
          _connError = 'Нэвтрэлт баталгаажсангүй. Дахин нэвтэрнэ үү.';
        } else {
          _conn = _everConnected ? _Conn.reconnecting : _Conn.connecting;
          _connError = 'Сервертэй холбогдож чадсангүй.';
        }
      });
    });
    s.raw.io.on('reconnect_failed', (_) => _set(() {
          _conn = _Conn.offline;
          _connError = 'Сервертэй холбогдож чадсангүй.';
        }));

    s.on('session:me', (data) {
      if (data is Map && data['userId'] is String) _set(() => _userId = data['userId'] as String);
    });
    s.on('room:state', (data) {
      if (data is! Map) return;
      final serverNow = data['serverNow'];
      if (serverNow is num) _clock.sync(serverNow);
      final room = RoomState.tryParse(data['room']);
      if (room != null) _set(() => _applyRoom(room));
    });
    s.on('room:closed', (_) {
      if (_room == null) return;
      _set(() => _applyRoom(null));
      _snack('Өрөө хаагдлаа');
    });
    s.on('rooms:open', (data) => _set(() => _openRooms = OpenRoomSummary.parseList(data)));
    s.on('race:positions', (data) {
      if (data is! Map) return;
      final uid = data['userId'];
      final p = data['progress'];
      if (uid is! String || p is! num) return;
      if (p > (_targets[uid] ?? 0)) _targets[uid] = p.toDouble();
    });
    // Уралдаан эхлэхэд өдрийн эрх дууссан тул сервер өрөөнөөс гаргасан
    s.on('play:limit', (data) {
      final m = data is Map ? data : const {};
      _set(() => _applyRoom(null));
      _snack((m['message'] as String?)?.isNotEmpty == true ? m['message'] as String : 'Өнөөдрийн тоглолт дууслаа');
      _play.markExhausted(PlayAllowance.tryParse(m['allowance']));
    });

    s.connect();
  }

  void _reconnect() {
    _set(() {
      _conn = _Conn.connecting;
      _connError = null;
    });
    _socket?.connect();
  }

  Future<void> _rejoin() async {
    final s = _socket;
    final code = _room?.code;
    if (s == null || code == null) return;
    final ack = await s.emitAck('room:join', {'code': code});
    if (!mounted) return;
    if (ack.ok) {
      final room = RoomState.tryParse(ack.data);
      setState(() => _applyRoom(room));
      // Тасарсан үед бариа хүрсэн бол одоо илгээнэ
      final me = _me;
      if (room != null && room.status == 'racing' && me != null && me.finishMs == null) {
        if (_localFinishMs != null) {
          s.emitAck('race:finish', {'ms': _localFinishMs});
        } else if (_text.isNotEmpty) {
          s.emit('race:progress', {'progress': _correct / _text.length});
        }
      }
      return;
    }
    setState(() => _applyRoom(null));
    if (ack.code == dailyPlayLimit) {
      _play.markExhausted(ack.allowance);
    } else {
      _snack(ack.code == 'IN_PROGRESS' ? 'Холболт тасарсан тул уралдаанаас гарлаа' : (ack.message ?? 'Өрөө хаагдлаа'));
    }
  }

  /// emit + ack. Алдаа бол мэдэгдэл (өдрийн лимит бол блоклогч), амжилттай бол ack.
  Future<Ack?> _call(String event, [Map<String, dynamic>? payload]) async {
    final s = _socket;
    if (s == null || !s.connected) {
      _snack('Сервертэй холбогдоогүй байна');
      return null;
    }
    _set(() => _busy = true);
    try {
      final ack = await s.emitAck(event, payload);
      if (!mounted) return null;
      if (!ack.ok) {
        if (ack.code == dailyPlayLimit) {
          _play.markExhausted(ack.allowance);
        } else {
          _snack(ack.message ?? 'Алдаа гарлаа, дахин оролдоно уу');
        }
        return null;
      }
      return ack;
    } finally {
      _set(() => _busy = false);
    }
  }

  // ---------- Өрөөний төлөв ----------

  void _applyRoom(RoomState? next) {
    _room = next;

    if (next == null || next.status == 'lobby' || next.startAt == null) {
      if (_raceKey.isNotEmpty || _ticker.isActive) {
        _raceKey = '';
        _goReached = false;
        _localFinishMs = null;
        _resultsReady = false;
        _showResults = false;
        _countStep = null;
        _cancelTimers();
        _ticker.stop();
        _progress.resetAll();
        _hud.reset();
        _focus.unfocus();
      }
    } else {
      final key = '${next.code}:${next.startAt}';
      if (key != _raceKey) {
        // Шинэ уралдаан — серверийн startAt-ыг локал цаг руу шилжүүлнэ
        _raceKey = key;
        final offset = _clock.nowMs - DateTime.now().millisecondsSinceEpoch;
        _localStartEpoch = (next.startAt! - offset).toDouble();
        _targets.clear();
        _display.clear();
        _arrived.clear();
        _correct = 0;
        _lastEmit = 0;
        _lastWpmAt = 0;
        _countStep = null;
        _localFinishMs = null;
        _goReached = false;
        _resultsReady = false;
        _showResults = false;
        _cancelTimers();
        _progress.resetAll();
        _hud.reset();
        _engine.reset(next.text ?? '', _now);
        _burst = null;
        _syncInput('');
        if (next.players.any((p) => p.userId == _userId && p.lane != null) && next.status != 'finished') {
          _requestFocus();
        }
        if (!_ticker.isActive) _ticker.start();
      }
    }

    // Тоглолт эхэлмэгц үлдсэн тоглолтыг (зүрх) шинэчилнэ — тоглолтыг сервер бүртгэсэн
    final inMatch = next?.status == 'countdown' || next?.status == 'racing';
    if (inMatch && !_prevInMatch) _play.begin(record: false);
    _prevInMatch = inMatch;

    if (next?.status == 'finished') {
      if (_localFinishMs == null || _resultsReady) {
        if (!_showResults) ref.invalidate(typeRushLeaderboardProvider);
        _showResults = true;
        _focus.unfocus();
      }
    }

    // Эрх дууссан хүн lobby-д буцаж ирвэл гарна (дараагийн эхлэлд сервер гаргах байсан)
    if (next?.status == 'lobby' && (ref.read(playAccessProvider(GameKind.typeRush)).value?.exhausted ?? false)) {
      Future.microtask(_leaveRoom);
    }
  }

  // ---------- Кадр ----------

  void _onTick(Duration _) {
    final r = _room;
    if (r == null || !r.inRace) {
      _ticker.stop();
      return;
    }
    final elapsed = _epochNow - _localStartEpoch;

    // Countdown → GO (серверийн startAt-д тааруулсан)
    if (!_goReached) {
      final remaining = -elapsed;
      if (remaining <= 0) {
        _engine.markStart(_now);
        _countStep = 'GO';
        _hud.setCountdown('GO');
        HapticFeedback.mediumImpact();
        _after(600, () => _hud.setCountdown(null));
        setState(() => _goReached = true);
        if (_canType) _requestFocus();
      } else {
        final step = '${(remaining / 1000).ceil().clamp(1, 3)}';
        if (step != _countStep) {
          _countStep = step;
          _hud.setCountdown(step);
          HapticFeedback.selectionClick();
        }
      }
    }

    if (elapsed >= 0) {
      final total = max(1, (r.text ?? '').length);
      if (_localFinishMs == null && r.status != 'finished') _hud.update(timerMs: elapsed);
      if (_localFinishMs == null && elapsed - _lastWpmAt > 250) {
        _lastWpmAt = elapsed;
        _hud.update(wpm: computeWpm(_correct, elapsed));
      }

      var arrived = false;
      for (final bot in r.bots) {
        final key = 'bot:${bot.lane}';
        if (_arrived.contains(key)) continue;
        if (elapsed >= bot.finishMs) {
          _progress.set(bot.lane, 1);
          _arrived.add(key);
          arrived = true;
          continue;
        }
        _progress.set(bot.lane, min(1, botCharsAt(bot.wpm, bot.delay, bot.phase, elapsed) / total));
      }

      for (final p in r.players) {
        if (p.userId == _userId || p.lane == null) continue;
        final target = [_targets[p.userId] ?? 0.0, p.progress, p.finishMs != null ? 1.0 : 0.0].reduce(max);
        var disp = _display[p.userId] ?? 0;
        disp += (target - disp) * 0.18;
        if ((target - disp).abs() < 0.002) disp = target;
        _display[p.userId] = disp;
        _progress.set(p.lane!, disp);
        if (disp >= 1 && !_arrived.contains(p.userId)) {
          _arrived.add(p.userId);
          arrived = true;
        }
      }
      _progress.commit();
      if (arrived) setState(() {});
    }
  }

  // ---------- Бичих ----------

  void _emitProgress(double p, {bool force = false}) {
    final s = _socket;
    if (s == null || !s.connected) return;
    final now = _now;
    if (!force && now - _lastEmit < _progressEmitMs) return;
    _lastEmit = now;
    s.emit('race:progress', {'progress': p});
  }

  void _onTyped(String value) {
    if (!_canType || !_goReached) {
      if (_input.text != _engine.typed) _syncInput(_engine.typed);
      return;
    }
    final step = _engine.input(value, _now);
    if (step == null) return;
    if (_input.text != _engine.typed) _syncInput(_engine.typed);
    _correct = step.correct;
    final p = step.total == 0 ? 0.0 : step.correct / step.total;
    final lane = _myLane;
    if (lane != null) {
      _progress
        ..set(lane, p)
        ..commit();
    }
    _emitProgress(p, force: step.wordCps != null);
    _hud.update(accuracy: _engine.accuracy);
    final cps = step.wordCps;
    if (step.newError) {
      HapticFeedback.mediumImpact();
      _errorTick++;
    } else if (cps != null) {
      HapticFeedback.selectionClick();
      if (lane != null) _progress.wordDone(lane, cps);
      _wordTick++;
      _burst = cps >= 3.5 ? '${jsRound(cps * 12)} WPM' : null;
    }
    setState(() {});
    if (step.finished) _onFinish();
  }

  /// Бариа хүрэх мөчид бусдаас хэд нь түрүүлснийг локалаар тооцно
  int _localRank(double ms) {
    final r = _room;
    if (r == null) return 1;
    var ahead = 0;
    for (final p in r.players) {
      if (p.userId != _userId && p.lane != null && p.finishMs != null && p.finishMs! < ms) ahead++;
    }
    for (final b in r.bots) {
      if (b.finishMs < ms) ahead++;
    }
    return 1 + ahead;
  }

  void _onFinish() {
    final ms = _epochNow - _localStartEpoch;
    final lane = _myLane;
    _hud.update(timerMs: ms, wpm: computeWpm(_text.length, ms));
    if (lane != null) {
      _progress
        ..set(lane, 1)
        ..commit();
    }
    _localRank(ms) == 1 ? HapticFeedback.heavyImpact() : HapticFeedback.mediumImpact();
    _focus.unfocus();
    setState(() => _localFinishMs = ms);
    _after(_resultsDelayMs, () {
      setState(() {
        _resultsReady = true;
        if (_room?.status == 'finished') _showResults = true;
      });
    });
    final s = _socket;
    if (s != null && s.connected) {
      s.emitAck('race:finish', {'ms': ms}).then((ack) {
        if (!ack.ok && mounted) _snack(ack.message ?? 'Алдаа гарлаа');
      });
    }
  }

  // ---------- Үйлдлүүд ----------

  Future<void> _createRoom() async {
    // Өрөөнд орохын өмнө эрхийг шалгана (тоглолтыг сервер уралдаан эхлэхэд бүртгэнэ)
    if (!await _play.begin(record: false)) return;
    final ack = await _call('room:create', {'level': _createLevel});
    if (ack != null) _set(() => _applyRoom(RoomState.tryParse(ack.data)));
  }

  Future<void> _joinRoom(String raw) async {
    final code = raw.trim().toUpperCase();
    if (code.length < 4) {
      _snack('Өрөөний кодоо оруулна уу');
      return;
    }
    if (!await _play.begin(record: false)) return;
    final ack = await _call('room:join', {'code': code});
    if (ack != null) {
      FocusManager.instance.primaryFocus?.unfocus();
      _set(() => _applyRoom(RoomState.tryParse(ack.data)));
    }
  }

  bool _leaving = false;

  void _leaveRoom() {
    // lobby-д олон room:state ирэхэд давхар гаргахгүй
    if (_leaving) return;
    _leaving = true;
    _call('room:leave').then((_) => _set(() => _applyRoom(null))).whenComplete(() => _leaving = false);
  }

  void _pickLane(int lane) => _call('room:pickLane', {'lane': lane});

  void _setLevel(String level) => _call('room:setLevel', {'level': level});

  Future<void> _startRace() async {
    final room = _room;
    if (room == null) return;
    // Эзний эрх дууссан бол өрөөнөөс гарна — блоклогч гарна (сервер ч мөн адил шалгана)
    if (!await _play.begin(record: false)) {
      _leaveRoom();
      return;
    }
    await _call('room:start', {'text': buildRaceText(_c, room.level)});
  }

  void _again() => _call('room:again');

  Future<void> _refreshRooms() async {
    final s = _socket;
    if (s == null || !s.connected) return;
    final ack = await s.emitAck('rooms:list');
    if (ack.ok) _set(() => _openRooms = OpenRoomSummary.parseList(ack.data));
  }

  void _copyCode() {
    final code = _room?.code;
    if (code == null) return;
    Clipboard.setData(ClipboardData(text: code)).then((_) => _snack('Код хуулагдлаа'), onError: (_) => _snack('Хуулж чадсангүй'));
  }

  Future<void> _onBack() async {
    final room = _room;
    if (room == null) {
      context.pop();
      return;
    }
    if (_canType) {
      final leave = await confirmLeaveRace(
        context,
        title: 'Өрөөнөөс гарах уу?',
        message: 'Уралдааны дундуур гарвал байраа алдана, бусад нь үргэлжлүүлнэ.',
      );
      if (!leave || !mounted) return;
    }
    _leaveRoom();
  }

  // ---------- Тооцоо ----------

  List<StandingRow> _standings() {
    final r = _room;
    if (r == null) return const [];
    final elapsedNow = _inRace ? _epochNow - _localStartEpoch : 0.0;
    final finished = r.status == 'finished';
    return [
      for (final p in r.players)
        if (p.lane != null)
          () {
            final mine = p.userId == _userId;
            final time = mine ? _myFinishMs : p.finishMs;
            return StandingRow(
              lane: p.lane!,
              name: p.name,
              isPlayer: mine,
              time: time,
              wpm: time != null ? computeWpm(_text.length, time) : null,
              tag: 'ТОГЛОГЧ',
              note: !p.connected ? 'салсан' : null,
              failed: finished && time == null,
            );
          }(),
      for (final b in r.bots)
        StandingRow(
          lane: b.lane,
          name: b.name,
          isPlayer: false,
          time: elapsedNow >= b.finishMs ? b.finishMs : null,
          wpm: b.wpm,
          tag: 'БОТ',
        ),
    ];
  }

  int _myRank(List<StandingRow> rows) {
    final mine = _myFinishMs;
    if (mine == null) return 1;
    return 1 + rows.where((s) => !s.isPlayer && s.time != null && s.time! < mine).length;
  }

  List<TrackLane> _lanes(List<StandingRow> rows) {
    final r = _room;
    final places = <int, int>{};
    if (r != null && r.inRace) {
      final sorted = sortStandings(rows);
      for (var i = 0; i < sorted.length; i++) {
        if (sorted[i].time != null) places[sorted[i].lane] = i + 1;
      }
    }
    return [
      for (var lane = 0; lane < _c.lanes; lane++)
        () {
          final human = r?.players.where((p) => p.lane == lane).firstOrNull;
          if (human != null) {
            final mine = human.userId == _userId;
            return TrackLane(
              name: human.name,
              tag: mine ? 'ТА' : 'ТОГЛОГЧ',
              isPlayer: mine,
              sub: !human.connected ? 'салсан' : (human.isHost ? 'эзэн' : null),
              place: places[lane],
            );
          }
          final bot = r?.bots.where((b) => b.lane == lane).firstOrNull;
          if (bot != null) return TrackLane(name: bot.name, tag: 'БОТ', sub: '${bot.wpm} wpm', place: places[lane]);
          if (r == null) return const TrackLane(name: 'Бот', tag: 'БОТ');
          return const TrackLane(name: 'хоосон', dim: true);
        }(),
    ];
  }

  // ---------- Дэлгэцүүд ----------

  @override
  Widget build(BuildContext context) {
    final access = ref.watch(playAccessProvider(GameKind.typeRush));
    final blocked = access.value?.exhausted ?? false;
    ref.listen(playAccessProvider(GameKind.typeRush), (prev, next) {
      if ((next.value?.exhausted ?? false) && _room?.status == 'lobby') _leaveRoom();
    });

    final room = _room;
    final String key;
    final Widget child;
    if (room == null) {
      key = blocked ? 'blocked' : 'rooms';
      child = blocked
          ? Column(
              children: [
                const GameTopBar(game: GameKind.typeRush),
                Expanded(child: GamePlayBlocker(game: GameKind.typeRush, allowance: access.value, onBack: () => context.pop())),
              ],
            )
          : _roomsView(context);
    } else if (room.status == 'lobby') {
      key = 'lobby';
      child = _lobbyView(context, room);
    } else if (_showResults) {
      key = 'results';
      child = _resultsView(context, room, blocked);
    } else {
      key = 'race';
      child = _raceView(context, room);
    }

    return PopScope(
      canPop: room == null,
      onPopInvokedWithResult: (didPop, _) {
        if (!didPop) _onBack();
      },
      child: AnimatedSwitcher(
        duration: const Duration(milliseconds: 200),
        child: KeyedSubtree(key: ValueKey(key), child: child),
      ),
    );
  }

  Widget _connBadge(AppColors c) {
    final (label, icon, color) = switch (_conn) {
      _Conn.online => ('Холбогдсон', Icons.wifi_rounded, c.success),
      _Conn.connecting => ('Холбогдож байна…', Icons.wifi_find_rounded, c.mist400),
      _Conn.reconnecting => ('Дахин холбогдож байна…', Icons.wifi_find_rounded, c.warning),
      _Conn.offline => ('Холболтгүй', Icons.wifi_off_rounded, c.danger),
    };
    return Pill(label: label, icon: icon, color: color);
  }

  Widget _roomsView(BuildContext context) {
    final c = context.colors;
    final online = _conn == _Conn.online;
    return Column(
      children: [
        const GameTopBar(game: GameKind.typeRush),
        Expanded(
          child: RefreshIndicator(
            onRefresh: _refreshRooms,
            child: ListView(
              physics: const AlwaysScrollableScrollPhysics(),
              padding: const EdgeInsets.fromLTRB(20, 8, 20, 24),
              children: [
                ModeSwitch(mode: RaceMode.online, onMode: widget.onMode),
                const SizedBox(height: 16),
                RobotCrew(cars: _c.cars),
                const SizedBox(height: 16),
                Text('ОНЛАЙН УРАЛДААН', textAlign: TextAlign.center, style: display(24, color: c.mist50).copyWith(letterSpacing: 1)),
                const SizedBox(height: 4),
                Text('5 хүртэл хүн нэг өрөөнд уралдана.', textAlign: TextAlign.center, style: body(15, color: c.mist300)),
                const SizedBox(height: 12),
                Wrap(
                  alignment: WrapAlignment.center,
                  crossAxisAlignment: WrapCrossAlignment.center,
                  spacing: 8,
                  runSpacing: 8,
                  children: [
                    _connBadge(c),
                    if (_conn == _Conn.offline)
                      TextButton.icon(
                        onPressed: _reconnect,
                        icon: Icon(Icons.refresh_rounded, size: 18, color: c.brand),
                        label: Text('Дахин холбогдох', style: body(13.5, bold: true, color: c.brand)),
                      ),
                  ],
                ),
                if (_connError != null && !online) ...[
                  const SizedBox(height: 6),
                  Text(_connError!, textAlign: TextAlign.center, style: body(13, color: c.danger)),
                ],
                const SizedBox(height: 18),
                ChunkyCard(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      const SectionLabel('Шинэ өрөө үүсгэх'),
                      Row(
                        children: [
                          for (var i = 0; i < _c.levels.length; i++) ...[
                            if (i > 0) const SizedBox(width: 8),
                            Expanded(
                              child: ChoicePill(
                                label: _c.levels[i].label,
                                active: _createLevel == _c.levels[i].code,
                                onTap: () => setState(() => _createLevel = _c.levels[i].code),
                              ),
                            ),
                          ],
                        ],
                      ),
                      const SizedBox(height: 14),
                      ChunkyButton(
                        label: 'Өрөө үүсгэх',
                        icon: Icons.add_rounded,
                        loading: _busy,
                        onPressed: online ? _createRoom : null,
                      ),
                    ],
                  ),
                ),
                const SizedBox(height: 14),
                ChunkyCard(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      const SectionLabel('Кодоор нэгдэх'),
                      Row(
                        children: [
                          Expanded(
                            child: TextField(
                              controller: _joinCode,
                              autocorrect: false,
                              enableSuggestions: false,
                              textCapitalization: TextCapitalization.characters,
                              textInputAction: TextInputAction.go,
                              inputFormatters: [_CodeFormatter()],
                              onSubmitted: (v) => _joinRoom(v),
                              style: display(20, color: c.mist50).copyWith(letterSpacing: 5),
                              decoration: const InputDecoration(hintText: 'ABC12', isDense: true),
                            ),
                          ),
                          const SizedBox(width: 10),
                          ChunkyButton(
                            label: 'Нэгдэх',
                            variant: ChunkyVariant.secondary,
                            expand: false,
                            onPressed: online && !_busy ? () => _joinRoom(_joinCode.text) : null,
                          ),
                        ],
                      ),
                    ],
                  ),
                ),
                const SizedBox(height: 14),
                ChunkyCard(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      SectionLabel(
                        'Нээлттэй өрөөнүүд',
                        trailing: InkWell(
                          borderRadius: BorderRadius.circular(8),
                          onTap: online ? _refreshRooms : null,
                          child: Padding(
                            padding: const EdgeInsets.all(4),
                            child: Row(
                              mainAxisSize: MainAxisSize.min,
                              children: [
                                Icon(Icons.refresh_rounded, size: 16, color: c.mist400),
                                const SizedBox(width: 4),
                                Text('Шинэчлэх', style: body(12.5, bold: true, color: c.mist400)),
                              ],
                            ),
                          ),
                        ),
                      ),
                      if (_openRooms.isEmpty)
                        Padding(
                          padding: const EdgeInsets.symmetric(vertical: 6),
                          child: Text('Нээлттэй өрөө алга.', style: body(14, color: c.mist500)),
                        )
                      else
                        for (var i = 0; i < _openRooms.length; i++) ...[
                          if (i > 0) Divider(height: 14, color: c.ink700),
                          _openRoomRow(c, _openRooms[i], online),
                        ],
                    ],
                  ),
                ),
              ],
            ),
          ),
        ),
      ],
    );
  }

  Widget _openRoomRow(AppColors c, OpenRoomSummary r, bool online) {
    return Row(
      children: [
        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(r.code, style: display(17, color: c.mist50).copyWith(letterSpacing: 3)),
              const SizedBox(height: 2),
              Text(
                '${r.hostName} · ${_c.levelLabel(r.level)} · ${r.playerCount}/${r.maxPlayers}',
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: body(12.5, color: c.mist400),
              ),
            ],
          ),
        ),
        const SizedBox(width: 10),
        ChunkyButton(
          label: 'Нэгдэх',
          compact: true,
          expand: false,
          onPressed: online && !_busy ? () => _joinRoom(r.code) : null,
        ),
      ],
    );
  }

  Widget _lobbyView(BuildContext context, RoomState room) {
    final c = context.colors;
    final host = room.players.where((p) => p.isHost).firstOrNull;
    final online = _conn == _Conn.online;
    return Column(
      children: [
        Padding(
          padding: const EdgeInsets.fromLTRB(4, 8, 16, 4),
          child: Row(
            children: [
              IconButton(
                tooltip: 'Өрөөнөөс гарах',
                onPressed: _onBack,
                icon: Icon(Icons.logout_rounded, color: c.mist400, size: 26),
              ),
              Expanded(child: Text('Өрөө', style: Theme.of(context).textTheme.titleLarge)),
              const PlaysLeftBadge(game: GameKind.typeRush),
            ],
          ),
        ),
        Expanded(
          child: ListView(
            padding: const EdgeInsets.fromLTRB(20, 4, 20, 24),
            children: [
              ChunkyCard(
                child: Column(
                  children: [
                    Text('ӨРӨӨНИЙ КОД', style: display(12, color: c.mist400).copyWith(letterSpacing: 1)),
                    const SizedBox(height: 4),
                    Row(
                      mainAxisAlignment: MainAxisAlignment.center,
                      children: [
                        Text(room.code, style: display(34, color: c.mist50).copyWith(letterSpacing: 8)),
                        IconButton(
                          tooltip: 'Код хуулах',
                          onPressed: _copyCode,
                          icon: Icon(Icons.copy_rounded, color: c.brand),
                        ),
                      ],
                    ),
                    const SizedBox(height: 8),
                    Wrap(
                      alignment: WrapAlignment.center,
                      spacing: 8,
                      runSpacing: 8,
                      children: [
                        Pill(label: _c.levelLabel(room.level), color: c.subject),
                        Pill(label: '${room.players.length}/${room.maxPlayers} тоглогч', icon: Icons.group_rounded),
                        _connBadge(c),
                      ],
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 18),
              RaceScene(cars: _c.cars, lanes: _lanes(const []), progress: _progress, hud: _hud, laneHeight: 26, bandHeight: 56),
              const SizedBox(height: 18),
              const SectionLabel('Машинаа сонго'),
              Row(
                children: [
                  for (var lane = 0; lane < _c.cars.length; lane++) ...[
                    if (lane > 0) const SizedBox(width: 6),
                    Expanded(
                      child: () {
                        final owner = room.players.where((p) => p.lane == lane).firstOrNull;
                        final mine = owner?.userId == _userId;
                        return CarTile(
                          car: _c.cars[lane],
                          selected: mine,
                          disabled: (owner != null && !mine) || _busy,
                          caption: owner == null ? 'бот' : (mine ? 'Та' : owner.name),
                          captionIcon: owner?.isHost == true ? Icons.workspace_premium_rounded : null,
                          onTap: mine ? null : () => _pickLane(lane),
                        );
                      }(),
                    ),
                  ],
                ],
              ),
              const SizedBox(height: 6),
              Text('Хоосон замд бот орно.', style: body(12.5, color: c.mist500)),
              const SizedBox(height: 18),
              const SectionLabel('Тоглогчид'),
              Wrap(
                spacing: 8,
                runSpacing: 8,
                children: [
                  for (final p in room.players)
                    Container(
                      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 7),
                      decoration: BoxDecoration(
                        color: c.ink800,
                        borderRadius: BorderRadius.circular(99),
                        border: Border.all(color: p.userId == _userId ? c.brand : c.ink600, width: 2),
                      ),
                      child: Row(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          if (p.lane != null) ...[
                            Container(
                              width: 10,
                              height: 10,
                              decoration: BoxDecoration(color: Color(_c.car(p.lane!).color), shape: BoxShape.circle),
                            ),
                            const SizedBox(width: 6),
                          ],
                          if (p.isHost) ...[
                            Icon(Icons.workspace_premium_rounded, size: 15, color: c.modifier),
                            const SizedBox(width: 3),
                          ],
                          Text(p.name, style: body(13.5, bold: true, color: c.mist100)),
                          if (p.userId == _userId) Text(' (та)', style: body(12.5, color: c.mist500)),
                        ],
                      ),
                    ),
                ],
              ),
              if (_isHost) ...[
                const SizedBox(height: 18),
                const SectionLabel('Түвшин'),
                Row(
                  children: [
                    for (var i = 0; i < _c.levels.length; i++) ...[
                      if (i > 0) const SizedBox(width: 8),
                      Expanded(
                        child: ChoicePill(
                          label: _c.levels[i].label,
                          active: room.level == _c.levels[i].code,
                          onTap: _busy ? null : () => _setLevel(_c.levels[i].code),
                        ),
                      ),
                    ],
                  ],
                ),
              ],
            ],
          ),
        ),
        BottomActions(
          children: [
            if (_isHost)
              ChunkyButton(
                label: 'Уралдаан эхлэх',
                icon: Icons.flag_rounded,
                loading: _busy,
                onPressed: online ? _startRace : null,
              )
            else
              Padding(
                padding: const EdgeInsets.symmetric(vertical: 8),
                child: Row(
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: [
                    SizedBox(width: 16, height: 16, child: CircularProgressIndicator(strokeWidth: 2, color: c.mist400)),
                    const SizedBox(width: 10),
                    Flexible(
                      child: Text(
                        'Өрөөний эзэн ${host?.name ?? ''} эхлүүлэхийг хүлээж байна…',
                        textAlign: TextAlign.center,
                        style: body(14, color: c.mist300),
                      ),
                    ),
                  ],
                ),
              ),
          ],
        ),
      ],
    );
  }

  Widget _raceView(BuildContext context, RoomState room) {
    final c = context.colors;
    final rows = _standings();
    final myFinish = _myFinishMs;
    final waitingOthers = myFinish != null && room.status != 'finished';
    return LayoutBuilder(
      builder: (context, cons) {
        final laneH = laneHeightFor(cons.maxHeight * 0.36, _c.lanes);
        return Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            RaceHudBar(
              hud: _hud,
              onClose: _onBack,
              closeIcon: Icons.logout_rounded,
              trailing: Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  Text(room.code, style: display(13, color: c.mist400).copyWith(letterSpacing: 2)),
                  const SizedBox(width: 6),
                  Icon(
                    _conn == _Conn.online ? Icons.wifi_rounded : Icons.wifi_off_rounded,
                    size: 18,
                    color: _conn == _Conn.online ? c.success : c.warning,
                  ),
                ],
              ),
            ),
            if (_conn != _Conn.online)
              Container(
                margin: const EdgeInsets.fromLTRB(12, 0, 12, 6),
                padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
                decoration: BoxDecoration(
                  color: c.warning.withValues(alpha: 0.12),
                  borderRadius: BorderRadius.circular(12),
                  border: Border.all(color: c.warning.withValues(alpha: 0.4), width: 1.5),
                ),
                child: Row(
                  children: [
                    Icon(Icons.wifi_off_rounded, size: 18, color: c.warning),
                    const SizedBox(width: 8),
                    Expanded(
                      child: Text(
                        _conn == _Conn.offline ? 'Холболт тасарлаа.' : 'Холболт тасарлаа — дахин холбогдож байна…',
                        style: body(13, bold: true, color: c.warning),
                      ),
                    ),
                    if (_conn == _Conn.offline)
                      TextButton(onPressed: _reconnect, child: Text('Дахин холбогдох', style: body(13, bold: true, color: c.brand))),
                  ],
                ),
              ),
            Padding(
              padding: const EdgeInsets.fromLTRB(12, 4, 12, 8),
              child: RaceScene(
                cars: _c.cars,
                lanes: _lanes(rows),
                progress: _progress,
                hud: _hud,
                laneHeight: laneH,
                running: _goReached && room.status != 'finished',
                onTap: () => _canType ? _requestFocus() : null,
              ),
            ),
            Expanded(
              child: Padding(
                padding: const EdgeInsets.fromLTRB(12, 0, 12, 4),
                child: _myLane == null
                    ? _infoBox(c, 'Та энэ уралдаанд оролцоогүй байна. Дараагийн уралдаанд машинаа сонгоорой.')
                    : _canType
                        ? TypingPanel(
                            text: _text,
                            typed: _engine.typed,
                            active: _goReached,
                            controller: _input,
                            focusNode: _focus,
                            onChanged: _onTyped,
                            errorTick: _errorTick,
                            wordTick: _wordTick,
                            burst: _burst,
                          )
                        : _finishedBox(c, rows, waitingOthers),
              ),
            ),
          ],
        );
      },
    );
  }

  Widget _infoBox(AppColors c, String text) => Align(
        alignment: Alignment.topCenter,
        child: Container(
          width: double.infinity,
          padding: const EdgeInsets.all(16),
          decoration: BoxDecoration(
            color: c.ink800,
            borderRadius: BorderRadius.circular(16),
            border: Border.all(color: c.ink700, width: 2),
          ),
          child: Text(text, style: body(14.5, color: c.mist300)),
        ),
      );

  /// Бариа хүрсэн / уралдаан дууссан — бусдыг хүлээх хайрцаг
  Widget _finishedBox(AppColors c, List<StandingRow> rows, bool waitingOthers) {
    final myFinish = _myFinishMs;
    final rank = _myRank(rows);
    return SingleChildScrollView(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Container(
            padding: const EdgeInsets.all(16),
            decoration: BoxDecoration(
              color: Color.alphaBlend(c.success.withValues(alpha: 0.10), c.ink800),
              borderRadius: BorderRadius.circular(18),
              border: Border.all(color: c.success.withValues(alpha: 0.5), width: 2),
            ),
            child: Column(
              children: [
                if (myFinish != null) ...[
                  PopIn(
                    child: Robot(
                      size: 64,
                      mood: rank == 1 ? RobotMood.jump : RobotMood.happy,
                      body: Color(_c.car(_myLane ?? 0).color),
                      antenna: RobotPalette.modifier,
                    ),
                  ),
                  Text('$rank-р байр', style: display(24, color: rank == 1 ? c.modifier : c.success)),
                  const SizedBox(height: 4),
                  Text(
                    '${formatSeconds(myFinish)} сек · ${computeWpm(_text.length, myFinish)} WPM',
                    style: display(16, weight: FontWeight.w700, color: c.mist100),
                  ),
                ] else
                  Text('Уралдаан дууслаа', style: display(22, color: c.mist50)),
                if (waitingOthers) ...[
                  const SizedBox(height: 8),
                  Text('Бусад тоглогч бариа хүрэхийг хүлээж байна…', textAlign: TextAlign.center, style: body(13.5, color: c.mist400)),
                ],
              ],
            ),
          ),
          const SizedBox(height: 12),
          ChunkyButton(
            label: 'Үр дүн харах',
            variant: ChunkyVariant.secondary,
            icon: Icons.leaderboard_rounded,
            onPressed: () => setState(() => _showResults = true),
          ),
        ],
      ),
    );
  }

  Widget _resultsView(BuildContext context, RoomState room, bool blocked) {
    final c = context.colors;
    final rows = _standings();
    final rank = _myRank(rows);
    final myFinish = _myFinishMs;
    final finished = room.status == 'finished';
    final doneNote = blocked
        ? 'Өнөөдрийн тоглолт тань дууслаа.'
        : (_isHost ? 'Бүгд дууслаа. Дахин эхлүүлж болно.' : 'Өрөөний эзэн дахин эхлүүлэхийг хүлээж байна.');
    final accuracy = _engine.accuracy;
    final accColor = accuracy >= 95 ? c.success : (accuracy >= 85 ? c.modifier : c.danger);
    final name = ref.read(authControllerProvider).user?.displayName ?? '';

    final actions = <Widget>[
      if (_isHost && !blocked)
        ChunkyButton(
          label: 'Дахин уралдах',
          icon: Icons.replay_rounded,
          loading: _busy,
          onPressed: finished && _conn == _Conn.online ? _again : null,
        ),
      if (!finished)
        ChunkyButton(
          label: 'Уралдааныг үзэх',
          variant: ChunkyVariant.secondary,
          onPressed: () => setState(() => _showResults = false),
        ),
      ChunkyButton(
        label: blocked ? 'Цааш' : 'Өрөөнөөс гарах',
        icon: Icons.logout_rounded,
        variant: blocked ? ChunkyVariant.primary : ChunkyVariant.ghost,
        onPressed: _leaveRoom,
      ),
    ];
    final footnote = finished ? doneNote : 'Бусад тоглогч бариа хүрэхийг хүлээж байна…';
    final extra = <Widget>[
      // Онлайн уралдааны WPM-ийг сервер өөрөө leaderboard-д бүртгэнэ
      if (finished) ...[const SizedBox(height: 16), const CompactLeaderboard()],
    ];

    if (_myLane == null || myFinish == null) {
      return RaceResultsView(
        title: 'УРАЛДААН ДУУСЛАА',
        titleColor: c.mist50,
        subtitle: _myLane == null
            ? 'Та энэ уралдаанд оролцоогүй. Дараагийнхад машинаа сонгоорой.'
            : 'Та бариа хүрч амжсангүй.',
        stats: [
          if (_myLane != null) ...[
            (label: 'Тэмдэгт', value: '${_engine.correctLen}/${_text.length}', color: c.subject),
            (label: 'Нарийвчлал', value: '$accuracy%', color: accColor),
          ],
        ],
        standings: rows,
        cars: _c.cars,
        footnote: footnote,
        extra: extra,
        actions: actions,
      );
    }

    return RaceResultsView(
      celebrate: rank == 1,
      title: '$rank-Р БАЙР',
      titleColor: rank == 1 ? c.modifier : (rank == 3 ? c.verb : c.mist50),
      subtitle: rank == 1
          ? 'Баяр хүргэе${name.isNotEmpty ? ', $name' : ''}! Та бүгдээс түрүүлж бариа хүрлээ.'
          : '${formatSeconds(myFinish)} секундэд бариа хүрлээ.',
      stats: [
        (label: 'Секунд', value: formatSeconds(myFinish), color: c.verb),
        (label: 'WPM', value: '${computeWpm(_text.length, myFinish)}', color: c.brand),
        (label: 'Нарийвчлал', value: '$accuracy%', color: accColor),
        (label: 'Тэмдэгт', value: '${_text.length}', color: c.subject),
      ],
      standings: rows,
      cars: _c.cars,
      footnote: footnote,
      extra: extra,
      actions: actions,
    );
  }
}

/// Өрөөний код: A-Z0-9, том үсэг, ≤ 5
class _CodeFormatter extends TextInputFormatter {
  @override
  TextEditingValue formatEditUpdate(TextEditingValue oldValue, TextEditingValue newValue) {
    var t = newValue.text.toUpperCase().replaceAll(RegExp('[^A-Z0-9]'), '');
    if (t.length > 5) t = t.substring(0, 5);
    return TextEditingValue(text: t, selection: TextSelection.collapsed(offset: t.length));
  }
}
