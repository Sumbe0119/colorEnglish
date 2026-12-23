import 'dart:async';

import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:material_ui/material_ui.dart';
import 'package:socket_io_client/socket_io_client.dart' as io;

import '../../../core/providers.dart';
import '../../../core/theme/app_colors.dart';
import '../../../core/theme/app_theme.dart';
import '../../../core/widgets/chunky_button.dart';
import '../../../core/widgets/common.dart';
import '../../auth/auth_controller.dart';
import '../core/art/art.dart';
import '../core/game_socket.dart';
import '../core/game_widgets.dart';
import '../core/games_api.dart';
import '../core/play_access.dart';
import 'tug_data.dart';
import 'tug_logic.dart';
import 'tug_online_models.dart';
import 'tug_scene.dart';
import 'tug_widgets.dart';

enum _Conn { connecting, online, reconnecting, offline }

const _resultsDelayMs = 1600;
const _oppFeedbackMs = 900;

/// Онлайн горим: өрөө үүсгэх / кодоор эсвэл жагсаалтаас нэгдэх, яг 2 тоглогч (улаан vs цэнхэр).
/// Сервер эрх мэдэлтэй: хариултыг шалгаж олсны байрлалыг (pos) хөдөлгөнө; client нь "room:state"-ээр
/// байрлал, оноо, өрсөлдөгчийн асуулт / сонголтыг авч харуулна. Асуултын санг хост илгээнэ ("room:start").
/// Вэб: components/tug-of-war/online-tug.tsx · Backend: backend/src/tug-of-war (протокол өөрчлөхгүй).
class OnlineTug extends ConsumerStatefulWidget {
  const OnlineTug({super.key, required this.bank, required this.modeSwitch});

  final TugBank bank;
  final Widget modeSwitch;

  @override
  ConsumerState<OnlineTug> createState() => _OnlineTugState();
}

class _OnlineTugState extends ConsumerState<OnlineTug> {
  static const _kind = GameKind.tugOfWar;

  late final TugStorage _storage = TugStorage(ref.read(prefsProvider));
  late TugPrefs _create = _storage.loadPrefs();
  final _joinCtrl = TextEditingController();
  final _clock = ServerClock();
  final _confetti = ConfettiController();
  int _myRound = 0;

  GameSocket? _socket;
  final _ioSubs = <void Function()>[];
  _Conn _conn = _Conn.connecting;
  String? _connError;
  int _authErrors = 0;
  bool _wasDisconnected = false;
  bool _awaitRejoin = false;

  /// Өрөөн дэх өөрийн id — серверийн "session:me"-ээр баталгаажна
  late String _userId = ref.read(authControllerProvider).user?.id ?? '';
  RoomState? _room;
  List<OpenRoom> _openRooms = const [];
  bool _busy = false;

  // Тоглолтын локал төлөв
  int? _myQIndex;
  CardFeedback? _myFb;
  bool _locked = false;
  TugQuestion? _oppQ;
  CardFeedback? _oppFb;
  bool _showResults = false;
  int _lbKey = 0;
  String? _countdown;
  int _remainMs = 0;
  final _pulls = {Team.red: 0, Team.blue: 0};
  final _trips = {Team.red: 0, Team.blue: 0};

  String _gameKey = '';
  String _finishedKey = '';
  double _prevPos = 0;
  int? _prevOppIdx;
  int? _countStep;
  bool _goShown = false;
  int _lastUrgentSec = -1;
  bool _prevInMatch = false;
  Timer? _ticker;
  Timer? _oppTimer;
  Timer? _myTimer;
  Timer? _resultsTimer;
  Timer? _goTimer;

  PlayAccessController get _access => ref.read(playAccessProvider(_kind).notifier);
  bool get _blocked => ref.read(playAccessProvider(_kind)).value?.exhausted ?? false;

  @override
  void initState() {
    super.initState();
    _connect();
  }

  @override
  void dispose() {
    _disposeSocket();
    for (final t in [_ticker, _oppTimer, _myTimer, _resultsTimer, _goTimer]) {
      t?.cancel();
    }
    _joinCtrl.dispose();
    _confetti.dispose();
    super.dispose();
  }

  void _disposeSocket() {
    for (final off in _ioSubs) {
      off();
    }
    _ioSubs.clear();
    _socket?.dispose();
    _socket = null;
  }

  void _snack(String msg) {
    if (mounted) showTugSnack(context, msg);
  }

  // ───────────────────────── Socket ─────────────────────────

  void _connect() {
    _disposeSocket();
    final s = ref.read(gameSocketFactoryProvider).create('/tug-of-war');
    _socket = s;
    _authErrors = 0;

    s.on('connect', (_) {
      if (!mounted) return;
      setState(() {
        _conn = _Conn.online;
        _connError = null;
        _authErrors = 0;
      });
    });
    s.on('disconnect', (reason) {
      if (!mounted) return;
      _wasDisconnected = true;
      // Сервер өөрөө салгасан бол автоматаар дахин холбогдохгүй — "Дахин холбогдох" товч гарна
      final byServer = '$reason' == 'io server disconnect';
      setState(() {
        _conn = byServer ? _Conn.offline : _Conn.reconnecting;
        if (byServer) _connError = 'Сервертэй холболт салгагдлаа.';
      });
    });
    s.on('connect_error', (err) {
      if (!mounted) return;
      // UNAUTHORIZED-ийн эхнийх нь GameSocket refresh хийгээд дахин холбогдоно
      if ('$err'.contains('UNAUTHORIZED')) {
        _authErrors++;
        if (_authErrors < 2) return;
        setState(() {
          _conn = _Conn.offline;
          _connError = 'Нэвтрэлт баталгаажсангүй. Дахин нэвтэрнэ үү.';
        });
        return;
      }
      setState(() {
        _conn = _Conn.offline;
        _connError = 'Сервертэй холбогдож чадсангүй.';
      });
    });
    _ioSubs.add(s.raw.onReconnectAttempt((_) {
      if (mounted && _conn != _Conn.online) setState(() => _conn = _Conn.reconnecting);
    }));
    _ioSubs.add(s.raw.onReconnectFailed((_) {
      if (!mounted) return;
      setState(() {
        _conn = _Conn.offline;
        _connError = 'Сервертэй холбогдож чадсангүй.';
      });
    }));

    s.on('session:me', (data) {
      if (!mounted || data is! Map) return;
      final id = data['userId'] as String?;
      if (id != null && id.isNotEmpty) _userId = id;
      // Дахин холбогдлоо: сервер өрөөнд маань буцааж оруулбал "room:state" ирнэ, үгүй бол "rooms:open"-ийн дараа өөрсдөө нэгдэнэ
      _awaitRejoin = _wasDisconnected && _room != null;
      _wasDisconnected = false;
    });
    s.on('room:state', (data) {
      if (!mounted || data is! Map) return;
      final room = data['room'];
      if (room is! Map) return;
      final now = data['serverNow'];
      if (now is num) _clock.sync(now);
      _awaitRejoin = false;
      _applyRoom(RoomState.fromJson(Map<String, dynamic>.from(room)));
    });
    s.on('room:closed', (_) {
      if (!mounted) return;
      _applyRoom(null);
      _snack('Өрөө хаагдлаа');
    });
    s.on('rooms:open', (data) {
      if (!mounted) return;
      setState(() => _openRooms = OpenRoom.listFrom(data));
      if (_awaitRejoin) {
        _awaitRejoin = false;
        _rejoin();
      }
    });
    // Тоглолт эхлэхэд өдрийн эрх дууссан тул сервер өрөөнөөс гаргасан
    s.on('play:limit', (data) {
      if (!mounted) return;
      final m = data is Map ? data : const {};
      _applyRoom(null);
      _access.markExhausted(PlayAllowance.tryParse(m['allowance']));
      _snack((m['message'] as String?)?.isNotEmpty == true ? m['message'] as String : 'Өнөөдрийн тоглолт дууслаа');
    });

    _conn = _Conn.connecting;
    _connError = null;
    s.connect();
  }

  void _retry() {
    final s = _socket;
    if (s == null) return setState(_connect);
    setState(() {
      _conn = _Conn.connecting;
      _connError = null;
    });
    s.connect();
  }

  /// Холболт тасраад сэргэсэн ч сервер өрөөнд буцааж оруулаагүй — кодоор дахин нэгдэхийг оролдоно.
  Future<void> _rejoin() async {
    final s = _socket;
    final code = _room?.code;
    if (s == null || code == null) return;
    final ack = await s.emitAck('room:join', {'code': code});
    if (!mounted) return;
    if (ack.ok) {
      _applyRoom(RoomState.fromJson(ack.map));
      return;
    }
    if (ack.code == dailyPlayLimit) _access.markExhausted(ack.allowance);
    _applyRoom(null);
    _snack('Холболт тасарсан тул өрөөнөөс гарлаа');
  }

  Future<Ack?> _call(String event, [Map<String, dynamic>? payload]) async {
    final s = _socket;
    if (s == null || !s.connected) {
      _snack('Сервертэй холбогдоогүй байна');
      return null;
    }
    setState(() => _busy = true);
    try {
      final ack = await s.emitAck(event, payload);
      if (!mounted) return null;
      if (!ack.ok) {
        // Өдрийн лимит — эрхийг шинэчилнэ, GamePlayBlocker тайлбарлана
        if (ack.code == dailyPlayLimit) {
          _access.markExhausted(ack.allowance);
          if (_room?.status == RoomStatus.lobby) _applyRoom(null);
        } else {
          _snack(ack.message ?? 'Алдаа гарлаа');
        }
        return null;
      }
      return ack;
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  // ───────────────────────── Өрөөний төлөв ─────────────────────────

  void _applyRoom(RoomState? next) {
    setState(() {
      _room = next;
      _prepareGame(next);
      _trackPos(next);
      _trackOpponent(next);
    });
    _syncTicker(next);
    _handleFinish(next);
    _matchGate(next);
  }

  /// Шинэ тоглолт эхлэхэд локал төлөвийг бэлтгэнэ (setState дотор)
  void _prepareGame(RoomState? room) {
    if (room == null || room.status == RoomStatus.lobby || room.startAt == null) {
      _gameKey = '';
      _myQIndex = null;
      _myFb = null;
      _locked = false;
      _oppQ = null;
      _oppFb = null;
      _showResults = false;
      _prevOppIdx = null;
      _countStep = null;
      _goShown = false;
      _countdown = null;
      _myTimer?.cancel();
      _oppTimer?.cancel();
      _resultsTimer?.cancel();
      return;
    }
    final key = '${room.code}:${room.startAt}';
    if (_gameKey == key) return;
    _gameKey = key;
    _finishedKey = '';
    _prevPos = room.pos;
    _lastUrgentSec = -1;
    _countStep = null;
    _goShown = false;
    final mine = room.player(_userId);
    final other = room.opponentOf(_userId);
    _myQIndex = mine?.qIndex ?? 0;
    _myRound++;
    _myFb = null;
    _locked = false;
    _prevOppIdx = other?.qIndex;
    _oppQ = other == null ? null : room.questionAt(other.qIndex);
    _oppFb = null;
    _showResults = false;
    _remainMs = room.durationSec * 1000;
    _myTimer?.cancel();
    _oppTimer?.cancel();
  }

  /// Олсны байрлал (сервер) өөрчлөгдвөл татах анимаци
  void _trackPos(RoomState? room) {
    if (room == null || room.status == RoomStatus.lobby) return;
    if (room.pos != _prevPos) {
      final t = room.pos < _prevPos ? Team.red : Team.blue;
      _pulls[t] = _pulls[t]! + 1;
      _prevPos = room.pos;
    }
  }

  /// Өрсөлдөгчийн карт: хариултын дараа түр feedback харуулаад шинэ асуулт
  void _trackOpponent(RoomState? room) {
    if (room == null || room.questions == null || room.status == RoomStatus.lobby) return;
    final opp = room.opponentOf(_userId);
    if (opp == null) return;
    final prevIdx = _prevOppIdx;
    if (prevIdx == null) {
      _prevOppIdx = opp.qIndex;
      _oppQ = room.questionAt(opp.qIndex);
      _oppFb = null;
      return;
    }
    if (opp.qIndex == prevIdx) return;
    _prevOppIdx = opp.qIndex;
    final prevQ = room.questionAt(prevIdx);
    _oppQ = prevQ;
    _oppFb = opp.lastOption != null && opp.lastCorrect != null && prevQ != null
        ? (option: opp.lastOption!, correct: opp.lastCorrect!, answer: prevQ.answer)
        : null;
    if (opp.lastCorrect == false) _trips[opp.team] = _trips[opp.team]! + 1;
    _oppTimer?.cancel();
    final nextIdx = opp.qIndex;
    _oppTimer = Timer(const Duration(milliseconds: _oppFeedbackMs), () {
      if (!mounted) return;
      setState(() {
        _oppQ = _room?.questionAt(nextIdx);
        _oppFb = null;
      });
    });
  }

  void _syncTicker(RoomState? room) {
    final live = room != null &&
        (room.status == RoomStatus.countdown || room.status == RoomStatus.playing) &&
        room.startAt != null &&
        room.endAt != null;
    if (!live) {
      _ticker?.cancel();
      _ticker = null;
      return;
    }
    _ticker ??= Timer.periodic(const Duration(milliseconds: 100), (_) => _tick());
    _tick();
  }

  /// Countdown + цаг (серверийн цагаар)
  void _tick() {
    final room = _room;
    if (!mounted || room == null || room.startAt == null || room.endAt == null) return;
    final now = _clock.nowMs;
    final toStart = room.startAt! - now;
    if (toStart > 0) {
      final step = (toStart / 1000).ceil().clamp(1, 3);
      if (_countStep != step) {
        _countStep = step;
        HapticFeedback.selectionClick();
        setState(() => _countdown = '$step');
      }
      return;
    }
    if (!_goShown) {
      _goShown = true;
      _countStep = 0;
      HapticFeedback.mediumImpact();
      setState(() => _countdown = 'GO!');
      _goTimer?.cancel();
      _goTimer = Timer(const Duration(milliseconds: 600), () {
        if (mounted) setState(() => _countdown = null);
      });
    }
    final remain = room.endAt! - now;
    final sec = (remain / 1000).ceil();
    if (remain <= 10000 && sec > 0 && sec != _lastUrgentSec) {
      _lastUrgentSec = sec;
      HapticFeedback.selectionClick();
    }
    setState(() => _remainMs = remain);
  }

  void _handleFinish(RoomState? room) {
    if (room == null || room.status != RoomStatus.finished || room.winner == null) return;
    final key = '${room.code}:${room.startAt}';
    if (_finishedKey == key) return;
    _finishedKey = key;
    _goTimer?.cancel();
    _myTimer?.cancel();
    setState(() {
      _countdown = null;
      _locked = true;
    });
    final mine = room.player(_userId);
    final iWon = mine != null && room.winner == Winner.of(mine.team);
    iWon ? HapticFeedback.heavyImpact() : HapticFeedback.mediumImpact();
    if (iWon) {
      _confetti.burst(origin: const Alignment(0, -0.6));
      Timer(const Duration(milliseconds: 450), () {
        if (mounted) _confetti.burst(origin: Alignment(mine.team == Team.red ? -0.5 : 0.5, -0.75), count: 60, fireworks: true);
      });
    }
    _resultsTimer?.cancel();
    _resultsTimer = Timer(const Duration(milliseconds: _resultsDelayMs), () {
      if (!mounted) return;
      setState(() {
        _showResults = true;
        _lbKey++;
      });
    });
  }

  /// Тоглолт эхлэхэд үлдсэн эрхийг (зүрх) шинэчилнэ; эрх нь дууссан хүн lobby-д буцаж ирвэл гарна.
  /// (вэб: useOnlineMatchGate)
  void _matchGate(RoomState? room) {
    final inMatch = room != null && (room.status == RoomStatus.countdown || room.status == RoomStatus.playing);
    final started = inMatch && !_prevInMatch;
    _prevInMatch = inMatch;
    if (started) unawaited(_access.begin(record: false));
    if (room?.status == RoomStatus.lobby && _blocked) unawaited(_leaveRoom());
  }

  // ───────────────────────── Үйлдлүүд ─────────────────────────

  Future<void> _onPick(int option) async {
    final r = _room;
    final idx = _myQIndex;
    if (r == null || r.status != RoomStatus.playing || _locked || idx == null || r.questions == null) return;
    setState(() => _locked = true);
    final ack = await _call('game:answer', {'qIndex': idx, 'option': option});
    if (!mounted) return;
    if (ack == null) {
      setState(() => _locked = false);
      return;
    }
    final res = AnswerResult.fromJson(ack.map);
    res.correct ? HapticFeedback.lightImpact() : HapticFeedback.heavyImpact();
    final myTeam = _room?.player(_userId)?.team ?? Team.red;
    setState(() {
      _myFb = (option: option, correct: res.correct, answer: res.answer);
      if (!res.correct) _trips[myTeam] = _trips[myTeam]! + 1;
    });
    _myTimer?.cancel();
    _myTimer = Timer(Duration(milliseconds: res.lockedMs), () {
      if (!mounted) return;
      setState(() {
        _myQIndex = res.nextIndex;
        _myRound++;
        _myFb = null;
        if (_room?.status == RoomStatus.playing) _locked = false;
      });
    });
  }

  Future<void> _createRoom() async {
    _storage.savePrefs(_create);
    if (!await _access.begin(record: false)) return;
    final ack = await _call('room:create', {
      'team': _create.team.name,
      'difficulty': _create.difficulty.name,
      'durationSec': _create.duration,
    });
    if (ack != null && mounted && _room == null) _applyRoom(RoomState.fromJson(ack.map));
  }

  Future<void> _joinRoom(String code) async {
    final c = code.trim().toUpperCase();
    if (c.isEmpty) return;
    if (!await _access.begin(record: false)) return;
    final ack = await _call('room:join', {'code': c});
    if (ack == null || !mounted) return;
    _joinCtrl.clear();
    if (_room == null) _applyRoom(RoomState.fromJson(ack.map));
  }

  Future<void> _leaveRoom() async {
    final s = _socket;
    if (s != null && s.connected) await _call('room:leave');
    if (mounted) _applyRoom(null);
  }

  Future<void> _startGame() async {
    final r = _room;
    if (r == null) return;
    // Эзний эрх дууссан бол өрөөнөөс гарна — GamePlayBlocker гарна (сервер ч мөн адил шалгана)
    if (!await _access.begin(record: false)) return _leaveRoom();
    final questions = pickQuestions(widget.bank, r.difficulty);
    await _call('room:start', {
      'questions': [for (final q in questions) q.toJson()],
    });
  }

  Future<void> _refreshRooms() async {
    final ack = await _call('rooms:list');
    if (ack != null && mounted) setState(() => _openRooms = OpenRoom.listFrom(ack.data));
  }

  Future<void> _copyCode() async {
    final code = _room?.code;
    if (code == null) return;
    await Clipboard.setData(ClipboardData(text: code));
    _snack('Код хуулагдлаа');
  }

  Future<void> _confirmLeave() async {
    final r = _room;
    if (r == null) return;
    final inMatch = r.status == RoomStatus.countdown || r.status == RoomStatus.playing;
    if (!inMatch || await confirmLeaveMatch(context, message: 'Тоглолтын дундуур гарвал хожигдоно.')) {
      if (mounted) await _leaveRoom();
    }
  }

  // ───────────────────────── UI ─────────────────────────

  @override
  Widget build(BuildContext context) {
    final room = _room;
    final view = room == null
        ? 'menu'
        : room.status == RoomStatus.lobby
            ? 'lobby'
            : (room.status == RoomStatus.finished && _showResults ? 'results' : 'game');
    return PopScope(
      canPop: room == null,
      onPopInvokedWithResult: (didPop, _) {
        if (!didPop) _confirmLeave();
      },
      child: Stack(
        children: [
          Positioned.fill(
            child: AnimatedSwitcher(
              duration: const Duration(milliseconds: 220),
              child: KeyedSubtree(
                key: ValueKey(view),
                child: switch (view) {
                  'menu' => _menu(context),
                  'lobby' => _lobby(context, room!),
                  'results' => _results(context, room!),
                  _ => _gameView(context, room!),
                },
              ),
            ),
          ),
          Positioned.fill(child: ConfettiLayer(controller: _confetti)),
        ],
      ),
    );
  }

  Widget _connBadge(BuildContext context) {
    final c = context.colors;
    final (label, color, icon) = switch (_conn) {
      _Conn.online => ('Онлайн', c.success, Icons.wifi_rounded),
      _Conn.connecting => ('Холбогдож байна…', c.mist400, Icons.wifi_rounded),
      _Conn.reconnecting => ('Дахин холбогдож байна…', c.warning, Icons.wifi_find_rounded),
      _Conn.offline => ('Холболтгүй', c.danger, Icons.wifi_off_rounded),
    };
    return Pill(label: label, icon: icon, color: color);
  }

  Widget _connBanner(BuildContext context) {
    if (_conn == _Conn.online || _conn == _Conn.connecting) return const SizedBox.shrink();
    return Padding(
      padding: const EdgeInsets.only(top: 10),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          ErrorBanner(_conn == _Conn.reconnecting
              ? 'Холболт тасарлаа — дахин холбогдож байна…'
              : (_connError ?? 'Сервертэй холбогдож чадсангүй.')),
          if (_conn == _Conn.offline) ...[
            const SizedBox(height: 8),
            ChunkyButton(
              label: 'Дахин холбогдох',
              icon: Icons.refresh_rounded,
              variant: ChunkyVariant.secondary,
              compact: true,
              onPressed: _retry,
            ),
          ],
        ],
      ),
    );
  }

  Widget _card(BuildContext context, {required String title, Widget? trailing, required List<Widget> children}) {
    final c = context.colors;
    return Container(
      padding: const EdgeInsets.fromLTRB(14, 14, 14, 14),
      decoration: BoxDecoration(
        color: c.ink800,
        borderRadius: BorderRadius.circular(22),
        border: Border.all(color: c.ink700, width: 2),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [TugSectionLabel(title, trailing: trailing), ...children],
      ),
    );
  }

  Widget _menu(BuildContext context) {
    final c = context.colors;
    final access = ref.watch(playAccessProvider(_kind)).value;
    if (access != null && access.exhausted) {
      return Column(
        children: [
          const GameTopBar(game: _kind),
          Padding(padding: const EdgeInsets.symmetric(horizontal: 20), child: widget.modeSwitch),
          Expanded(child: GamePlayBlocker(game: _kind, allowance: access, onBack: () => context.pop())),
        ],
      );
    }
    final online = _conn == _Conn.online;
    final code = _joinCtrl.text.trim();
    return Column(
      children: [
        const GameTopBar(game: _kind),
        Expanded(
          child: ListView(
            padding: const EdgeInsets.fromLTRB(20, 4, 20, 24),
            children: [
              widget.modeSwitch,
              const SizedBox(height: 14),
              const TugArena.demo(height: 150),
              const SizedBox(height: 14),
              Text('ОЛС ТАТАХ · ОНЛАЙН', textAlign: TextAlign.center, style: display(24, color: c.mist50).copyWith(letterSpacing: 1.2)),
              const SizedBox(height: 6),
              Text('Найзтайгаа 1 vs 1 олс тат.', textAlign: TextAlign.center, style: body(15, color: c.mist300)),
              const SizedBox(height: 8),
              Center(child: _connBadge(context)),
              _connBanner(context),
              const SizedBox(height: 16),
              _card(
                context,
                title: 'Өрөө үүсгэх',
                children: [
                  Row(
                    children: [
                      for (final t in Team.values) ...[
                        if (t == Team.blue) const SizedBox(width: 10),
                        Expanded(
                          child: TeamTile(
                            team: t,
                            selected: _create.team == t,
                            onTap: () => setState(
                                () => _create = TugPrefs(team: t, difficulty: _create.difficulty, duration: _create.duration)),
                          ),
                        ),
                      ],
                    ],
                  ),
                  const SizedBox(height: 10),
                  ChoiceRow<Difficulty>(
                    items: Difficulty.values,
                    value: _create.difficulty,
                    label: (d) => d.label,
                    onChanged: (d) =>
                        setState(() => _create = TugPrefs(team: _create.team, difficulty: d, duration: _create.duration)),
                  ),
                  const SizedBox(height: 10),
                  ChoiceRow<int>(
                    items: [for (final d in tugDurations) d.value],
                    value: _create.duration,
                    label: durationLabel,
                    onChanged: (d) =>
                        setState(() => _create = TugPrefs(team: _create.team, difficulty: _create.difficulty, duration: d)),
                  ),
                  const SizedBox(height: 14),
                  ChunkyButton(
                    label: 'Өрөө үүсгэх',
                    icon: Icons.add_rounded,
                    loading: _busy && online,
                    onPressed: online && !_busy ? _createRoom : null,
                  ),
                ],
              ),
              const SizedBox(height: 14),
              _card(
                context,
                title: 'Кодоор нэгдэх',
                children: [
                  Row(
                    children: [
                      Expanded(
                        child: TextField(
                          controller: _joinCtrl,
                          maxLength: 5,
                          textCapitalization: TextCapitalization.characters,
                          autocorrect: false,
                          enableSuggestions: false,
                          inputFormatters: [
                            FilteringTextInputFormatter.allow(RegExp('[A-Za-z0-9]')),
                            TextInputFormatter.withFunction(
                                (_, v) => v.copyWith(text: v.text.toUpperCase(), selection: v.selection)),
                          ],
                          style: display(20, color: c.mist50).copyWith(letterSpacing: 6),
                          decoration: const InputDecoration(hintText: 'ABC12', counterText: ''),
                          onChanged: (_) => setState(() {}),
                          onSubmitted: (v) => _joinRoom(v),
                        ),
                      ),
                      const SizedBox(width: 10),
                      ChunkyButton(
                        label: 'Нэгдэх',
                        expand: false,
                        variant: ChunkyVariant.secondary,
                        onPressed: online && !_busy && code.length >= 5 ? () => _joinRoom(code) : null,
                      ),
                    ],
                  ),
                ],
              ),
              const SizedBox(height: 14),
              _card(
                context,
                title: 'Нээлттэй өрөөнүүд',
                trailing: IconButton(
                  tooltip: 'Шинэчлэх',
                  visualDensity: VisualDensity.compact,
                  onPressed: online && !_busy ? _refreshRooms : null,
                  icon: Icon(Icons.refresh_rounded, color: c.mist400, size: 20),
                ),
                children: [
                  if (_openRooms.isEmpty)
                    Padding(
                      padding: const EdgeInsets.symmetric(vertical: 6),
                      child: Text('Нээлттэй өрөө алга.', style: body(14, color: c.mist500)),
                    )
                  else
                    for (final r in _openRooms) _openRoomRow(context, r, enabled: online && !_busy),
                ],
              ),
              const SizedBox(height: 8),
              const TugRulesCard(
                rules: [
                  'Өрөө үүсгээд кодоо найздаа илгээ, эсвэл нээлттэй өрөөнд нэгд.',
                  'Өгүүлбэрийн хоосон зайг зөв нөхөх бүрт олс таны тал руу татагдана.',
                  'Улаан тууз таны шугамыг давбал хожно; цаг дуусвал тууз аль талд байгаа нь хожно.',
                ],
              ),
            ],
          ),
        ),
      ],
    );
  }

  Widget _openRoomRow(BuildContext context, OpenRoom r, {required bool enabled}) {
    final c = context.colors;
    return Padding(
      padding: const EdgeInsets.only(bottom: 8),
      child: Container(
        padding: const EdgeInsets.fromLTRB(12, 8, 8, 8),
        decoration: BoxDecoration(
          color: c.ink900,
          borderRadius: BorderRadius.circular(16),
          border: Border.all(color: c.ink700, width: 1.5),
        ),
        child: Row(
          children: [
            Container(width: 12, height: 12, decoration: BoxDecoration(color: teamColor(c, r.hostTeam), shape: BoxShape.circle)),
            const SizedBox(width: 10),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(r.hostName, style: display(14.5, color: c.mist50), overflow: TextOverflow.ellipsis),
                  Text('${r.difficulty.label} · ${formatClock(r.durationSec * 1000)} · ${r.code}',
                      style: body(12.5, color: c.mist400)),
                ],
              ),
            ),
            ChunkyButton(
              label: 'Нэгдэх',
              expand: false,
              compact: true,
              variant: ChunkyVariant.secondary,
              onPressed: enabled ? () => _joinRoom(r.code) : null,
            ),
          ],
        ),
      ),
    );
  }

  Widget _lobby(BuildContext context, RoomState room) {
    final c = context.colors;
    final isHost = room.hostUserId == _userId;
    final full = room.players.length >= 2;
    return Column(
      children: [
        GameTopBar(game: _kind, title: 'Өрөө', onClose: _leaveRoom),
        Expanded(
          child: ListView(
            padding: const EdgeInsets.fromLTRB(20, 4, 20, 24),
            children: [
              Center(child: _connBadge(context)),
              _connBanner(context),
              const SizedBox(height: 14),
              Container(
                padding: const EdgeInsets.fromLTRB(16, 14, 16, 14),
                decoration: BoxDecoration(
                  color: c.brand.withValues(alpha: 0.08),
                  borderRadius: BorderRadius.circular(22),
                  border: Border.all(color: c.brand.withValues(alpha: 0.4), width: 2),
                ),
                child: Column(
                  children: [
                    Text('ӨРӨӨНИЙ КОД', style: display(12, color: c.brand).copyWith(letterSpacing: 2)),
                    const SizedBox(height: 4),
                    Row(
                      mainAxisAlignment: MainAxisAlignment.center,
                      children: [
                        Flexible(
                          child: FittedBox(
                            fit: BoxFit.scaleDown,
                            child: Text(room.code, style: display(38, color: c.mist50).copyWith(letterSpacing: 8)),
                          ),
                        ),
                        IconButton(
                          tooltip: 'Код хуулах',
                          onPressed: _copyCode,
                          icon: Icon(Icons.copy_rounded, color: c.mist400),
                        ),
                      ],
                    ),
                    Text('Кодыг найздаа илгээ — тэр нэгдэхэд тоглолт эхэлнэ.',
                        textAlign: TextAlign.center, style: body(13.5, color: c.mist400)),
                  ],
                ),
              ),
              const SizedBox(height: 18),
              const TugSectionLabel('Багууд'),
              Row(
                children: [
                  for (final t in Team.values) ...[
                    if (t == Team.blue) const SizedBox(width: 10),
                    Expanded(child: _lobbyTeam(context, room, t)),
                  ],
                ],
              ),
              const SizedBox(height: 18),
              TugSectionLabel(isHost ? 'Хүндрэл' : 'Хүндрэл (эзэн сонгоно)'),
              ChoiceRow<Difficulty>(
                items: Difficulty.values,
                value: room.difficulty,
                label: (d) => d.label,
                onChanged: isHost && !_busy ? (d) => _call('room:setup', {'difficulty': d.name}) : null,
              ),
              const SizedBox(height: 14),
              const TugSectionLabel('Хугацаа'),
              ChoiceRow<int>(
                items: [for (final d in tugDurations) d.value],
                value: room.durationSec,
                label: durationLabel,
                onChanged: isHost && !_busy ? (d) => _call('room:setup', {'durationSec': d}) : null,
              ),
              const SizedBox(height: 26),
              if (isHost)
                ChunkyButton(
                  label: full ? 'Эхлэх' : 'Өрсөлдөгч хүлээж байна…',
                  icon: full ? Icons.flag_rounded : null,
                  loading: _busy && full,
                  onPressed: full && !_busy ? _startGame : null,
                )
              else
                TugNote('Эзэн тоглолтыг эхлүүлэхийг хүлээж байна…', icon: Icons.hourglass_top_rounded, color: c.mist300),
              const SizedBox(height: 8),
              ChunkyButton(
                label: 'Гарах',
                icon: Icons.logout_rounded,
                variant: ChunkyVariant.ghost,
                onPressed: _busy ? null : _leaveRoom,
              ),
            ],
          ),
        ),
      ],
    );
  }

  Widget _lobbyTeam(BuildContext context, RoomState room, Team t) {
    final p = room.onTeam(t);
    final mine = p != null && p.userId == _userId;
    return TeamTile(
      team: t,
      selected: mine,
      crown: p?.isHost ?? false,
      empty: p == null,
      subtitle: p == null ? 'хүлээж байна…' : (mine ? '${p.name} (та)' : p.name),
      onTap: mine || _busy ? null : () => _call('room:pickTeam', {'team': t.name}),
    );
  }

  Widget _gameView(BuildContext context, RoomState room) {
    final c = context.colors;
    final me = room.player(_userId);
    final opp = room.opponentOf(_userId);
    final myTeam = me?.team ?? Team.red;
    final red = room.onTeam(Team.red);
    final blue = room.onTeam(Team.blue);
    final playing = room.status == RoomStatus.playing;
    final total = room.durationSec * 1000;
    final remain = room.status == RoomStatus.countdown ? total : _remainMs;
    final myQ = _myQIndex == null ? null : room.questionAt(_myQIndex!);
    final w = room.winner;
    return Stack(
      children: [
        Column(
          children: [
            GameTopBar(
              game: _kind,
              title: '${room.code} · ${room.difficulty.label} · ${durationLabel(room.durationSec)}',
              onClose: _confirmLeave,
              trailing: _conn == _Conn.online
                  ? const SizedBox.shrink()
                  : Icon(Icons.wifi_off_rounded, color: _conn == _Conn.reconnecting ? c.warning : c.danger),
            ),
            Padding(
              padding: const EdgeInsets.symmetric(horizontal: 16),
              child: TugArena(
                running: playing,
                pos: room.pos,
                redName: red?.name ?? '—',
                blueName: blue?.name ?? '—',
                redScore: red?.correct ?? 0,
                blueScore: blue?.correct ?? 0,
                myTeam: me?.team,
                timeText: formatClock(remain),
                timeFraction: total == 0 ? 0 : remain / total,
                urgent: playing && remain <= 10000,
                redPulls: _pulls[Team.red]!,
                bluePulls: _pulls[Team.blue]!,
                redStumbles: _trips[Team.red]!,
                blueStumbles: _trips[Team.blue]!,
                winner: w,
              ),
            ),
            if (_conn != _Conn.online)
              Padding(padding: const EdgeInsets.symmetric(horizontal: 16), child: _connBanner(context)),
            Expanded(
              child: ListView(
                padding: const EdgeInsets.fromLTRB(16, 12, 16, 20),
                children: [
                  OpponentStrip(
                    team: myTeam.other,
                    name: opp?.name ?? '—',
                    tag: 'ӨРСӨЛДӨГЧ',
                    question: _oppQ,
                    feedback: _oppFb,
                    thinking: playing && _oppFb == null,
                    tripTick: _trips[myTeam.other]!,
                  ),
                  const SizedBox(height: 14),
                  QuestionPanel(
                    team: myTeam,
                    question: myQ,
                    feedback: _myFb,
                    enabled: playing && !_locked && _conn == _Conn.online,
                    onPick: _onPick,
                    round: _myRound,
                    wrongTick: _trips[myTeam]!,
                  ),
                ],
              ),
            ),
          ],
        ),
        Positioned.fill(child: CountdownOverlay(label: _countdown)),
        if (room.status == RoomStatus.finished && w != null)
          Positioned.fill(
            child: IgnorePointer(
              child: Center(
                child: TweenAnimationBuilder<double>(
                  tween: Tween(begin: 0, end: 1),
                  duration: const Duration(milliseconds: 500),
                  curve: Curves.easeOutBack,
                  builder: (context, v, child) => Transform.scale(scale: v, child: child),
                  child: Container(
                    padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 14),
                    decoration: BoxDecoration(
                      color: c.ink800,
                      borderRadius: BorderRadius.circular(20),
                      border: Border.all(color: w == Winner.of(myTeam) ? c.success : c.ink600, width: 3),
                    ),
                    child: Text(
                      w == Winner.of(myTeam) ? 'ТА ХОЖЛОО!' : (w == Winner.draw ? 'ТЭНЦЭЭ' : 'ХОЖИГДЛОО'),
                      style: display(26, color: w == Winner.of(myTeam) ? c.success : (w == Winner.draw ? c.modifier : c.danger)),
                    ),
                  ),
                ),
              ),
            ),
          ),
      ],
    );
  }

  Widget _results(BuildContext context, RoomState room) {
    final c = context.colors;
    final me = room.player(_userId);
    final opp = room.opponentOf(_userId);
    final myTeam = me?.team ?? Team.red;
    final won = room.winner == Winner.of(myTeam);
    final draw = room.winner == Winner.draw;
    final score = tugScore(me?.correct ?? 0, won, room.difficulty);
    final isHost = room.hostUserId == _userId;
    final blocked = ref.watch(playAccessProvider(_kind)).value?.exhausted ?? false;
    final reason = switch (room.reason) {
      FinishReason.forfeit => won ? 'Өрсөлдөгч тоглолтыг орхилоо.' : 'Та тоглолтыг орхисон тул хожигдлоо.',
      FinishReason.line => 'Тууз ${room.winner?.team?.adjective ?? ''} шугамыг давлаа.',
      _ => draw
          ? 'Хугацаа дуусахад тууз яг голд байлаа.'
          : 'Хугацаа дууслаа — тууз ${room.winner?.team?.adjective ?? ''} талд байлаа.',
    };
    return Column(
      children: [
        GameTopBar(game: _kind, onClose: _leaveRoom),
        Expanded(
          child: TugResultView(
            won: won,
            draw: draw,
            myTeam: myTeam,
            reasonText: reason,
            score: score,
            myCorrect: me?.correct ?? 0,
            myWrong: me?.wrong ?? 0,
            oppName: opp?.name ?? 'Өрсөлдөгч',
            oppCorrect: opp?.correct ?? 0,
            leaderboardKey: _lbKey,
            notes: [
              if (blocked) TugNote('Өнөөдрийн тоглолт тань дууслаа.', icon: Icons.heart_broken_rounded, color: c.mist400),
            ],
            actions: [
              if (!blocked) ...[
                if (isHost)
                  ChunkyButton(
                    label: 'Дахин тоглох',
                    icon: Icons.replay_rounded,
                    loading: _busy,
                    onPressed: _busy ? null : () => _call('room:again'),
                  )
                else
                  TugNote('Эзэн дахин эхлүүлэхийг хүлээж байна…', icon: Icons.hourglass_top_rounded, color: c.mist300),
                const SizedBox(height: 8),
              ],
              // Эрх дууссан бол "Цааш" — өрөөнөөс гарч GamePlayBlocker
              ChunkyButton(
                label: blocked ? 'Цааш' : 'Гарах',
                icon: blocked ? null : Icons.logout_rounded,
                trailingIcon: blocked ? Icons.arrow_forward_rounded : null,
                variant: blocked ? ChunkyVariant.primary : ChunkyVariant.secondary,
                onPressed: _busy ? null : _leaveRoom,
              ),
            ],
          ),
        ),
      ],
    );
  }
}
