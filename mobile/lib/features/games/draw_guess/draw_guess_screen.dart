// "Зураг таах" — онлайн (Socket.IO /draw-guess): нэг нь англи үг зурж, бусад нь таана.
// Вэб: frontend/src/components/draw-guess/* (дүрэм, протокол, монгол текст ижил; байршил нь утсанд зориулсан).
// Дэлгэцүүд: нүүр (өрөө үүсгэх / кодоор нэгдэх / нээлттэй өрөөнүүд) → өрөөний lobby → тоглолт → дүн.
// Тоглолт (босоо): цаг + үгийн мөр → 4:3 самбар (вэбтэй ижил харьцаа) → оноо → урсгал → таах оролт / хэрэгсэл.
import 'dart:math';

import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:material_ui/material_ui.dart';

import '../../../core/theme/app_colors.dart';
import '../../../core/theme/app_theme.dart';
import '../../../core/widgets/chunky_button.dart';
import '../../../core/widgets/chunky_card.dart';
import '../../../core/widgets/common.dart';
import '../core/art/art.dart';
import '../core/game_socket.dart';
import '../core/game_widgets.dart';
import '../core/games_api.dart';
import '../core/play_access.dart';
import 'draw_board.dart';
import 'draw_guess_art.dart';
import 'draw_guess_controller.dart';
import 'draw_guess_models.dart';
import 'draw_guess_widgets.dart';

const _game = GameKind.drawGuess;

class DrawGuessScreen extends ConsumerStatefulWidget {
  const DrawGuessScreen({super.key});

  @override
  ConsumerState<DrawGuessScreen> createState() => _DrawGuessScreenState();
}

class _DrawGuessScreenState extends ConsumerState<DrawGuessScreen> {
  late final DrawGuessController _ctl;
  final _joinCtl = TextEditingController();

  // Зурагчийн хэрэгсэл — ээлж хооронд хадгална
  DrawTool _tool = DrawTool.pen;
  String _color = '#000000';
  int _size = 6;

  // Чимэглэл: confetti, хөтлөгч роботын үсрэлт, өөрийн "+N"
  final _confetti = ConfettiController();
  int _lastGuessMs = 0;
  int _guessSeq = 0;
  (int, String)? _myFloat;

  @override
  void initState() {
    super.initState();
    _ctl = DrawGuessController(
      socket: ref.read(gameSocketFactoryProvider).create('/draw-guess'),
      access: () => ref.read(playAccessProvider(_game).notifier),
      toast: _toast,
    )
      ..onGuessed = _onGuessed
      ..onFinished = _onFinished
      ..start();
  }

  void _onGuessed(RoomPlayer p) {
    if (!mounted) return;
    final mine = p.userId == _ctl.userId;
    _lastGuessMs = DateTime.now().millisecondsSinceEpoch;
    _guessSeq++;
    // Самбарын доод хэсгээс цацна
    _confetti.burst(origin: const Alignment(0, -0.05), count: mine ? 60 : 18, fireworks: !mine);
    if (mine) {
      final key = _guessSeq;
      _myFloat = (key, '+${p.turnPoints}');
      Future<void>.delayed(const Duration(milliseconds: 1100), () {
        if (mounted && _myFloat?.$1 == key) setState(() => _myFloat = null);
      });
    }
  }

  void _onFinished() {
    if (!mounted) return;
    // Тавцан босох үед салют
    for (var i = 0; i < 3; i++) {
      Future<void>.delayed(Duration(milliseconds: 500 + i * 550), () {
        if (!mounted) return;
        _confetti.burst(origin: Alignment(-0.6 + i * 0.6, -0.55), count: 60, fireworks: true);
        if (i == 1) _confetti.burst(origin: const Alignment(0, -0.2), count: 80);
      });
    }
  }

  @override
  void dispose() {
    _ctl.dispose();
    _joinCtl.dispose();
    _confetti.dispose();
    super.dispose();
  }

  void _toast(String message) {
    if (!mounted) return;
    ScaffoldMessenger.maybeOf(context)
      ?..hideCurrentSnackBar()
      ..showSnackBar(SnackBar(content: Text(message), behavior: SnackBarBehavior.floating));
  }

  Future<void> _exit() async {
    if (_ctl.inGame) {
      final c = context.colors;
      final ok = await showDialog<bool>(
        context: context,
        builder: (ctx) => AlertDialog(
          title: const Text('Тоглоомоос гарах уу?'),
          content: const Text('Тоглолт үргэлжилж байна. Гарвал энэ тоглолтын оноо тань хадгалагдахгүй.'),
          actions: [
            TextButton(onPressed: () => Navigator.pop(ctx, false), child: const Text('Үлдэх')),
            TextButton(
              onPressed: () => Navigator.pop(ctx, true),
              child: Text('Гарах', style: TextStyle(color: c.danger)),
            ),
          ],
        ),
      );
      if (ok != true || !mounted) return;
    }
    _ctl.leaveQuietly();
    if (mounted) context.pop();
  }

  Future<void> _copyCode(String code) async {
    await Clipboard.setData(ClipboardData(text: code));
    HapticFeedback.selectionClick();
    _toast('Код хуулагдлаа');
  }

  @override
  Widget build(BuildContext context) {
    final access = ref.watch(playAccessProvider(_game)).value;
    return ListenableBuilder(
      listenable: _ctl,
      builder: (context, _) {
        final room = _ctl.room;
        final inGame = room?.inGame ?? false;
        final (key, view) = switch (room) {
          null when access?.exhausted ?? false => (
              'blocked',
              Column(children: [
                GameTopBar(game: _game, onClose: _exit),
                Expanded(child: GamePlayBlocker(game: _game, allowance: access, onBack: _exit)),
              ]),
            ),
          null => ('home', _home()),
          RoomState(status: RoomStatus.lobby) => ('lobby', _lobby(room)),
          RoomState(status: RoomStatus.finished) => ('finished', _finished(room, access?.exhausted ?? false)),
          _ => ('match', _match(room)),
        };
        return PopScope(
          canPop: !inGame,
          onPopInvokedWithResult: (didPop, _) {
            if (!didPop) _exit();
          },
          child: Scaffold(
            body: SafeArea(
              child: Stack(
                children: [
                  Positioned.fill(
                    child: AnimatedSwitcher(
                      duration: const Duration(milliseconds: 250),
                      child: KeyedSubtree(key: ValueKey(key), child: view),
                    ),
                  ),
                  Positioned.fill(child: ConfettiLayer(controller: _confetti)),
                ],
              ),
            ),
          ),
        );
      },
    );
  }

  // ---------- Нүүр: өрөө үүсгэх / нэгдэх ----------

  Widget _home() {
    final c = context.colors;
    final online = _ctl.conn == ConnState.online;
    final canAct = online && !_ctl.busy;
    return Column(
      children: [
        GameTopBar(game: _game, onClose: _exit),
        Expanded(
          child: ListView(
            padding: const EdgeInsets.fromLTRB(16, 8, 16, 24),
            children: [
              const HomeHeroScene(),
              const SizedBox(height: 14),
              Text('ЗУРАГ ТААХ', textAlign: TextAlign.center, style: display(30, color: c.mist50).copyWith(letterSpacing: 2)),
              const SizedBox(height: 2),
              Text('Найзуудтайгаа ээлжлэн зурж, таа.', textAlign: TextAlign.center, style: body(15, color: c.mist300)),
              const SizedBox(height: 12),
              Wrap(
                alignment: WrapAlignment.center,
                crossAxisAlignment: WrapCrossAlignment.center,
                spacing: 8,
                runSpacing: 8,
                children: [
                  ConnPill(conn: _ctl.conn),
                  if (_ctl.conn == ConnState.offline)
                    TextButton.icon(
                      onPressed: _ctl.reconnect,
                      icon: const Icon(Icons.refresh_rounded, size: 18),
                      label: const Text('Дахин холбогдох'),
                    ),
                ],
              ),
              if (_ctl.connError != null) ...[
                const SizedBox(height: 8),
                ErrorBanner(_ctl.connError!),
              ],
              const SizedBox(height: 16),
              ChunkyCard(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    _CardTitle(icon: Icons.add_circle_rounded, color: c.brand, title: 'Шинэ өрөө үүсгэх'),
                    const SizedBox(height: 4),
                    Text('Өрөө үүсгээд кодоо найзууддаа илгээ.', style: body(14, color: c.mist400)),
                    const SizedBox(height: 14),
                    ChunkyButton(
                      label: 'Өрөө үүсгэх',
                      icon: Icons.palette_rounded,
                      onPressed: canAct ? _ctl.createRoom : null,
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 12),
              ChunkyCard(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    _CardTitle(icon: Icons.group_rounded, color: c.success, title: 'Кодоор нэгдэх'),
                    const SizedBox(height: 12),
                    Row(
                      children: [
                        Expanded(
                          child: TextField(
                            controller: _joinCtl,
                            textCapitalization: TextCapitalization.characters,
                            autocorrect: false,
                            enableSuggestions: false,
                            textInputAction: TextInputAction.go,
                            inputFormatters: [
                              TextInputFormatter.withFunction((_, next) {
                                final t = sanitizeRoomCode(next.text);
                                return TextEditingValue(text: t, selection: TextSelection.collapsed(offset: t.length));
                              }),
                            ],
                            onSubmitted: (v) => canAct ? _ctl.joinRoom(v) : null,
                            style: display(20, color: c.mist50).copyWith(letterSpacing: 6),
                            decoration: InputDecoration(
                              hintText: 'ABC12',
                              hintStyle: display(20, color: c.ink500).copyWith(letterSpacing: 6),
                              filled: true,
                              fillColor: c.ink900,
                              isDense: true,
                              contentPadding: const EdgeInsets.symmetric(horizontal: 14, vertical: 14),
                              border: OutlineInputBorder(
                                borderRadius: BorderRadius.circular(14),
                                borderSide: BorderSide(color: c.ink600, width: 2),
                              ),
                              enabledBorder: OutlineInputBorder(
                                borderRadius: BorderRadius.circular(14),
                                borderSide: BorderSide(color: c.ink600, width: 2),
                              ),
                              focusedBorder: OutlineInputBorder(
                                borderRadius: BorderRadius.circular(14),
                                borderSide: BorderSide(color: c.success, width: 2.5),
                              ),
                            ),
                          ),
                        ),
                        const SizedBox(width: 10),
                        ChunkyButton(
                          label: 'Нэгдэх',
                          variant: ChunkyVariant.success,
                          expand: false,
                          compact: true,
                          onPressed: canAct ? () => _ctl.joinRoom(_joinCtl.text) : null,
                        ),
                      ],
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 12),
              ChunkyCard(
                padding: const EdgeInsets.fromLTRB(18, 10, 10, 14),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    Row(
                      children: [
                        Expanded(child: _CardTitle(icon: Icons.meeting_room_rounded, color: c.verb, title: 'Нээлттэй өрөөнүүд')),
                        TextButton.icon(
                          onPressed: online ? _ctl.refreshRooms : null,
                          icon: const Icon(Icons.refresh_rounded, size: 18),
                          label: const Text('Шинэчлэх'),
                        ),
                      ],
                    ),
                    if (_ctl.openRooms.isEmpty)
                      Padding(
                        padding: const EdgeInsets.only(top: 4),
                        child: Text('Нээлттэй өрөө алга.', style: body(14, color: c.mist500)),
                      )
                    else
                      for (final r in _ctl.openRooms)
                        Padding(
                          padding: const EdgeInsets.only(top: 8, right: 8),
                          child: Row(
                            children: [
                              Text(r.code, style: display(17, color: c.mist50).copyWith(letterSpacing: 2.5)),
                              const SizedBox(width: 10),
                              Expanded(
                                child: Text(r.hostName, overflow: TextOverflow.ellipsis, style: body(14, color: c.mist400)),
                              ),
                              Text('${r.playerCount}/${r.maxPlayers}', style: display(14, color: c.mist400)),
                              const SizedBox(width: 10),
                              ChunkyButton(
                                label: 'Нэгдэх',
                                expand: false,
                                compact: true,
                                onPressed: canAct ? () => _ctl.joinRoom(r.code) : null,
                              ),
                            ],
                          ),
                        ),
                  ],
                ),
              ),
              const SizedBox(height: 12),
              ChunkyCard(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    _CardTitle(icon: Icons.lightbulb_rounded, color: c.modifier, title: 'Хэрхэн тоглох вэ'),
                    const SizedBox(height: 12),
                    const RulesCard(),
                  ],
                ),
              ),
            ],
          ),
        ),
      ],
    );
  }

  // ---------- Өрөөний lobby ----------

  Widget _lobby(RoomState room) {
    final c = context.colors;
    final isHost = _ctl.isHost;
    final online = _ctl.conn == ConnState.online;
    final host = room.players.where((p) => p.isHost).firstOrNull;
    final enough = room.players.length >= minPlayers;
    return Column(
      children: [
        GameTopBar(game: _game, title: 'Өрөө', onClose: _exit),
        Expanded(
          child: ListView(
            padding: const EdgeInsets.fromLTRB(16, 8, 16, 16),
            children: [
              ChunkyCard(
                borderColor: c.brand,
                child: Column(
                  children: [
                    Text('ӨРӨӨНИЙ КОД', style: display(12, color: c.brand).copyWith(letterSpacing: 2.4)),
                    const SizedBox(height: 4),
                    Row(
                      mainAxisAlignment: MainAxisAlignment.center,
                      children: [
                        Padding(
                          padding: const EdgeInsets.only(left: 8),
                          child: Text(room.code, style: display(40, color: c.mist50).copyWith(letterSpacing: 8)),
                        ),
                        IconButton(
                          tooltip: 'Код хуулах',
                          onPressed: () => _copyCode(room.code),
                          icon: Icon(Icons.content_copy_rounded, color: c.mist400),
                        ),
                      ],
                    ),
                    Text.rich(
                      TextSpan(children: [
                        const TextSpan(text: 'Тоглогчдыг хүлээж байна · '),
                        TextSpan(
                          text: '${room.players.length}/${room.maxPlayers}',
                          style: body(14, bold: true, color: c.mist50),
                        ),
                        const TextSpan(text: ' · дор хаяж $minPlayers хүн'),
                      ]),
                      textAlign: TextAlign.center,
                      style: body(14, color: c.mist300),
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 16),
              LobbyStage(players: room.players, userId: _ctl.userId, colorOf: (i) => playerColor(c, i)),
              const SizedBox(height: 16),
              Wrap(
                alignment: WrapAlignment.center,
                spacing: 6,
                runSpacing: 6,
                children: [
                  Pill(label: '$turnSeconds сек / ээлж', icon: Icons.timer_rounded, color: c.subject),
                  Pill(label: '$hintEverySeconds сек тутамд нэг үсэг тип', icon: Icons.lightbulb_rounded, color: c.modifier),
                  Pill(label: 'хүн бүр ${room.totalRounds} удаа зурна', icon: Icons.brush_rounded, color: c.verb),
                ],
              ),
              if (isHost && !enough) ...[
                const SizedBox(height: 16),
                Text(
                  'Кодоо найздаа илгээ — дор хаяж $minPlayers хүн болоход эхлүүлж болно.',
                  textAlign: TextAlign.center,
                  style: body(13, color: c.mist500),
                ),
              ],
            ],
          ),
        ),
        Padding(
          padding: const EdgeInsets.fromLTRB(16, 0, 16, 12),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              if (!online) ...[
                ConnPill(conn: _ctl.conn),
                const SizedBox(height: 10),
              ],
              if (isHost)
                ChunkyButton(
                  label: 'Тоглох',
                  icon: Icons.play_arrow_rounded,
                  variant: ChunkyVariant.success,
                  loading: _ctl.busy,
                  onPressed: online && enough && !_ctl.busy ? _ctl.startGame : null,
                )
              else
                _Pulse(
                  child: Padding(
                    padding: const EdgeInsets.symmetric(vertical: 12),
                    child: Text.rich(
                      TextSpan(children: [
                        const TextSpan(text: 'Эзэн '),
                        TextSpan(text: host?.name ?? '…', style: body(15, bold: true, color: c.mist100)),
                        const TextSpan(text: ' эхлүүлэхийг хүлээж байна…'),
                      ]),
                      textAlign: TextAlign.center,
                      style: body(15, color: c.mist400),
                    ),
                  ),
                ),
              const SizedBox(height: 10),
              ChunkyButton(
                label: 'Гарах',
                icon: Icons.logout_rounded,
                variant: ChunkyVariant.secondary,
                compact: true,
                onPressed: _ctl.busy ? null : _ctl.leaveRoom,
              ),
            ],
          ),
        ),
      ],
    );
  }

  // ---------- Дууссан ----------

  Widget _finished(RoomState room, bool blocked) {
    final c = context.colors;
    final sorted = [...room.players]..sort((a, b) => b.score - a.score);
    final winner = sorted.firstOrNull;
    final isHost = _ctl.isHost;
    return Column(
      children: [
        GameTopBar(game: _game, title: 'Үр дүн', onClose: _exit),
        Expanded(
          child: ListView(
            padding: const EdgeInsets.fromLTRB(16, 8, 16, 16),
            children: [
              PodiumScene(players: room.players, userId: _ctl.userId, colorOf: (i) => playerColor(c, i)),
              const SizedBox(height: 14),
              Text('ТОГЛООМ ДУУСЛАА',
                  textAlign: TextAlign.center, style: display(26, color: c.success).copyWith(letterSpacing: 1.5)),
              const SizedBox(height: 4),
              Text.rich(
                TextSpan(children: [
                  const TextSpan(text: 'Ялагч: '),
                  TextSpan(text: winner?.name ?? '—', style: body(15, bold: true, color: c.modifier)),
                  if (winner != null && winner.userId == _ctl.userId)
                    TextSpan(text: ' — та!', style: body(15, bold: true, color: c.success)),
                  if (winner != null) TextSpan(text: ' · ${winner.score} оноо', style: body(15, color: c.mist500)),
                ]),
                textAlign: TextAlign.center,
                style: body(15, color: c.mist300),
              ),
              const SizedBox(height: 18),
              FinalScoreboard(players: room.players, userId: _ctl.userId),
            ],
          ),
        ),
        Padding(
          padding: const EdgeInsets.fromLTRB(16, 0, 16, 12),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              if (isHost && !blocked) ...[
                ChunkyButton(
                  label: 'Дахин тоглох',
                  icon: Icons.refresh_rounded,
                  loading: _ctl.busy,
                  onPressed: _ctl.busy ? null : _ctl.again,
                ),
                const SizedBox(height: 10),
              ],
              // Эрх дууссан бол "Цааш" — өрөөнөөс гарч GamePlayBlocker
              ChunkyButton(
                label: blocked ? 'Цааш' : 'Өрөөнөөс гарах',
                icon: Icons.logout_rounded,
                variant: blocked ? ChunkyVariant.primary : ChunkyVariant.secondary,
                compact: !blocked,
                onPressed: _ctl.busy ? null : _ctl.leaveRoom,
              ),
              const SizedBox(height: 8),
              if (blocked)
                Text('Өнөөдрийн тоглолт тань дууслаа.', style: body(13, color: c.mist400))
              else if (!isHost)
                Text('Өрөөний эзэн дахин эхлүүлэхийг хүлээж байна.', style: body(13, color: c.mist500)),
            ],
          ),
        ),
      ],
    );
  }

  // ---------- Тоглолт ----------

  Widget _match(RoomState room) {
    final isDrawer = _ctl.isDrawer;
    final drawingNow = isDrawer && room.status == RoomStatus.drawing;
    final kb = MediaQuery.viewInsetsOf(context).bottom > 0;
    return StudioWall(
      child: LayoutBuilder(
        builder: (context, box) {
          // Самбарын хэмжээ: дэлгэцийн өргөн, гэхдээ гар нээгдэхэд бусад хэсэгт зай үлдээж багасна.
          // Модон хүрээ нь цааснаас гадна талд (цаас жижигрэхгүй).
          const headerH = 52.0, wordH = 60.0;
          const frameW = EaselFrame.side * 2, frameH = EaselFrame.top + EaselFrame.bottom;
          final stripH = kb ? 0.0 : 56.0;
          final bottomH = drawingNow ? 142.0 : (isDrawer ? 40.0 : 70.0);
          final feedMin = kb ? 44.0 : 76.0;
          final availW = box.maxWidth - 12 - frameW;
          final availH = box.maxHeight - headerH - wordH - stripH - bottomH - feedMin - 12 - frameH;
          final boardH = max(90.0, min(availW * 3 / 4, availH));
          final boardW = boardH * 4 / 3;
          return Column(
            children: [
              SizedBox(height: headerH, child: _matchHeader(room)),
              SizedBox(height: wordH, child: _wordBar(room)),
              Center(
                child: EaselFrame(
                  boardW: boardW,
                  boardH: boardH,
                  active: drawingNow,
                  glow: context.colors.brand,
                  child: _boardStack(room, drawingNow),
                ),
              ),
              if (!kb) ScoreStrip(room: room, userId: _ctl.userId),
              Expanded(
                child: Padding(
                  padding: const EdgeInsets.fromLTRB(12, 6, 12, 8),
                  child: FeedList(items: _ctl.feed),
                ),
              ),
              Padding(
                padding: const EdgeInsets.fromLTRB(12, 0, 12, 10),
                child: _matchBottom(room, drawingNow),
              ),
            ],
          );
        },
      ),
    );
  }

  /// Цагийн бутархай (1 → 0) ба үлдсэн секунд
  (double, int?) _timer(RoomState room) {
    final status = room.status;
    final rem = status == RoomStatus.drawing
        ? _ctl.remaining
        : status == RoomStatus.choosing
            ? _ctl.chooseRemaining
            : null;
    final fraction = status == RoomStatus.drawing && rem != null
        ? rem / turnSeconds
        : status == RoomStatus.choosing && rem != null
            ? rem / chooseSeconds
            : 0.0;
    return (fraction, rem);
  }

  Widget _matchHeader(RoomState room) {
    return ListenableBuilder(
      listenable: _ctl.tick,
      builder: (context, _) {
        final c = context.colors;
        final (fraction, rem) = _timer(room);
        final urgent = room.status == RoomStatus.drawing && rem != null && rem <= 10;
        return Padding(
          padding: const EdgeInsets.fromLTRB(4, 4, 14, 4),
          child: Row(
            children: [
              IconButton(
                tooltip: 'Гарах',
                onPressed: _exit,
                icon: Icon(Icons.close_rounded, color: c.mist400, size: 28),
              ),
              Pill(label: '${room.turn}/${room.totalTurns}', icon: Icons.brush_rounded, color: c.mist300),
              const SizedBox(width: 10),
              Expanded(
                child: Shake(
                  trigger: urgent && rem <= 5 ? rem : null,
                  distance: 3,
                  child: TimerFuse(fraction: fraction, height: 14),
                ),
              ),
              const SizedBox(width: 10),
              Icon(Icons.timer_rounded, size: 20, color: urgent ? c.danger : c.mist400),
              const SizedBox(width: 3),
              SizedBox(
                width: 26,
                child: Text(rem == null ? '–' : '$rem', style: display(18, color: urgent ? c.danger : c.mist100)),
              ),
            ],
          ),
        );
      },
    );
  }

  /// Үгийн мөрийн хажууд зогсох робот хөтлөгч — зурагчийн өнгөтэй, тоглолтод хариу үйлдэл үзүүлнэ
  Widget _hostRobot(RoomState room) {
    final c = context.colors;
    final drawerIdx = room.players.indexWhere((p) => p.userId == room.drawerUserId);
    final color = drawerIdx >= 0 ? playerColor(c, drawerIdx) : c.brand;
    return ListenableBuilder(
      listenable: _ctl.tick,
      builder: (context, _) {
        final (fraction, rem) = _timer(room);
        final justGuessed = DateTime.now().millisecondsSinceEpoch - _lastGuessMs < 1500;
        final anyGuessed = room.players.any((p) => p.guessed);
        final mood = switch (room.status) {
          RoomStatus.reveal => anyGuessed ? RobotMood.happy : RobotMood.sad,
          RoomStatus.drawing when justGuessed => RobotMood.jump,
          RoomStatus.drawing when rem != null && rem <= 10 => RobotMood.scared,
          _ => RobotMood.idle,
        };
        return Hop(
          trigger: _guessSeq,
          height: 12,
          child: Robot(
            size: 56,
            mood: mood,
            body: color,
            antenna: room.status == RoomStatus.reveal ? RobotPalette.modifier : TimerFuse.colorFor(fraction),
          ),
        );
      },
    );
  }

  Widget _wordBar(RoomState room) {
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 12),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.end,
        children: [
          SizedBox(width: 44, child: _hostRobot(room)),
          const SizedBox(width: 6),
          Expanded(child: Center(child: _wordContent(room))),
          const SizedBox(width: 50),
        ],
      ),
    );
  }

  Widget _wordContent(RoomState room) {
    final c = context.colors;
    final drawer = room.drawer;
    final secret = _ctl.secret;
    switch (room.status) {
      case RoomStatus.choosing:
        return Text(
          _ctl.isDrawer ? 'Зурах үгээ сонго' : '${drawer?.name ?? '…'} үг сонгож байна…',
          textAlign: TextAlign.center,
          overflow: TextOverflow.ellipsis,
          style: display(17, color: c.mist300),
        );
      case RoomStatus.drawing when _ctl.isDrawer:
        final word = secret?.word;
        return PopIn(
          key: ValueKey('secret-${room.turnKey}-${word?.word}'),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              Text('ТАНЫ ҮГ', style: display(11, color: c.brand).copyWith(letterSpacing: 1.6)),
              FittedBox(
                fit: BoxFit.scaleDown,
                child: Row(
                  crossAxisAlignment: CrossAxisAlignment.baseline,
                  textBaseline: TextBaseline.alphabetic,
                  children: [
                    Text(word?.word ?? '…', style: display(26, color: c.mist50)),
                    if ((word?.meaning ?? '').isNotEmpty) Text('  — ${word!.meaning}', style: body(14, color: c.mist400)),
                  ],
                ),
              ),
            ],
          ),
        );
      case RoomStatus.drawing:
        final masked = room.masked ?? '';
        final letters = masked.characters.where((ch) => ch != ' ').length;
        return Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            SizedBox(height: 34, child: MaskedWord(masked: masked, turnKey: room.turnKey)),
            const SizedBox(height: 3),
            ListenableBuilder(
              listenable: _ctl.tick,
              builder: (context, _) {
                final hint = nextHintIn(_ctl.remaining);
                final guessed = _ctl.me?.guessed ?? false;
                return Text.rich(
                  TextSpan(children: [
                    TextSpan(text: '$letters үсэг'),
                    if (guessed)
                      TextSpan(text: ' · Та зөв таалаа!', style: body(12, bold: true, color: c.success))
                    else if (hint != null)
                      TextSpan(text: ' · ✦ тип $hintс', style: body(12, bold: true, color: c.modifier)),
                  ]),
                  style: body(12, color: c.mist500),
                );
              },
            ),
          ],
        );
      case RoomStatus.reveal:
        return PopIn(
          key: ValueKey('reveal-${room.turnKey}'),
          child: Text.rich(
            TextSpan(children: [
              TextSpan(text: 'Үг нь: ', style: body(15, color: c.mist400)),
              TextSpan(text: room.revealedWord?.word ?? '—', style: display(22, color: c.modifier)),
            ]),
          ),
        );
      case RoomStatus.lobby:
      case RoomStatus.finished:
        return const SizedBox.shrink();
    }
  }

  Widget _boardStack(RoomState room, bool drawingNow) {
    final c = context.colors;
    final status = room.status;
    final online = _ctl.conn == ConnState.online;
    final float = _myFloat;
    return Stack(
      children: [
        // Зураг өөрөө RepaintBoundary дотор — чимэглэлийн хөдөлгөөн түүнийг дахин зуруулахгүй
        Positioned.fill(
          child: DrawBoard(
            model: _ctl.board,
            canDraw: drawingNow && online,
            tool: _tool,
            color: _color,
            size: _size,
            onOp: _ctl.sendOp,
          ),
        ),
        if (status == RoomStatus.choosing)
          BoardScrim(
            child: _ctl.isDrawer
                ? ChoosePanel(
                    options: _ctl.secret?.options,
                    tick: _ctl.tick,
                    remaining: () => _ctl.chooseRemaining ?? 0,
                    busy: _ctl.busy,
                    onChoose: _ctl.chooseWord,
                  )
                : Column(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      MiniRobot(
                        size: 64,
                        color: () {
                          final i = room.players.indexWhere((p) => p.userId == room.drawerUserId);
                          return i >= 0 ? playerColor(c, i) : c.brand;
                        }(),
                        antenna: RobotPalette.modifier,
                      ),
                      const SizedBox(height: 6),
                      Text(
                        '${room.drawer?.name ?? '…'} үг сонгож байна',
                        textAlign: TextAlign.center,
                        style: display(17, color: c.mist50),
                      ),
                      ListenableBuilder(
                        listenable: _ctl.tick,
                        builder: (context, _) => Text('${_ctl.chooseRemaining ?? 0} сек', style: display(14, color: c.mist400)),
                      ),
                    ],
                  ),
          ),
        if (status == RoomStatus.reveal) BoardScrim(child: RevealPanel(room: room, userId: _ctl.userId)),
        // Өөрөө зөв таасан — том "+N"
        if (float != null)
          Positioned.fill(
            child: Center(
              child: FloatUpText(float.$2, key: ValueKey(float.$1), color: c.success, size: 44, rise: 60),
            ),
          ),
        if (_ctl.conn == ConnState.offline)
          Positioned(
            top: 8,
            right: 8,
            child: Material(
              color: c.ink900,
              shape: StadiumBorder(side: BorderSide(color: c.danger, width: 1.5)),
              child: InkWell(
                customBorder: const StadiumBorder(),
                onTap: _ctl.reconnect,
                child: Padding(
                  padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 7),
                  child: Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Icon(Icons.refresh_rounded, size: 16, color: c.danger),
                      const SizedBox(width: 5),
                      Text('Дахин холбогдох', style: body(13, bold: true, color: c.danger)),
                    ],
                  ),
                ),
              ),
            ),
          ),
      ],
    );
  }

  Widget _matchBottom(RoomState room, bool drawingNow) {
    final c = context.colors;
    if (drawingNow) {
      return DrawToolbar(
        tool: _tool,
        color: _color,
        size: _size,
        onTool: (t) => setState(() => _tool = t),
        onColor: (hex) => setState(() {
          _color = hex;
          if (_tool == DrawTool.eraser) _tool = DrawTool.pen;
        }),
        onSize: (s) => setState(() {
          _size = s;
          if (_tool == DrawTool.fill) _tool = DrawTool.pen;
        }),
        onUndo: _ctl.undo,
        onClear: _ctl.clearBoard,
      );
    }
    if (_ctl.isDrawer) {
      return SizedBox(
        height: 30,
        child: Center(
          child: Text(
            room.status == RoomStatus.choosing
                ? 'Самбар дээрээс зурах үгээ сонго.'
                : 'Ээлж дууслаа — дараагийн зурагч удахгүй.',
            style: body(13, color: c.mist500),
          ),
        ),
      );
    }
    final me = _ctl.me;
    final guessed = me?.guessed ?? false;
    final note = guessed
        ? 'Та зөв таалаа — бусдыг хүлээ'
        : switch (room.status) {
            RoomStatus.choosing => 'Үг сонгохыг хүлээж байна…',
            RoomStatus.reveal => 'Ээлж дууслаа',
            _ => 'Холбогдоогүй',
          };
    return ListenableBuilder(
      listenable: _ctl.tick,
      builder: (context, _) {
        final rem = _ctl.remaining;
        return GuessInput(
          enabled: _ctl.canGuess,
          disabledNote: note,
          urgent: room.status == RoomStatus.drawing && rem != null && rem <= 10,
          guessed: guessed,
          onGuess: (t) async {
            await _ctl.guess(t);
          },
        );
      },
    );
  }
}

class _CardTitle extends StatelessWidget {
  const _CardTitle({required this.icon, required this.color, required this.title});

  final IconData icon;
  final Color color;
  final String title;

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    return Row(
      children: [
        Container(
          width: 32,
          height: 32,
          decoration: BoxDecoration(color: color.withValues(alpha: 0.16), borderRadius: BorderRadius.circular(10)),
          child: Icon(icon, size: 19, color: color),
        ),
        const SizedBox(width: 10),
        Expanded(child: Text(title, style: display(17, color: c.mist50))),
      ],
    );
  }
}

/// Хүлээлтийн бичгийг зөөлөн анивчуулна (вэб: dg-blink)
class _Pulse extends StatefulWidget {
  const _Pulse({required this.child});

  final Widget child;

  @override
  State<_Pulse> createState() => _PulseState();
}

class _PulseState extends State<_Pulse> with SingleTickerProviderStateMixin {
  late final AnimationController _a =
      AnimationController(vsync: this, duration: const Duration(milliseconds: 1100))..repeat(reverse: true);

  @override
  void dispose() {
    _a.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) =>
      FadeTransition(opacity: Tween<double>(begin: 1, end: 0.4).animate(_a), child: widget.child);
}
