// "Өгүүлбэр бүтээх" (вэб: components/sentence-builder/sentence-builder-game.tsx) — mobile хувилбар.
// Нэг тоглолт = нэг level: 10 тавцан, бүгд тухайн level-ийн өгүүлбэр. Монгол утгыг харж, холилдсон
// үгийн хавтангуудыг (өгүүлбэрийн гишүүний өнгөөр) зөв дарааллаар дарна; нүд дүүрвэл шууд шалгана.
// Цаг дуусвал тавцан хагарч робот унана; 10 тавцан давбал туг → дараагийн level нээгдэнэ.
// Тоглолт эхлэх бүрт playAccess.begin() (өдрийн лимит), дуусахад нэг оноо илгээгдэнэ.
import 'dart:async';
import 'dart:math';

import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:material_ui/material_ui.dart';

import '../../../core/api/api_exception.dart';
import '../../../core/theme/app_colors.dart';
import '../../../core/theme/app_theme.dart';
import '../../../core/widgets/chunky_button.dart';
import '../../../core/widgets/chunky_card.dart';
import '../../../core/widgets/colored_sentence.dart';
import '../../../core/widgets/common.dart';
import '../../auth/auth_controller.dart';
import '../core/art/art.dart';
import '../core/game_widgets.dart';
import '../core/games_api.dart';
import '../core/play_access.dart';
import 'sentence_builder_logic.dart';
import 'sentence_builder_store.dart';
import 'sentence_builder_widgets.dart';
import 'sentence_scene.dart';

const _game = GameKind.sentenceBuilder;

/// Зөв хариулсны дараа дараагийн тавцан руу автоматаар үсрэх хүртэлх хугацаа
const _autoNextMs = 2200;

/// Робот унасны / туганд хүрсний дараа үр дүн гарах хугацаа
const _gameOverDelayMs = 1900;
const _winDelayMs = 1600;

/// Хавтан үгийн сангаас нүд рүү (эсвэл буцаж) нисэх хугацаа
const _flightMs = 230;

/// Эхлэх дэлгэцийн жишээ хавтангууд (вэб: PREVIEW_WORDS)
const _previewWords = [
  ('to', SentencePart.modifier),
  ('went', SentencePart.verb),
  ('I', SentencePart.subject),
  ('yesterday', SentencePart.modifier),
  ('work', SentencePart.modifier),
];

class SentenceBuilderScreen extends ConsumerWidget {
  const SentenceBuilderScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final data = ref.watch(sentenceBuilderDataProvider);
    return Scaffold(
      body: SafeArea(
        child: data.when(
          loading: () => const LoadingView(),
          error: (_, _) => ErrorView(
            message: 'Тоглоомыг ачаалж чадсангүй',
            onRetry: () => ref.invalidate(sentenceBuilderDataProvider),
          ),
          data: (d) => _SentenceBuilderGame(data: d),
        ),
      ),
    );
  }
}

enum _Phase { idle, playing, over, won }

enum _RoundState { typing, correct }

class _RoundLog {
  const _RoundLog({
    required this.puzzle,
    required this.correct,
    required this.points,
    required this.usedTip,
    required this.answer,
    required this.clean,
  });

  final SentencePuzzle puzzle;

  /// false — цаг дуусч унасан
  final bool correct;
  final int points;
  final bool usedTip;
  final String answer;

  /// Tip-гүй, буруу оролдлогогүй зөв → эзэмшсэн
  final bool clean;
}

/// Нисэж буй хавтан (үгийн сан ↔ хариултын мөр), play-ийн Stack-ийн координатаар
class _Flight {
  const _Flight({required this.id, required this.tile, required this.from, required this.to, required this.toAnswer});

  final int id;
  final int tile;
  final Rect from;
  final Rect to;
  final bool toAnswer;
}

class _SentenceBuilderGame extends ConsumerStatefulWidget {
  const _SentenceBuilderGame({required this.data});

  final SentenceBuilderData data;

  @override
  ConsumerState<_SentenceBuilderGame> createState() => _SentenceBuilderGameState();
}

class _SentenceBuilderGameState extends ConsumerState<_SentenceBuilderGame> with TickerProviderStateMixin {
  SentenceBuilderData get _data => widget.data;
  SbConstants get _k => widget.data.constants;
  late final SentenceBuilderStore _store = ref.read(sentenceBuilderStoreProvider);
  GamesApi get _api => ref.read(gamesApiProvider);

  _Phase _phase = _Phase.idle;
  int _level = 1;
  int _unlocked = 1;
  Set<String> _mastered = {};
  BestScore? _best;
  bool _starting = false;
  int _gameId = 0;

  List<SentencePuzzle> _puzzles = const [];
  int _idx = 0;
  List<String> _words = const [];
  List<int> _bank = const [];
  List<int> _chosen = const [];
  _RoundState _roundState = _RoundState.typing;
  bool _usedTip = false;
  String? _wrongMsg;
  int _wrongAttempts = 0;
  int _shakeTick = 0;
  int _score = 0;
  int _streak = 0;
  int _bestStreak = 0;
  int _lastPoints = 0;
  int _popupId = 0;
  List<_RoundLog> _log = const [];
  bool _isNewBest = false;
  bool _overlayReady = true;
  SubmitScoreResult? _serverResult;
  String? _scoreNote;
  int _lbRefresh = 0;
  bool _heroHappy = false;

  // Хавтангийн нислэг
  final _stackKey = GlobalKey();
  Map<int, GlobalKey> _bankKeys = {};
  Map<int, GlobalKey> _chosenKeys = {};
  final Set<int> _arriving = {};
  final Set<int> _returning = {};
  List<_Flight> _flights = const [];
  int _flightSeq = 0;

  int _roundMs = 30000;
  int _lastTickSec = 0;
  late final AnimationController _clock = AnimationController(vsync: this)
    ..addListener(_onTick)
    ..addStatusListener((s) {
      if (s == AnimationStatus.completed) _fail();
    });
  final _confetti = ConfettiController();
  Timer? _autoNext;
  Timer? _autoCheck;
  Timer? _overlayTimer;
  final List<Timer> _fxTimers = [];

  SentencePuzzle? get _puzzle => _idx < _puzzles.length ? _puzzles[_idx] : null;
  double get _remainMs => max(0, _roundMs * (1 - _clock.value));

  @override
  void initState() {
    super.initState();
    _unlocked = _store.loadUnlocked(_k.levelCount);
    _level = _unlocked;
    _mastered = _store.loadMastered();
    _best = _store.loadBest();
    _syncMastery();
  }

  @override
  void dispose() {
    _autoNext?.cancel();
    _autoCheck?.cancel();
    _overlayTimer?.cancel();
    for (final t in _fxTimers) {
      t.cancel();
    }
    _clock.dispose();
    _confetti.dispose();
    super.dispose();
  }

  // ── Эзэмшил (төхөөрөмж + сервер) ────────────────────────────────────────

  static Future<void> _quiet(Future<void> f) async {
    try {
      await f;
    } catch (_) {}
  }

  /// Төхөөрөмжийнхийг серверийнхтэй нэгтгээд, серверт байхгүйг нь илгээнэ.
  Future<void> _syncMastery() async {
    final local = _mastered;
    try {
      final res = await _api.sentenceMastery();
      if (!mounted) return;
      final server = res.keys.toSet();
      final merged = {...local, ...server};
      setState(() => _mastered = merged);
      await _store.saveMastered(merged);
      final missing = local.where((k) => !server.contains(k)).take(50).toList();
      if (missing.isNotEmpty) {
        await _quiet(_api.addSentenceMastery([for (final key in missing) (key: key, level: null)]));
      }
    } catch (_) {}
  }

  void _markMastered(SentencePuzzle p) {
    final key = puzzleKey(p);
    if (_mastered.contains(key)) return;
    final next = {..._mastered, key};
    setState(() => _mastered = next);
    unawaited(_store.saveMastered(next));
    unawaited(_quiet(_api.addSentenceMastery([(key: key, level: p.level)])));
  }

  Future<void> _resetMastered() async {
    final c = context.colors;
    final ok = await showModalBottomSheet<bool>(
      context: context,
      builder: (ctx) => SafeArea(
        child: Padding(
          padding: const EdgeInsets.fromLTRB(24, 0, 24, 16),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Text('Явцыг цэвэрлэх үү?', textAlign: TextAlign.center, style: Theme.of(ctx).textTheme.headlineSmall),
              const SizedBox(height: 6),
              Text(
                'Эзэмшсэн ${_mastered.length} өгүүлбэр дахин тоглолтод орж ирнэ.',
                textAlign: TextAlign.center,
                style: body(15, color: c.mist300),
              ),
              const SizedBox(height: 20),
              ChunkyButton(label: 'Цэвэрлэх', variant: ChunkyVariant.danger, onPressed: () => Navigator.pop(ctx, true)),
              const SizedBox(height: 6),
              ChunkyButton(label: 'Болих', variant: ChunkyVariant.ghost, onPressed: () => Navigator.pop(ctx, false)),
            ],
          ),
        ),
      ),
    );
    if (ok != true || !mounted) return;
    setState(() => _mastered = {});
    await _store.saveMastered(const {});
    await _quiet(_api.resetSentenceMastery());
  }

  // ── Тоглолтын урсгал ───────────────────────────────────────────────────

  void _cancelTimers() {
    _autoNext?.cancel();
    _autoNext = null;
    _autoCheck?.cancel();
    _autoCheck = null;
  }

  Future<void> _startGame(int lv) async {
    if (_starting) return;
    setState(() => _starting = true);
    var ok = false;
    try {
      // Нэг тоглолт = нэг level-ийн сесс. Эрх дууссан бол эхлэх дэлгэц блоклогч болно.
      ok = await ref.read(playAccessProvider(_game).notifier).begin();
    } finally {
      if (mounted) setState(() => _starting = false);
    }
    if (!mounted) return;
    final list = ok ? pickRoundPuzzles(_data, lv, mastered: _mastered) : const <SentencePuzzle>[];
    if (list.isEmpty) {
      _quit();
      return;
    }
    _overlayTimer?.cancel();
    setState(() {
      _gameId++;
      _level = lv;
      _puzzles = list;
      _score = 0;
      _streak = 0;
      _bestStreak = 0;
      _log = const [];
      _isNewBest = false;
      _serverResult = null;
      _scoreNote = null;
      _overlayReady = true;
      _popupId = 0;
      _phase = _Phase.playing;
    });
    _beginRound(0);
  }

  void _beginRound(int i) {
    _cancelTimers();
    final p = _puzzles[i];
    final ms = roundSeconds(p, _k) * 1000;
    final words = wordsOf(p);
    setState(() {
      _idx = i;
      _words = words;
      _bank = shuffledOrder(p);
      _chosen = const [];
      _bankKeys = {for (var t = 0; t < words.length; t++) t: GlobalKey()};
      _chosenKeys = {for (var t = 0; t < words.length; t++) t: GlobalKey()};
      _arriving.clear();
      _returning.clear();
      _flights = const [];
      _roundState = _RoundState.typing;
      _wrongAttempts = 0;
      _usedTip = false;
      _wrongMsg = null;
      _lastPoints = 0;
      _roundMs = ms;
      _lastTickSec = (ms / 1000).ceil();
    });
    _clock.duration = Duration(milliseconds: ms);
    _clock.forward(from: 0);
  }

  /// Сүүлийн 5 секундэд секунд бүр чичиргээ (вэб: sfx.tick)
  void _onTick() {
    if (_phase != _Phase.playing || _roundState != _RoundState.typing) return;
    final sec = (_remainMs / 1000).ceil();
    if (sec != _lastTickSec) {
      _lastTickSec = sec;
      if (sec <= 5 && sec > 0) HapticFeedback.selectionClick();
    }
  }

  String get _currentAnswer => [for (final i in _chosen) _words[i]].join(' ');

  /// [key]-тэй widget-ийн тэгш өнцөгт play Stack-ийн координатаар
  Rect? _rectOf(GlobalKey? key) {
    final box = key?.currentContext?.findRenderObject();
    final stack = _stackKey.currentContext?.findRenderObject();
    if (box is! RenderBox || stack is! RenderBox || !box.hasSize || !box.attached || !stack.attached) return null;
    return box.localToGlobal(Offset.zero, ancestor: stack) & box.size;
  }

  /// Хавтан байрлалаа олсны дараа (дараагийн frame) нислэг эхлүүлнэ
  void _launch(int tile, Rect from, {required bool toAnswer}) {
    final round = _idx;
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (!mounted || round != _idx) return;
      final to = _rectOf(toAnswer ? _chosenKeys[tile] : _bankKeys[tile]);
      if (to == null) {
        setState(() => (toAnswer ? _arriving : _returning).remove(tile));
        return;
      }
      setState(() => _flights = [
            ..._flights,
            _Flight(id: ++_flightSeq, tile: tile, from: from, to: to, toAnswer: toAnswer),
          ]);
    });
  }

  void _landed(_Flight f) {
    if (!mounted) return;
    setState(() {
      _flights = [for (final x in _flights) if (x.id != f.id) x];
      (f.toAnswer ? _arriving : _returning).remove(f.tile);
    });
  }

  void _tapBank(int tile) {
    if (_roundState != _RoundState.typing || _chosen.contains(tile) || _returning.contains(tile)) return;
    final from = _rectOf(_bankKeys[tile]);
    final list = [..._chosen, tile];
    _autoCheck?.cancel();
    setState(() {
      _chosen = list;
      _wrongMsg = null;
      if (from != null) _arriving.add(tile);
    });
    if (from != null) _launch(tile, from, toAnswer: true);
    if (list.length >= _words.length) {
      // Сүүлийн нүд дүүрсэн — хавтан байрандаа буусны дараа шалгана (хооронд нь өөрчлөгдөөгүй бол)
      _autoCheck = Timer(const Duration(milliseconds: _flightMs + 120), () {
        _autoCheck = null;
        if (identical(_chosen, list)) _submit();
      });
    }
  }

  void _tapChosen(int pos) {
    if (_roundState != _RoundState.typing) return;
    final tile = _chosen[pos];
    if (_arriving.contains(tile)) return;
    final from = _rectOf(_chosenKeys[tile]);
    _autoCheck?.cancel();
    setState(() {
      _chosen = [..._chosen]..removeAt(pos);
      _wrongMsg = null;
      if (from != null) _returning.add(tile);
    });
    if (from != null) _launch(tile, from, toAnswer: false);
  }

  void _submit() {
    final p = _puzzle;
    if (p == null || _phase != _Phase.playing || _roundState != _RoundState.typing) return;
    _autoCheck?.cancel();
    final value = _currentAnswer.trim();
    if (value.isEmpty) return;
    if (isCorrectAnswer(p, value)) {
      _settleCorrect(scoreFor(p, _remainMs, _usedTip, _k), value);
    } else {
      HapticFeedback.heavyImpact();
      setState(() {
        _wrongAttempts++;
        _shakeTick++;
        _wrongMsg = answerHint(p, value);
      });
    }
  }

  void _showTip() {
    if (_roundState != _RoundState.typing || _usedTip) return;
    HapticFeedback.lightImpact();
    setState(() => _usedTip = true);
  }

  void _settleCorrect(int points, String answer) {
    final p = _puzzle!;
    _clock.stop();
    HapticFeedback.mediumImpact();
    final clean = !_usedTip && _wrongAttempts == 0;
    if (clean) _markMastered(p);
    setState(() {
      _roundState = _RoundState.correct;
      _lastPoints = points;
      _popupId++;
      _log = [
        ..._log,
        _RoundLog(puzzle: p, correct: true, points: points, usedTip: _usedTip, answer: answer, clean: clean),
      ];
      _score += points;
      _streak++;
      _bestStreak = max(_bestStreak, _streak);
    });
    _autoNext = Timer(const Duration(milliseconds: _autoNextMs), _goNext);
  }

  void _goNext() {
    if (_phase != _Phase.playing || _roundState != _RoundState.correct) return;
    _cancelTimers();
    final next = _idx + 1;
    if (next >= _puzzles.length) {
      _finish(_log, _score, won: true);
    } else {
      _beginRound(next);
    }
  }

  /// Цаг дууссан → тавцан хагарч робот унана, тоглоом дуусна.
  void _fail() {
    final p = _puzzle;
    if (p == null || _phase != _Phase.playing || _roundState != _RoundState.typing) return;
    _cancelTimers();
    HapticFeedback.heavyImpact();
    final finalLog = [
      ..._log,
      _RoundLog(puzzle: p, correct: false, points: 0, usedTip: _usedTip, answer: _currentAnswer, clean: false),
    ];
    setState(() {
      _log = finalLog;
      _streak = 0;
    });
    _finish(finalLog, _score, won: false);
  }

  void _finish(List<_RoundLog> finalLog, int finalScore, {required bool won}) {
    _cancelTimers();
    _clock.stop();
    final correct = finalLog.where((r) => r.correct).length;
    final isNewBest = _store.saveBestIfBetter((score: finalScore, correct: correct));
    unawaited(_submitScore(finalScore, {
      'correct': correct,
      'won': won,
      'clean': finalLog.where((r) => r.clean).length,
      'maxLevel': won ? _level : _level - 1,
    }));
    if (won) {
      // Level давлаа → дараагийн level нээгдэнэ
      final nextUnlocked = min(_k.levelCount, max(_unlocked, _level + 1));
      if (nextUnlocked != _unlocked) unawaited(_store.saveUnlocked(nextUnlocked));
      _unlocked = nextUnlocked;
      HapticFeedback.heavyImpact();
      // Тэнгэрт салют (дүр зургийн дээгүүр)
      final rnd = Random();
      for (var i = 0; i < 5; i++) {
        _fxTimers.add(Timer(Duration(milliseconds: 120 + i * 330), () {
          if (!mounted) return;
          _confetti.burst(
            origin: Alignment(-0.7 + rnd.nextDouble() * 1.4, -0.92 + rnd.nextDouble() * 0.3),
            count: 46,
            fireworks: true,
          );
        }));
      }
    }
    setState(() {
      _isNewBest = isNewBest;
      _best = _store.loadBest();
      _phase = won ? _Phase.won : _Phase.over;
      _overlayReady = false;
    });
    _overlayTimer?.cancel();
    _overlayTimer = Timer(Duration(milliseconds: won ? _winDelayMs : _gameOverDelayMs), _showResults);
  }

  /// Үр дүнгийн дэлгэц; ялалт / шинэ рекорд бол confetti
  void _showResults() {
    _overlayTimer?.cancel();
    if (!mounted || _overlayReady || (_phase != _Phase.won && _phase != _Phase.over)) return;
    setState(() => _overlayReady = true);
    if (_phase == _Phase.won || _isNewBest) {
      _fxTimers.add(Timer(const Duration(milliseconds: 280), () {
        if (mounted) _confetti.burst(count: 110);
      }));
    }
  }

  Future<void> _submitScore(int score, Map<String, dynamic> meta) async {
    try {
      final res = await _api.submitScore(_game, score, meta: meta);
      if (!mounted) return;
      setState(() {
        _serverResult = res;
        _lbRefresh++;
      });
    } on ApiException catch (e) {
      if (!mounted) return;
      if (e.status == 403 && e.code == noActivePlay) {
        setState(() => _scoreNote = 'Энэ тоглолтын оноо бүртгэгдсэнгүй — тоглолтын эрх олдсонгүй. Дахин тоглож эхлүүлнэ үү.');
        ref.invalidate(playAccessProvider(_game));
      }
    } catch (_) {}
  }

  /// Эхлэх дэлгэц рүү (вэб: quit)
  void _quit() {
    _cancelTimers();
    _overlayTimer?.cancel();
    _clock.stop();
    setState(() {
      _phase = _Phase.idle;
      _chosen = const [];
      _flights = const [];
      _arriving.clear();
      _returning.clear();
      _idx = 0;
      _log = const [];
      _roundState = _RoundState.typing;
      _overlayReady = true;
    });
  }

  /// Тоглолтын дундуур X / системийн "буцах" → баталгаажуулах sheet (цаг түр зогсоно)
  Future<void> _confirmQuit() async {
    final c = context.colors;
    final resume = _clock.isAnimating;
    _clock.stop();
    final leave = await showModalBottomSheet<bool>(
      context: context,
      builder: (ctx) => SafeArea(
        child: Padding(
          padding: const EdgeInsets.fromLTRB(24, 0, 24, 16),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              const Center(child: Robot(size: 84, mood: RobotMood.sad, antenna: RobotPalette.modifier)),
              const SizedBox(height: 10),
              Text('Тоглолтоос гарах уу?', textAlign: TextAlign.center, style: Theme.of(ctx).textTheme.headlineSmall),
              const SizedBox(height: 6),
              Text(
                'Одоо гарвал энэ тоглолтын оноо бүртгэгдэхгүй, тоглолтын эрх буцаж ирэхгүй.',
                textAlign: TextAlign.center,
                style: body(15, color: c.mist300),
              ),
              const SizedBox(height: 20),
              ChunkyButton(label: 'Үргэлжлүүлэх', onPressed: () => Navigator.pop(ctx, false)),
              const SizedBox(height: 6),
              ChunkyButton(label: 'Гарах', variant: ChunkyVariant.ghost, onPressed: () => Navigator.pop(ctx, true)),
            ],
          ),
        ),
      ),
    );
    if (!mounted || _phase != _Phase.playing) return;
    if (leave == true) {
      _quit();
    } else if (resume && _roundState == _RoundState.typing) {
      _clock.forward();
    }
  }

  void _onBack() {
    switch (_phase) {
      case _Phase.idle:
        context.pop();
      case _Phase.playing:
        _confirmQuit();
      case _Phase.over:
      case _Phase.won:
        if (_overlayReady) {
          _quit();
        } else {
          _showResults();
        }
    }
  }

  // ── UI ─────────────────────────────────────────────────────────────────

  @override
  Widget build(BuildContext context) {
    final finished = _phase == _Phase.over || _phase == _Phase.won;
    final String key;
    final Widget child;
    if (_phase == _Phase.idle) {
      key = 'idle';
      child = _startView(context);
    } else if (finished && _overlayReady) {
      key = 'results';
      child = _resultsView(context);
    } else {
      key = 'play';
      child = _playView(context);
    }
    return PopScope(
      canPop: _phase == _Phase.idle,
      onPopInvokedWithResult: (didPop, _) {
        if (!didPop) _onBack();
      },
      child: Stack(
        children: [
          Positioned.fill(
            child: AnimatedSwitcher(
              duration: const Duration(milliseconds: 280),
              layoutBuilder: (current, previous) => Stack(fit: StackFit.expand, children: [...previous, ?current]),
              transitionBuilder: (c, a) => FadeTransition(
                opacity: a,
                child: SlideTransition(position: Tween(begin: const Offset(0, 0.03), end: Offset.zero).animate(a), child: c),
              ),
              child: KeyedSubtree(key: ValueKey(key), child: child),
            ),
          ),
          Positioned.fill(child: ConfettiLayer(controller: _confetti)),
        ],
      ),
    );
  }

  // ── Эхлэх дэлгэц ───────────────────────────────────────────────────────

  Widget _startView(BuildContext context) {
    final c = context.colors;
    final access = ref.watch(playAccessProvider(_game)).value;
    if (access != null && access.exhausted) {
      return Column(
        children: [
          const GameTopBar(game: _game),
          const Padding(
            padding: EdgeInsets.fromLTRB(20, 8, 20, 0),
            child: SceneHero(height: 170, mood: RobotMood.sad, antenna: RobotPalette.danger),
          ),
          Expanded(child: GamePlayBlocker(game: _game, allowance: access, onBack: () => context.pop())),
        ],
      );
    }
    final info = _data.levelInfo(_level);
    final mastery = masteryByLevel(_data, _mastered);
    final lv = mastery[_level - 1];
    final total = _data.allPuzzles.length;

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        const GameTopBar(game: _game),
        Expanded(
          child: ListView(
            padding: const EdgeInsets.fromLTRB(20, 6, 20, 24),
            children: [
              SceneHero(
                height: 248,
                mood: _heroHappy ? RobotMood.happy : RobotMood.idle,
                antenna: _heroHappy ? RobotPalette.modifier : RobotPalette.success,
                onRobotTap: () {
                  HapticFeedback.lightImpact();
                  setState(() => _heroHappy = true);
                  _fxTimers.add(Timer(const Duration(milliseconds: 1400), () {
                    if (mounted) setState(() => _heroHappy = false);
                  }));
                },
                top: Wrap(
                  alignment: WrapAlignment.center,
                  spacing: 6,
                  runSpacing: 4,
                  children: [
                    for (var i = 0; i < _previewWords.length; i++)
                      PopIn(
                        delay: Duration(milliseconds: 150 + i * 90),
                        child: WordTile(word: _previewWords[i].$1, part: _previewWords[i].$2, size: 14),
                      ),
                  ],
                ),
              ),
              const SizedBox(height: 16),
              Text('Өгүүлбэр бүтээх', textAlign: TextAlign.center, style: display(28, color: c.mist50)),
              const SizedBox(height: 4),
              Text(
                'Үгсийг зөв дарааллаар дарж өгүүлбэр бүтээ.',
                textAlign: TextAlign.center,
                style: body(15.5, bold: true, color: c.mist300),
              ),
              const SizedBox(height: 10),
              const Center(child: PartLegend()),
              const SizedBox(height: 22),
              Text('Level сонгох', style: Theme.of(context).textTheme.titleMedium),
              const SizedBox(height: 10),
              _levelGrid(context, mastery),
              const SizedBox(height: 14),
              ChunkyCard(
                padding: const EdgeInsets.all(16),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text('Level $_level · ${info.title}', style: display(17, color: c.mist50)),
                    const SizedBox(height: 4),
                    Text(info.grammar, style: body(14, color: c.mist300)),
                    const SizedBox(height: 12),
                    Row(
                      children: [
                        Expanded(child: RoundedProgress(value: lv.total == 0 ? 0 : lv.done / lv.total, height: 10)),
                        const SizedBox(width: 10),
                        Text('${lv.done}/${lv.total} эзэмшсэн', style: body(13, bold: true, color: c.mist400)),
                      ],
                    ),
                  ],
                ),
              ),
              if (_best != null) ...[
                const SizedBox(height: 12),
                Row(
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: [
                    Icon(Icons.emoji_events_rounded, size: 18, color: c.modifier),
                    const SizedBox(width: 6),
                    Text(
                      'Шилдэг: ${_best!.score} оноо · ${_best!.correct}/${_k.roundsPerGame} тавцан',
                      style: body(14, bold: true, color: c.modifier),
                    ),
                  ],
                ),
              ],
              const SizedBox(height: 22),
              Text('Дүрэм', style: Theme.of(context).textTheme.titleMedium),
              const SizedBox(height: 8),
              for (final rule in [
                'Level $_level — ${info.title}. Роботоо ${_k.roundsPerGame} тавцан давуул; давбал дараагийн level нээгдэнэ.',
                'Цаг дуусвал робот унана. Tip ашиглавал ${_k.pointsWithTip} оноо.',
                'Алдаагүй бүтээсэн өгүүлбэр дахин ирэхгүй.',
                'Эзэмшсэн өгүүлбэр: ${_mastered.length}/$total',
              ])
                Padding(
                  padding: const EdgeInsets.only(bottom: 6),
                  child: Row(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Padding(
                        padding: const EdgeInsets.only(top: 7),
                        child: Container(width: 6, height: 6, decoration: BoxDecoration(color: c.brand, shape: BoxShape.circle)),
                      ),
                      const SizedBox(width: 10),
                      Expanded(child: Text(rule, style: body(14.5, color: c.mist200))),
                    ],
                  ),
                ),
              if (_mastered.isNotEmpty)
                Align(
                  alignment: Alignment.centerLeft,
                  child: TextButton(
                    onPressed: _resetMastered,
                    child: Text(
                      'Эзэмшсэнийг цэвэрлэж бүх өгүүлбэрийг дахин харуулах',
                      style: body(13, color: c.mist500).copyWith(decoration: TextDecoration.underline, decorationColor: c.mist500),
                    ),
                  ),
                ),
              const SizedBox(height: 14),
              SbLeaderboard(refreshKey: _lbRefresh),
            ],
          ),
        ),
        _BottomBar(
          child: ChunkyButton(
            label: 'Тоглох · Level $_level',
            icon: Icons.play_arrow_rounded,
            loading: _starting,
            onPressed: () => _startGame(_level),
          ),
        ),
      ],
    );
  }

  Widget _levelGrid(BuildContext context, List<({int level, int done, int total})> mastery) {
    final c = context.colors;
    return GridView.count(
      crossAxisCount: 5,
      shrinkWrap: true,
      physics: const NeverScrollableScrollPhysics(),
      mainAxisSpacing: 10,
      crossAxisSpacing: 10,
      childAspectRatio: 1.05,
      children: [
        for (final m in mastery)
          Builder(builder: (context) {
            final locked = m.level > _unlocked;
            final active = m.level == _level;
            final k = m.total == 0 ? 0.0 : m.done / m.total;
            return Semantics(
              button: true,
              selected: active,
              enabled: !locked,
              label: locked ? 'Level ${m.level}, түгжээтэй' : 'Level ${m.level}, ${m.done}/${m.total} эзэмшсэн',
              child: GestureDetector(
                onTap: () {
                  if (locked) {
                    ScaffoldMessenger.of(context)
                      ..hideCurrentSnackBar()
                      ..showSnackBar(SnackBar(content: Text('Level ${m.level}: өмнөх level-ийг давбал нээгдэнэ')));
                    return;
                  }
                  HapticFeedback.selectionClick();
                  setState(() => _level = m.level);
                },
                child: AnimatedScale(
                  scale: active ? 1.06 : 1,
                  duration: const Duration(milliseconds: 160),
                  child: AnimatedContainer(
                    duration: const Duration(milliseconds: 160),
                    decoration: BoxDecoration(
                      color: c.ink800,
                      borderRadius: BorderRadius.circular(16),
                      border: Border.all(color: active ? c.brand : c.ink700, width: active ? 3 : 2),
                      boxShadow: [BoxShadow(color: active ? c.brandShade : c.ink700, offset: const Offset(0, 3))],
                    ),
                    clipBehavior: Clip.antiAlias,
                    child: Stack(
                      fit: StackFit.expand,
                      children: [
                        // Ногоон дүүргэлт = эзэмшсэн өгүүлбэрийн хувь
                        Align(
                          alignment: Alignment.bottomCenter,
                          child: FractionallySizedBox(
                            heightFactor: k,
                            widthFactor: 1,
                            child: ColoredBox(color: c.success.withValues(alpha: 0.28)),
                          ),
                        ),
                        Center(
                          child: locked
                              ? Icon(Icons.lock_rounded, size: 20, color: c.mist500)
                              : Text('${m.level}', style: display(20, color: active ? c.brand : c.mist100)),
                        ),
                      ],
                    ),
                  ),
                ),
              ),
            );
          }),
      ],
    );
  }

  // ── Тоглолт ────────────────────────────────────────────────────────────

  Widget _playView(BuildContext context) {
    final c = context.colors;
    final p = _puzzle;
    if (p == null) return const LoadingView();
    final resolved = _roundState != _RoundState.typing || _phase != _Phase.playing;
    final status = switch (_phase) {
      _Phase.over => SceneStatus.fall,
      _Phase.won => SceneStatus.win,
      _ => _roundState == _RoundState.correct ? SceneStatus.correct : SceneStatus.typing,
    };
    final passed = _log.where((r) => r.correct).length;

    return LayoutBuilder(
      builder: (context, box) {
        final sceneH = (box.maxHeight * 0.36).clamp(180.0, 300.0);
        return Stack(
          key: _stackKey,
          children: [
            Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                // ── Дүр зураг + HUD ──
                SizedBox(
                  height: sceneH,
                  child: Stack(
                    fit: StackFit.expand,
                    children: [
                      SentenceScene(
                        key: ValueKey('scene-$_gameId'),
                        total: _k.roundsPerGame,
                        idx: min(_idx, _k.roundsPerGame - 1),
                        passed: passed,
                        status: status,
                        remainMs: () => _remainMs,
                        roundMs: _roundMs,
                        popupId: _popupId,
                        popupText: _lastPoints > 0 ? '+$_lastPoints' : null,
                        comboText: _streak >= 2 ? '${_streak}x COMBO' : null,
                      ),
                      Positioned(
                        left: 8,
                        top: 8,
                        right: 12,
                        child: Row(
                          children: [
                            _HudButton(icon: Icons.close_rounded, tooltip: 'Тоглолтоос гарах', onTap: _onBack),
                            const SizedBox(width: 8),
                            _HudChip(child: Text('Level $_level · ${_idx + 1}/${_k.roundsPerGame}', style: display(13, color: c.mist50))),
                            const Spacer(),
                            _HudChip(
                              child: Row(
                                mainAxisSize: MainAxisSize.min,
                                children: [
                                  Icon(Icons.star_rounded, color: c.modifier, size: 18),
                                  const SizedBox(width: 3),
                                  Text('$_score', style: display(15, color: c.modifier)),
                                ],
                              ),
                            ),
                          ],
                        ),
                      ),
                    ],
                  ),
                ),
                // ── Цагийн гал хамгаалагч ──
                Padding(
                  padding: const EdgeInsets.fromLTRB(16, 10, 16, 0),
                  child: RepaintBoundary(
                    child: AnimatedBuilder(
                      animation: _clock,
                      builder: (context, _) {
                        final f = switch (_phase) {
                          _Phase.over => 0.0,
                          _Phase.won => 1.0,
                          _ => (1 - _clock.value).clamp(0.0, 1.0),
                        };
                        final sec = (_remainMs / 1000).ceil();
                        final urgent = !resolved && _remainMs <= 5000;
                        return Row(
                          children: [
                            Icon(Icons.timer_rounded, size: 18, color: urgent ? c.danger : c.mist400),
                            const SizedBox(width: 8),
                            Expanded(child: TimerFuse(fraction: f, height: 12, track: c.ink700)),
                            const SizedBox(width: 10),
                            SizedBox(
                              width: 42,
                              child: Text(
                                '$secс',
                                textAlign: TextAlign.right,
                                style: display(15, color: urgent ? c.danger : c.mist300),
                              ),
                            ),
                          ],
                        );
                      },
                    ),
                  ),
                ),
                // ── Утга, хариулт, үгийн сан ──
                Expanded(
                  child: LayoutBuilder(
                    builder: (context, area) => SingleChildScrollView(
                      padding: const EdgeInsets.fromLTRB(18, 12, 18, 14),
                      child: ConstrainedBox(
                        constraints: BoxConstraints(minHeight: max(0, area.maxHeight - 26)),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.stretch,
                          mainAxisAlignment: MainAxisAlignment.spaceBetween,
                          children: [
                            Column(
                              crossAxisAlignment: CrossAxisAlignment.stretch,
                              children: [
                                _meaning(context, p),
                                if (_usedTip && _roundState == _RoundState.typing && _phase == _Phase.playing) ...[
                                  const SizedBox(height: 10),
                                  PopIn(child: _tipBox(context, p)),
                                ],
                                const SizedBox(height: 14),
                                _answerArea(context, resolved),
                              ],
                            ),
                            Padding(
                              padding: const EdgeInsets.symmetric(vertical: 16),
                              child: _bankView(context, p, resolved),
                            ),
                            if (!resolved)
                              Text(
                                'Үгийн блок дээр дарж нүдэнд зөв дарааллаар оруул · Нүдэн дээр дарвал хасна · Дүүрвэл шууд шалгана',
                                textAlign: TextAlign.center,
                                style: body(12, color: c.mist500),
                              )
                            else
                              const SizedBox.shrink(),
                          ],
                        ),
                      ),
                    ),
                  ),
                ),
                _playBottomBar(context),
              ],
            ),
            // ── Нисэж буй хавтангууд ──
            for (final f in _flights)
              _FlyingTile(
                key: ValueKey('flight-${f.id}'),
                flight: f,
                word: _words[f.tile],
                part: _partOf(p, f.tile),
                onDone: () => _landed(f),
              ),
          ],
        );
      },
    );
  }

  SentencePart? _partOf(SentencePuzzle p, int i) {
    final parts = p.parts;
    if (parts == null || i >= parts.length) return null;
    return partFromName(parts[i]);
  }

  /// Монгол утга — дээрх роботын яриа (сумтай хөөс)
  Widget _meaning(BuildContext context, SentencePuzzle p) {
    final c = context.colors;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Padding(
          padding: const EdgeInsets.only(left: 34),
          child: CustomPaint(size: const Size(20, 10), painter: _NotchPainter(fill: c.ink800, edge: c.ink700)),
        ),
        Container(
          padding: const EdgeInsets.fromLTRB(16, 10, 16, 13),
          decoration: BoxDecoration(
            color: c.ink800,
            borderRadius: BorderRadius.circular(18),
            border: Border(
              left: BorderSide(color: c.ink700, width: 2),
              right: BorderSide(color: c.ink700, width: 2),
              bottom: BorderSide(color: c.ink700, width: 4),
              top: BorderSide(color: c.ink700, width: 2),
            ),
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: [
                  Text('УТГА', style: display(11.5, color: c.brand).copyWith(letterSpacing: 1.2)),
                  const Spacer(),
                  Text('${wordCount(p)} үг', style: body(12, bold: true, color: c.mist500)),
                ],
              ),
              const SizedBox(height: 3),
              Text(p.mn, style: body(18, bold: true, color: c.mist50, height: 1.32)),
            ],
          ),
        ),
      ],
    );
  }

  Widget _tipBox(BuildContext context, SentencePuzzle p) {
    final c = context.colors;
    return Container(
      padding: const EdgeInsets.fromLTRB(14, 10, 14, 12),
      decoration: BoxDecoration(
        color: c.warning.withValues(alpha: 0.1),
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: c.warning.withValues(alpha: 0.4), width: 2),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Icon(Icons.lightbulb_rounded, size: 18, color: c.warning),
              const SizedBox(width: 6),
              Text('Жишээ', style: display(13.5, color: c.warning)),
            ],
          ),
          const SizedBox(height: 4),
          ColoredSentence(coloredMarkup(p), size: 17),
        ],
      ),
    );
  }

  /// Хариултын мөр: сонгосон үгс + дугаартай хоосон нүднүүд. Буруу бол чичирнэ.
  Widget _answerArea(BuildContext context, bool resolved) {
    final c = context.colors;
    final p = _puzzle!;
    final correct = _roundState == _RoundState.correct || _phase == _Phase.won;
    final wrong = _wrongMsg != null && !correct;
    final failed = _phase == _Phase.over;
    final tone = correct
        ? c.success
        : (wrong || failed)
            ? c.danger
            : null;
    return Shake(
      trigger: _shakeTick,
      child: AnimatedContainer(
        duration: const Duration(milliseconds: 200),
        constraints: const BoxConstraints(minHeight: 76),
        padding: const EdgeInsets.fromLTRB(10, 8, 10, 10),
        decoration: BoxDecoration(
          color: Color.alphaBlend((tone ?? c.ink950).withValues(alpha: 0.07), c.ink950),
          borderRadius: BorderRadius.circular(20),
          border: Border.all(color: tone ?? c.ink700, width: 2),
          boxShadow: tone == null ? null : [BoxShadow(color: tone.withValues(alpha: 0.25), blurRadius: 14)],
        ),
        child: Wrap(
          spacing: 8,
          runSpacing: 4,
          crossAxisAlignment: WrapCrossAlignment.end,
          children: [
            for (var pos = 0; pos < _chosen.length; pos++)
              KeyedSubtree(
                key: _chosenKeys[_chosen[pos]],
                child: Visibility(
                  visible: !_arriving.contains(_chosen[pos]),
                  maintainSize: true,
                  maintainAnimation: true,
                  maintainState: true,
                  child: WordTile(
                    word: _words[_chosen[pos]],
                    part: _partOf(p, _chosen[pos]),
                    tone: correct ? WordTileTone.correct : (wrong ? WordTileTone.wrong : WordTileTone.normal),
                    onTap: resolved ? null : () => _tapChosen(pos),
                  ),
                ),
              ),
            for (var i = _chosen.length; i < _words.length; i++)
              i == _chosen.length && !resolved
                  ? Pulse(scale: 1.07, child: EmptySlot(number: i + 1, next: true))
                  : EmptySlot(number: i + 1, next: false),
          ],
        ),
      ),
    );
  }

  /// Үгийн сан — раунд эхлэхэд дараалан "пүмп" хийж гарна
  Widget _bankView(BuildContext context, SentencePuzzle p, bool resolved) {
    return Wrap(
      alignment: WrapAlignment.center,
      spacing: 10,
      runSpacing: 10,
      children: [
        for (var i = 0; i < _bank.length; i++)
          PopIn(
            key: ValueKey('pop-$_gameId-$_idx-${_bank[i]}'),
            delay: Duration(milliseconds: 120 + i * 55),
            child: KeyedSubtree(
              key: _bankKeys[_bank[i]],
              child: WordTile(
                word: _words[_bank[i]],
                part: _partOf(p, _bank[i]),
                size: 19,
                placeholder: _chosen.contains(_bank[i]) || _returning.contains(_bank[i]),
                onTap: resolved ? null : () => _tapBank(_bank[i]),
              ),
            ),
          ),
      ],
    );
  }

  Widget _playBottomBar(BuildContext context) {
    final c = context.colors;
    if (_phase == _Phase.over || _phase == _Phase.won) {
      final won = _phase == _Phase.won;
      final tone = won ? c.success : c.danger;
      return _BottomBar(
        color: tone.withValues(alpha: 0.12),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Row(
              children: [
                Icon(won ? Icons.flag_rounded : Icons.timer_off_rounded, color: tone, size: 30),
                const SizedBox(width: 10),
                Expanded(child: Text(won ? 'ТУГАНД ХҮРЛЭЭ!' : 'Цаг дууслаа!', style: display(21, color: tone))),
              ],
            ),
            const SizedBox(height: 14),
            ChunkyButton(
              label: 'Үргэлжлүүлэх',
              variant: won ? ChunkyVariant.success : ChunkyVariant.danger,
              onPressed: _showResults,
            ),
          ],
        ),
      );
    }
    if (_roundState == _RoundState.correct) {
      final last = _idx + 1 >= _puzzles.length;
      return _BottomBar(
        color: c.success.withValues(alpha: 0.12),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Row(
              children: [
                Icon(Icons.check_circle_rounded, color: c.success, size: 30),
                const SizedBox(width: 10),
                Text('Зөв!', style: display(22, color: c.success)),
                const SizedBox(width: 10),
                Text('+$_lastPoints оноо${_usedTip ? ' (Tip)' : ''}', style: display(17, color: c.success)),
                const Spacer(),
                if (_streak >= 2) Text('${_streak}x combo', style: display(15, color: c.verb)),
              ],
            ),
            const SizedBox(height: 4),
            Text('Робот дараагийн тавцан руу үсэрч байна...', style: body(13.5, color: c.mist400)),
            const SizedBox(height: 12),
            ChunkyButton(
              label: last ? 'Туг!' : 'Үсрэх',
              trailingIcon: last ? Icons.flag_rounded : Icons.arrow_forward_rounded,
              variant: ChunkyVariant.success,
              onPressed: _goNext,
            ),
          ],
        ),
      );
    }
    return _BottomBar(
      color: _wrongMsg == null ? null : c.danger.withValues(alpha: 0.1),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          if (_wrongMsg != null) ...[
            Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Icon(Icons.cancel_rounded, color: c.danger, size: 24),
                const SizedBox(width: 8),
                Expanded(child: Text(_wrongMsg!, style: body(15, bold: true, color: c.danger))),
              ],
            ),
            const SizedBox(height: 12),
          ],
          Row(
            children: [
              ChunkyButton(
                label: 'Tip',
                icon: Icons.lightbulb_rounded,
                variant: ChunkyVariant.secondary,
                expand: false,
                onPressed: _usedTip ? null : _showTip,
              ),
              const SizedBox(width: 12),
              Expanded(
                child: ChunkyButton(
                  label: 'Шалгах',
                  icon: Icons.check_rounded,
                  onPressed: _chosen.isEmpty ? null : _submit,
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }

  // ── Үр дүн ─────────────────────────────────────────────────────────────

  Widget _resultsView(BuildContext context) {
    final c = context.colors;
    final won = _phase == _Phase.won;
    final correctCount = _log.where((r) => r.correct).length;
    final failed = _log.where((r) => !r.correct).lastOrNull;
    final user = ref.read(authControllerProvider).user;
    final name = (user?.firstName?.trim().isNotEmpty ?? false) ? user!.firstName!.trim() : (user?.displayName ?? '');
    final hasNext = _level < _k.levelCount;
    final tone = won ? c.success : c.danger;

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Expanded(
          child: ListView(
            padding: const EdgeInsets.fromLTRB(20, 14, 20, 20),
            children: [
              SceneHero(
                height: 210,
                mood: won || _isNewBest ? RobotMood.happy : RobotMood.sad,
                antenna: won ? RobotPalette.modifier : RobotPalette.danger,
                flag: won,
              ),
              const SizedBox(height: 16),
              PopIn(
                child: Text(
                  won ? 'ТУГАНД ХҮРЛЭЭ!' : 'Цаг дууслаа!',
                  textAlign: TextAlign.center,
                  style: display(30, color: tone).copyWith(letterSpacing: 0.8),
                ),
              ),
              const SizedBox(height: 8),
              Text(
                won
                    ? 'Баяр хүргэе${name.isEmpty ? '' : ', $name'}! Level $_level-ийн ${_k.roundsPerGame} тавцанг бүгдийг давлаа.'
                        '${hasNext ? ' Level ${_level + 1} нээгдлээ — ${_data.levelInfo(_level + 1).title}.' : ' Бүх level давлаа!'}'
                    : 'Робот level $_level-ийн ${_idx + 1}-р тавцангаас унав. Цаг дуусахаас өмнө өгүүлбэрээ бүтээгээрэй!',
                textAlign: TextAlign.center,
                style: body(15, color: c.mist300),
              ),
              const SizedBox(height: 20),
              Row(
                children: [
                  Expanded(
                    child: PopIn(
                      delay: const Duration(milliseconds: 120),
                      child: ResultStat(label: 'Оноо', value: '$_score', color: c.brand),
                    ),
                  ),
                  const SizedBox(width: 10),
                  Expanded(
                    child: PopIn(
                      delay: const Duration(milliseconds: 220),
                      child: ResultStat(label: 'Level $_level', value: '$correctCount/${_k.roundsPerGame}', color: c.success),
                    ),
                  ),
                  const SizedBox(width: 10),
                  Expanded(
                    child: PopIn(
                      delay: const Duration(milliseconds: 320),
                      child: ResultStat(label: 'Combo', value: '${_bestStreak}x', color: c.verb),
                    ),
                  ),
                ],
              ),
              if (_isNewBest) ...[
                const SizedBox(height: 14),
                Center(
                  child: Pulse(
                    child: Pill(label: 'Шинэ рекорд!', icon: Icons.emoji_events_rounded, color: c.modifier),
                  ),
                ),
              ],
              if (_serverResult != null) ...[
                const SizedBox(height: 10),
                Text(
                  'Leaderboard: #${_serverResult!.rank} · шилдэг ${_serverResult!.best} оноо · ${_serverResult!.plays} тоглолт',
                  textAlign: TextAlign.center,
                  style: body(13.5, bold: true, color: c.mist300),
                ),
              ],
              if (_scoreNote != null) ...[
                const SizedBox(height: 10),
                Text(_scoreNote!, textAlign: TextAlign.center, style: body(13.5, bold: true, color: c.warning)),
              ],
              if (!won && failed != null) ...[
                const SizedBox(height: 18),
                Container(
                  padding: const EdgeInsets.all(14),
                  decoration: BoxDecoration(
                    color: c.danger.withValues(alpha: 0.08),
                    borderRadius: BorderRadius.circular(18),
                    border: Border.all(color: c.danger.withValues(alpha: 0.4), width: 2),
                  ),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text('ЗӨВ ХАРИУЛТ БАЙСАН', style: display(12, color: c.danger).copyWith(letterSpacing: 0.8)),
                      const SizedBox(height: 4),
                      ColoredSentence(coloredMarkup(failed.puzzle), size: 18),
                      const SizedBox(height: 2),
                      Text(failed.puzzle.mn, style: body(14, color: c.mist400)),
                      if (failed.answer.trim().isNotEmpty) ...[
                        const SizedBox(height: 6),
                        Text.rich(
                          TextSpan(
                            text: 'Таны бүтээсэн: ',
                            style: body(13.5, color: c.mist400),
                            children: [TextSpan(text: failed.answer, style: body(13.5, bold: true, color: c.danger))],
                          ),
                        ),
                      ],
                    ],
                  ),
                ),
              ],
              if (won && _log.isNotEmpty) ...[
                const SizedBox(height: 20),
                Text('Бүтээсэн өгүүлбэрүүд', style: Theme.of(context).textTheme.titleMedium),
                const SizedBox(height: 8),
                for (var i = 0; i < _log.length; i++) _logRow(context, i, _log[i]),
              ],
              const SizedBox(height: 18),
              const Center(child: PartLegend()),
              const SizedBox(height: 18),
              SbLeaderboard(refreshKey: _lbRefresh),
            ],
          ),
        ),
        _BottomBar(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              if (won && hasNext) ...[
                ChunkyButton(
                  label: 'Level ${_level + 1} рүү',
                  icon: Icons.play_arrow_rounded,
                  loading: _starting,
                  onPressed: () => _startGame(_level + 1),
                ),
                const SizedBox(height: 8),
                ChunkyButton(
                  label: 'Дахин тоглох',
                  icon: Icons.replay_rounded,
                  variant: ChunkyVariant.secondary,
                  onPressed: _starting ? null : () => _startGame(_level),
                ),
              ] else
                ChunkyButton(
                  label: 'Дахин тоглох',
                  icon: Icons.replay_rounded,
                  loading: _starting,
                  onPressed: () => _startGame(_level),
                ),
              const SizedBox(height: 4),
              ChunkyButton(label: 'Эхлэл рүү', variant: ChunkyVariant.ghost, onPressed: _quit),
            ],
          ),
        ),
      ],
    );
  }

  Widget _logRow(BuildContext context, int i, _RoundLog r) {
    final c = context.colors;
    return PopIn(
      delay: Duration(milliseconds: 80 * i),
      child: Container(
        margin: const EdgeInsets.only(bottom: 8),
        padding: const EdgeInsets.fromLTRB(12, 10, 12, 10),
        decoration: BoxDecoration(
          color: c.ink800,
          borderRadius: BorderRadius.circular(16),
          border: Border.all(color: c.ink700, width: 2),
        ),
        child: Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            SizedBox(width: 24, child: Text('${i + 1}', style: display(14, color: c.mist500))),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  ColoredSentence(coloredMarkup(r.puzzle), size: 15.5),
                  if (r.usedTip || r.clean)
                    Padding(
                      padding: const EdgeInsets.only(top: 2),
                      child: Text(
                        [if (r.usedTip) 'tip', if (r.clean) '✓ эзэмшсэн'].join(' · '),
                        style: body(12, bold: true, color: r.clean ? c.success : c.warning),
                      ),
                    ),
                ],
              ),
            ),
            const SizedBox(width: 8),
            Text('+${r.points}', style: display(15, color: c.success)),
          ],
        ),
      ),
    );
  }
}

/// Үгийн сан ↔ хариултын мөрийн хооронд нисэх хавтан (нуман зам, бага зэрэг томорно)
class _FlyingTile extends StatefulWidget {
  const _FlyingTile({super.key, required this.flight, required this.word, required this.part, required this.onDone});

  final _Flight flight;
  final String word;
  final SentencePart? part;
  final VoidCallback onDone;

  @override
  State<_FlyingTile> createState() => _FlyingTileState();
}

class _FlyingTileState extends State<_FlyingTile> with SingleTickerProviderStateMixin {
  late final AnimationController _c = AnimationController(vsync: this, duration: const Duration(milliseconds: _flightMs))
    ..addStatusListener((s) {
      if (s == AnimationStatus.completed) widget.onDone();
    })
    ..forward();

  @override
  void dispose() {
    _c.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final f = widget.flight;
    return AnimatedBuilder(
      animation: _c,
      builder: (context, child) {
        final k = Curves.easeOutCubic.transform(_c.value);
        final r = Rect.lerp(f.from, f.to, k)!;
        final arc = sin(_c.value * pi) * (f.toAnswer ? -26 : 18);
        return Positioned(
          left: r.left,
          top: r.top + arc,
          width: r.width,
          height: r.height,
          child: Transform.scale(scale: 1 + sin(_c.value * pi) * 0.12, child: child),
        );
      },
      child: IgnorePointer(
        child: FittedBox(
          fit: BoxFit.contain,
          child: WordTile(word: widget.word, part: widget.part, size: f.toAnswer ? 18 : 19),
        ),
      ),
    );
  }
}

/// Дүр зургийн дээрх тунгалаг товч
class _HudButton extends StatelessWidget {
  const _HudButton({required this.icon, required this.tooltip, required this.onTap});

  final IconData icon;
  final String tooltip;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    return Tooltip(
      message: tooltip,
      child: Material(
        color: c.ink900.withValues(alpha: 0.78),
        shape: CircleBorder(side: BorderSide(color: c.ink600, width: 1.5)),
        child: InkWell(
          customBorder: const CircleBorder(),
          onTap: onTap,
          child: SizedBox(width: 40, height: 40, child: Icon(icon, size: 24, color: c.mist200)),
        ),
      ),
    );
  }
}

class _HudChip extends StatelessWidget {
  const _HudChip({required this.child});

  final Widget child;

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 7),
      decoration: BoxDecoration(
        color: c.ink900.withValues(alpha: 0.78),
        borderRadius: BorderRadius.circular(99),
        border: Border.all(color: c.ink600, width: 1.5),
      ),
      child: child,
    );
  }
}

/// Утгын хөөсний сум (дээрх робот руу заана)
class _NotchPainter extends CustomPainter {
  _NotchPainter({required this.fill, required this.edge});

  final Color fill;
  final Color edge;

  @override
  void paint(Canvas canvas, Size size) {
    final path = Path()
      ..moveTo(0, size.height + 1)
      ..lineTo(size.width / 2, 0)
      ..lineTo(size.width, size.height + 1)
      ..close();
    canvas.drawPath(path, Paint()..color = fill);
    canvas.drawPath(
      Path()
        ..moveTo(0, size.height)
        ..lineTo(size.width / 2, 0)
        ..lineTo(size.width, size.height),
      Paint()
        ..color = edge
        ..style = PaintingStyle.stroke
        ..strokeWidth = 2,
    );
  }

  @override
  bool shouldRepaint(_NotchPainter old) => old.fill != fill || old.edge != edge;
}

class _BottomBar extends StatelessWidget {
  const _BottomBar({required this.child, this.color});

  final Widget child;
  final Color? color;

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    return AnimatedContainer(
      duration: const Duration(milliseconds: 200),
      padding: const EdgeInsets.fromLTRB(20, 14, 20, 14),
      decoration: BoxDecoration(
        color: color == null ? c.ink900 : Color.alphaBlend(color!, c.ink900),
        border: Border(top: BorderSide(color: c.ink700, width: 2)),
      ),
      child: child,
    );
  }
}
