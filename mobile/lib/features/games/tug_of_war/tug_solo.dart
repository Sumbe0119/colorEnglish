import 'dart:async';

import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:material_ui/material_ui.dart';

import '../../../core/providers.dart';
import '../../../core/theme/app_colors.dart';
import '../../../core/theme/app_theme.dart';
import '../../../core/widgets/chunky_button.dart';
import '../../auth/auth_controller.dart';
import '../core/art/art.dart';
import '../core/game_widgets.dart';
import '../core/games_api.dart';
import '../core/play_access.dart';
import 'tug_data.dart';
import 'tug_logic.dart';
import 'tug_scene.dart';
import 'tug_widgets.dart';

enum _Phase { select, countdown, playing, finished }

const _resultsDelayMs = 1600;

/// Ганцаарчилсан горим: тоглогч vs бот (вэб: components/tug-of-war/solo-tug.tsx).
/// Бот өөрийн асуултад санамсаргүй хугацааны дараа профайлынхаа магадлалаар хариулна; зөв бол олс өөр тийшээ татна.
/// Тоглолт бүрийн өмнө begin() (POST /games/plays), дуусахад оноог илгээнэ.
class SoloTug extends ConsumerStatefulWidget {
  const SoloTug({super.key, required this.bank, required this.modeSwitch});

  final TugBank bank;
  final Widget modeSwitch;

  @override
  ConsumerState<SoloTug> createState() => _SoloTugState();
}

class _SoloTugState extends ConsumerState<SoloTug> {
  static const _game = GameKind.tugOfWar;

  late final TugStorage _storage = TugStorage(ref.read(prefsProvider));
  late TugPrefs _prefs = _storage.loadPrefs();
  late TugBest _best = _storage.loadBest();

  _Phase _phase = _Phase.select;
  bool _starting = false;
  String _botName = 'Бот';
  List<TugQuestion> _list = const [];
  int _myIdx = 0;
  int _botIdx = 0;
  TugQuestion? _myQ;
  TugQuestion? _botQ;
  CardFeedback? _myFb;
  CardFeedback? _botFb;
  bool _botThinking = false;
  int _myCorrect = 0;
  int _botCorrect = 0;
  int _myWrong = 0;
  bool _locked = false;
  double _pos = 0;
  final _pulls = {Team.red: 0, Team.blue: 0};
  final _trips = {Team.red: 0, Team.blue: 0};
  String? _countdown;

  // Цаг
  int _endAt = 0;
  int _remainMs = 0;
  int _lastUrgentSec = -1;
  Timer? _ticker;
  final _timers = <Timer>[];
  final _confetti = ConfettiController();
  int _myRound = 0;

  // Дүн
  Winner? _winner;
  FinishReason? _reason;
  int _score = 0;
  bool _isNewBest = false;
  SubmitScoreResult? _serverResult;
  bool _showResults = false;
  int _lbKey = 0;

  Team get _team => _prefs.team;
  Team get _botTeam => _team.other;
  Difficulty get _difficulty => _prefs.difficulty;
  int get _duration => _prefs.duration;
  int get _now => DateTime.now().millisecondsSinceEpoch;

  void _later(void Function() fn, int ms) {
    _timers.add(Timer(Duration(milliseconds: ms), () {
      if (mounted) fn();
    }));
  }

  void _clearTimers() {
    for (final t in _timers) {
      t.cancel();
    }
    _timers.clear();
    _ticker?.cancel();
    _ticker = null;
  }

  @override
  void dispose() {
    _clearTimers();
    _confetti.dispose();
    super.dispose();
  }

  void _setPrefs(TugPrefs p) => setState(() => _prefs = p);

  // ── Дуусах ──
  void _finish(Winner w, FinishReason why) {
    if (_phase == _Phase.finished) return;
    _clearTimers();
    final won = w == Winner.of(_team);
    final s = tugScore(_myCorrect, won, _difficulty);
    final newBest = _storage.recordBest(s, won);
    setState(() {
      _phase = _Phase.finished;
      _winner = w;
      _reason = why;
      _botThinking = false;
      _countdown = null;
      _score = s;
      _isNewBest = newBest;
      _best = _storage.loadBest();
    });
    won ? HapticFeedback.heavyImpact() : HapticFeedback.mediumImpact();
    if (won) {
      _confetti.burst(origin: const Alignment(0, -0.6));
      _later(() => _confetti.burst(origin: Alignment(_team == Team.red ? -0.5 : 0.5, -0.75), count: 60, fireworks: true), 450);
    }
    ref
        .read(gamesApiProvider)
        .submitScore(_game, s, meta: {
          'mode': 'solo',
          'difficulty': _difficulty.name,
          'team': _team.name,
          'won': won,
          'draw': w == Winner.draw,
          'correct': _myCorrect,
          'wrong': _myWrong,
          'durationSec': _duration,
          'reason': why.name,
        })
        .then((res) {
          if (mounted) setState(() => _serverResult = res);
        })
        .catchError((_) {})
        .whenComplete(() {
          if (mounted) setState(() => _lbKey++);
        });
    _later(() => setState(() => _showResults = true), _resultsDelayMs);
  }

  /// Олсыг тухайн баг руу татна; шугам давбал тоглоом дуусна.
  bool _pullFor(Team t) {
    _pos = pullPos(_pos, t);
    _pulls[t] = _pulls[t]! + 1;
    final w = winnerByLine(_pos);
    if (w != null) _later(() => _finish(Winner.of(w), FinishReason.line), 350);
    return w != null;
  }

  // ── Бот ──
  void _scheduleBot() {
    if (_phase != _Phase.playing) return;
    final q = _list[_botIdx % _list.length];
    final plan = planBotAnswer(widget.bank.botProfile(_difficulty), q);
    setState(() {
      _botQ = q;
      _botFb = null;
      _botThinking = true;
    });
    _later(() {
      if (_phase != _Phase.playing) return;
      var ended = false;
      setState(() {
        _botThinking = false;
        _botFb = (option: plan.option, correct: plan.correct, answer: q.answer);
        _botIdx++;
        if (plan.correct) {
          _botCorrect++;
          ended = _pullFor(_botTeam);
        } else {
          _trips[_botTeam] = _trips[_botTeam]! + 1;
        }
      });
      if (!ended) _later(_scheduleBot, plan.correct ? correctLockMs + 400 : wrongLockMs);
    }, plan.delayMs);
  }

  // ── Тоглогч ──
  void _nextMine() => setState(() {
        _myRound++;
        _myQ = _list[_myIdx % _list.length];
        _myFb = null;
        _locked = false;
      });

  void _onPick(int option) {
    final q = _myQ;
    if (_phase != _Phase.playing || _locked || q == null) return;
    final correct = option == q.answer;
    var ended = false;
    correct ? HapticFeedback.lightImpact() : HapticFeedback.heavyImpact();
    setState(() {
      _locked = true;
      _myFb = (option: option, correct: correct, answer: q.answer);
      _myIdx++;
      if (correct) {
        _myCorrect++;
        ended = _pullFor(_team);
      } else {
        _myWrong++;
        _trips[_team] = _trips[_team]! + 1;
      }
    });
    if (!ended) _later(_nextMine, correct ? correctLockMs : wrongLockMs);
  }

  // ── Цаг ──
  void _tick() {
    if (!mounted || _phase != _Phase.playing) return;
    final remain = _endAt - _now;
    final sec = (remain / 1000).ceil();
    if (remain <= 10000 && sec > 0 && sec != _lastUrgentSec) {
      _lastUrgentSec = sec;
      HapticFeedback.selectionClick();
    }
    setState(() => _remainMs = remain);
    if (remain <= 0) _finish(winnerByTime(_pos), FinishReason.time);
  }

  Future<void> _start() async {
    if (_starting) return;
    // Тоглолтын эрх: POST /games/plays (оноо илгээхэд шаардлагатай). Эрхгүй бол сонголтын дэлгэц рүү — блоклогч гарна.
    _starting = true;
    final allowed = await ref.read(playAccessProvider(_game).notifier).begin().whenComplete(() => _starting = false);
    if (!mounted) return;
    _clearTimers();
    if (!allowed) {
      setState(() => _phase = _Phase.select);
      return;
    }
    _storage.savePrefs(_prefs);
    // Нэг жагсаалт: тоглогч эхнээс, бот голоос эхэлнэ (ижил асуулт зэрэг гарахгүй)
    _list = pickQuestions(widget.bank, _difficulty);
    setState(() {
      _myIdx = 0;
      _botIdx = _list.length ~/ 2;
      _myCorrect = 0;
      _botCorrect = 0;
      _myWrong = 0;
      _pos = 0;
      _lastUrgentSec = -1;
      _myFb = null;
      _botFb = null;
      _botThinking = false;
      _winner = null;
      _reason = null;
      _score = 0;
      _isNewBest = false;
      _serverResult = null;
      _showResults = false;
      _botName = widget.bank.randomBotName();
      _myQ = _list.first;
      _myRound++;
      _botQ = _list[_botIdx];
      _locked = true;
      _remainMs = _duration * 1000;
      _phase = _Phase.countdown;
      _countdown = '3';
    });
    HapticFeedback.selectionClick();
    for (final (i, s) in ['2', '1'].indexed) {
      _later(() {
        HapticFeedback.selectionClick();
        setState(() => _countdown = s);
      }, (i + 1) * 1000);
    }
    _later(() {
      HapticFeedback.mediumImpact();
      setState(() => _countdown = 'GO!');
    }, 3000);
    _later(() {
      _endAt = _now + _duration * 1000;
      setState(() {
        _phase = _Phase.playing;
        _locked = false;
      });
      _ticker = Timer.periodic(const Duration(milliseconds: 100), (_) => _tick());
      _scheduleBot();
    }, countdownMs);
    _later(() => setState(() => _countdown = null), countdownMs + 450);
  }

  void _quit() {
    _clearTimers();
    setState(() {
      _phase = _Phase.select;
      _myQ = null;
      _botQ = null;
      _myFb = null;
      _botFb = null;
      _showResults = false;
      _countdown = null;
      _pos = 0;
    });
  }

  Future<void> _confirmQuit() async {
    if (_phase == _Phase.finished) return _quit();
    if (await confirmLeaveMatch(context, message: 'Одоо гарвал энэ тоглолт тоологдохгүй.') && mounted) _quit();
  }

  // ───────────────────────── UI ─────────────────────────

  @override
  Widget build(BuildContext context) {
    final inGame = _phase != _Phase.select;
    return PopScope(
      canPop: !inGame,
      onPopInvokedWithResult: (didPop, _) {
        if (!didPop) _showResults ? _quit() : _confirmQuit();
      },
      child: Stack(
        children: [
          Positioned.fill(
            child: AnimatedSwitcher(
              duration: const Duration(milliseconds: 220),
              child: KeyedSubtree(
                key: ValueKey(!inGame ? 'menu' : (_showResults ? 'results' : 'game')),
                child: !inGame ? _menu(context) : (_showResults ? _results(context) : _gameView(context)),
              ),
            ),
          ),
          Positioned.fill(child: ConfettiLayer(controller: _confetti)),
        ],
      ),
    );
  }

  Widget _menu(BuildContext context) {
    final c = context.colors;
    final access = ref.watch(playAccessProvider(_game)).value;
    if (access != null && access.exhausted) {
      return Column(
        children: [
          const GameTopBar(game: _game),
          Padding(padding: const EdgeInsets.symmetric(horizontal: 20), child: widget.modeSwitch),
          Expanded(child: GamePlayBlocker(game: _game, allowance: access, onBack: () => context.pop())),
        ],
      );
    }
    final bot = widget.bank.botProfile(_difficulty);
    return Column(
      children: [
        const GameTopBar(game: _game),
        Expanded(
          child: ListView(
            padding: const EdgeInsets.fromLTRB(20, 4, 20, 24),
            children: [
              widget.modeSwitch,
              const SizedBox(height: 14),
              const TugArena.demo(),
              const SizedBox(height: 14),
              Text('ОЛС ТАТАХ', textAlign: TextAlign.center, style: display(30, color: c.mist50).copyWith(letterSpacing: 1.5)),
              const SizedBox(height: 4),
              Text('Өгүүлбэрийг зөв нөхөж олсыг өөр тийшээ тат!',
                  textAlign: TextAlign.center, style: body(15, color: c.mist300)),
              const SizedBox(height: 22),
              const TugSectionLabel('Баг'),
              Row(
                children: [
                  for (final t in Team.values) ...[
                    if (t == Team.blue) const SizedBox(width: 10),
                    Expanded(
                      child: TeamTile(
                        team: t,
                        selected: _team == t,
                        onTap: () => _setPrefs(TugPrefs(team: t, difficulty: _difficulty, duration: _duration)),
                      ),
                    ),
                  ],
                ],
              ),
              const SizedBox(height: 18),
              TugSectionLabel('Ботын түвшин', trailing: Text(bot.hint, style: body(12.5, color: c.mist400))),
              ChoiceRow<Difficulty>(
                items: Difficulty.values,
                value: _difficulty,
                label: (d) => d.label,
                onChanged: (d) => _setPrefs(TugPrefs(team: _team, difficulty: d, duration: _duration)),
              ),
              const SizedBox(height: 18),
              const TugSectionLabel('Хугацаа'),
              ChoiceRow<int>(
                items: [for (final d in tugDurations) d.value],
                value: _duration,
                label: durationLabel,
                onChanged: (d) => _setPrefs(TugPrefs(team: _team, difficulty: _difficulty, duration: d)),
              ),
              const SizedBox(height: 26),
              ChunkyButton(label: 'Тоглох', icon: Icons.play_arrow_rounded, loading: _starting, onPressed: _start),
              if (_best.plays > 0) ...[
                const SizedBox(height: 14),
                TugNote('Шилдэг: ${_best.score} оноо · ${_best.wins}/${_best.plays} ялалт',
                    icon: Icons.emoji_events_rounded, color: c.modifier),
              ],
              const SizedBox(height: 8),
              const TugRulesCard(
                rules: [
                  'Өгүүлбэрийн хоосон зайг 4 сонголтоос зөв нөх — олс таны тал руу татагдана.',
                  'Улаан тууз таны шугамыг давбал хожно; цаг дуусвал тууз аль талд байгаа нь хожно.',
                ],
              ),
            ],
          ),
        ),
      ],
    );
  }

  Widget _gameView(BuildContext context) {
    final c = context.colors;
    final playerName = ref.watch(authControllerProvider).user?.displayName ?? 'Та';
    final total = _duration * 1000;
    final remain = _phase == _Phase.countdown ? total : _remainMs;
    return Stack(
      children: [
        Column(
          children: [
            GameTopBar(
              game: _game,
              title: 'Бот: ${_difficulty.label} · ${durationLabel(_duration)}',
              onClose: _confirmQuit,
              trailing: const SizedBox.shrink(),
            ),
            Padding(
              padding: const EdgeInsets.fromLTRB(16, 0, 16, 0),
              child: TugArena(
                running: _phase == _Phase.playing,
                pos: _pos,
                redName: _team == Team.red ? playerName : _botName,
                blueName: _team == Team.blue ? playerName : _botName,
                redScore: _team == Team.red ? _myCorrect : _botCorrect,
                blueScore: _team == Team.blue ? _myCorrect : _botCorrect,
                myTeam: _team,
                timeText: formatClock(remain),
                timeFraction: total == 0 ? 0 : remain / total,
                urgent: _phase == _Phase.playing && remain <= 10000,
                redPulls: _pulls[Team.red]!,
                bluePulls: _pulls[Team.blue]!,
                redStumbles: _trips[Team.red]!,
                blueStumbles: _trips[Team.blue]!,
                winner: _winner,
              ),
            ),
            Expanded(
              child: ListView(
                padding: const EdgeInsets.fromLTRB(16, 12, 16, 20),
                children: [
                  OpponentStrip(
                    team: _botTeam,
                    name: _botName,
                    tag: 'БОТ',
                    question: _botQ,
                    feedback: _botFb,
                    thinking: _phase == _Phase.playing && _botThinking,
                    tripTick: _trips[_botTeam]!,
                  ),
                  const SizedBox(height: 14),
                  QuestionPanel(
                    team: _team,
                    question: _myQ,
                    feedback: _myFb,
                    enabled: _phase == _Phase.playing && !_locked,
                    onPick: _onPick,
                    round: _myRound,
                    wrongTick: _myWrong,
                  ),
                ],
              ),
            ),
          ],
        ),
        Positioned.fill(child: CountdownOverlay(label: _countdown)),
        if (_phase == _Phase.finished && _winner != null)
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
                      border: Border.all(color: _winner == Winner.of(_team) ? c.success : c.ink600, width: 3),
                    ),
                    child: Text(
                      _winner == Winner.of(_team) ? 'ТА ХОЖЛОО!' : (_winner == Winner.draw ? 'ТЭНЦЭЭ' : 'ХОЖИГДЛОО'),
                      style: display(26, color: _winner == Winner.of(_team) ? c.success : (_winner == Winner.draw ? c.modifier : c.danger)),
                    ),
                  ),
                ),
              ),
            ),
          ),
      ],
    );
  }

  String _reasonText() {
    final w = _winner;
    final String head;
    if (_reason == FinishReason.line) {
      head = w == Winner.of(_team)
          ? 'Тууз ${_team.label.toLowerCase()}ийн шугамыг давлаа.'
          : 'Тууз ${_botTeam.label.toLowerCase()}ийн шугамыг давлаа.';
    } else if (w == Winner.draw) {
      head = 'Хугацаа дуусахад тууз яг голд байлаа.';
    } else {
      head = 'Хугацаа дууслаа — тууз ${w?.team?.adjective ?? ''} талд байлаа.';
    }
    return '$head Бот: ${_difficulty.label}.';
  }

  Widget _results(BuildContext context) {
    final c = context.colors;
    final won = _winner == Winner.of(_team);
    final blocked = ref.watch(playAccessProvider(_game)).value?.exhausted ?? false;
    final r = _serverResult;
    return Column(
      children: [
        GameTopBar(game: _game, onClose: () => context.pop()),
        Expanded(
          child: TugResultView(
            won: won,
            draw: _winner == Winner.draw,
            myTeam: _team,
            reasonText: _reasonText(),
            score: _score,
            myCorrect: _myCorrect,
            myWrong: _myWrong,
            oppName: _botName,
            oppCorrect: _botCorrect,
            leaderboardKey: _lbKey,
            notes: [
              if (_isNewBest) TugNote('Шинэ рекорд!', icon: Icons.emoji_events_rounded, color: c.modifier),
              if (r != null) TugNote('Leaderboard: #${r.rank} · шилдэг ${r.best} оноо · ${r.plays} тоглолт', color: c.brand),
            ],
            actions: blocked
                ? [ChunkyButton(label: 'Цааш', trailingIcon: Icons.arrow_forward_rounded, onPressed: _quit)]
                : [
                    ChunkyButton(label: 'Дахин тоглох', icon: Icons.replay_rounded, loading: _starting, onPressed: _start),
                    const SizedBox(height: 8),
                    ChunkyButton(label: 'Эхлэл рүү', variant: ChunkyVariant.secondary, onPressed: _quit),
                  ],
          ),
        ),
      ],
    );
  }
}
