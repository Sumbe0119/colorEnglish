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
import '../../../core/widgets/common.dart';
import '../../auth/auth_controller.dart';
import '../core/art/art.dart';
import '../core/game_widgets.dart';
import '../core/games_api.dart';
import '../core/play_access.dart';
import 'race_scene.dart';
import 'type_rush_data.dart';
import 'type_rush_logic.dart';
import 'type_rush_widgets.dart';

/// Ганцаарчилсан горим: тоглогч + 4 бот (вэб: components/type-rush/solo-race.tsx).
/// Уралдаан бүрийн өмнө begin() (POST /games/plays), бариа хүрвэл WPM-ийг оноо болгон илгээнэ.
class SoloRace extends ConsumerStatefulWidget {
  const SoloRace({super.key, required this.content, required this.onMode});

  final TypeRushContent content;
  final ValueChanged<RaceMode> onMode;

  @override
  ConsumerState<SoloRace> createState() => _SoloRaceState();
}

enum _Phase { select, countdown, racing, finished }

class _Bot {
  _Bot(this.profile, this.lane, this.name);

  final BotProfile profile;
  final int lane;
  final String name;
  double? finishedAt;
}

/// Бариа хүрсний дараа үр дүн гарах хүртэлх хугацаа
const _resultsDelay = Duration(milliseconds: 1500);

class _SoloRaceState extends ConsumerState<SoloRace> with SingleTickerProviderStateMixin {
  late final Ticker _ticker = createTicker(_onTick);
  final _mono = Stopwatch()..start();
  final _race = Stopwatch();
  late final RaceProgress _progress = RaceProgress(widget.content.lanes);
  final _hud = RaceHud();
  final _engine = TypingEngine();
  final _input = TextEditingController();
  final _focus = FocusNode();
  final _custom = TextEditingController();
  final List<Timer> _timers = [];

  _Phase _phase = _Phase.select;
  String _level = 'A1';
  int _limit = 0;
  int _carIdx = 1;
  String _text = '';
  List<_Bot> _bots = [];
  double? _finishMs;
  bool _timedOut = false;
  bool _urgent = false;
  int _liveWpm = 0;
  BestRecord? _best;
  bool _isNewBest = false;
  SubmitScoreResult? _serverResult;
  int _rank = 1;
  bool _resultsReady = false;
  bool _starting = false;

  /// Уралдаан дууссан (бариа эсвэл цаг) — давхар дуудахаас сэргийлнэ
  bool _done = false;
  int _correct = 0;
  double _lastWpmAt = 0;

  // Бичих самбарын хөдөлгөөн (алдаа → чичрэх, үг → цохилт, хурдан үг → WPM хөвөх)
  int _errorTick = 0;
  int _wordTick = 0;
  String? _burst;
  int _lastTickSec = -1;

  // Өөрийн өгүүлбэр
  bool _useCustom = false;
  String? _customError;
  bool _customRace = false;
  bool _settingsOpen = false;

  TypeRushContent get _c => widget.content;
  TypeRushLocalStore get _store => ref.read(typeRushLocalStoreProvider);
  double get _now => _mono.elapsedMicroseconds / 1000;
  double get _elapsed => _race.elapsedMicroseconds / 1000;
  bool get _inRace => _phase == _Phase.countdown || _phase == _Phase.racing;

  @override
  void initState() {
    super.initState();
    _custom.text = _store.loadCustomText();
    _best = _store.loadBest(_level, _limit);
  }

  @override
  void dispose() {
    _cancelTimers();
    _ticker.dispose();
    _progress.dispose();
    _hud.dispose();
    _input.dispose();
    _focus.dispose();
    _custom.dispose();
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

  /// TextField дараагийн кадрт мод руу орсны дараа фокуслана
  void _requestFocus() => WidgetsBinding.instance.addPostFrameCallback((_) {
        if (mounted) _focus.requestFocus();
      });

  void _syncInput(String text) =>
      _input.value = TextEditingValue(text: text, selection: TextSelection.collapsed(offset: text.length));

  void _reloadBest() => _best = _store.loadBest(_level, _limit);

  // ---------- Уралдаан ----------

  Future<void> _startRace() async {
    if (_starting) return;
    final String next;
    if (_useCustom) {
      final check = validateCustomText(_custom.text, min: _c.customTextMin, max: _c.customTextMax);
      if (!check.ok) {
        setState(() {
          _customError = check.error ?? 'Өгүүлбэр буруу байна.';
          _settingsOpen = true;
          _phase = _Phase.select;
        });
        return;
      }
      next = check.text;
      _store.saveCustomText(_custom.text);
      _customError = null;
    } else {
      next = buildRaceText(_c, _level, avoid: _text, limit: _limit);
    }

    // Тоглолтын эрх: POST /games/plays (оноо илгээхэд шаардлагатай). Эрхгүй бол сонголт руу — блоклогч гарна.
    setState(() => _starting = true);
    final allowed = await ref.read(playAccessProvider(GameKind.typeRush).notifier).begin();
    if (!mounted) return;
    if (!allowed) {
      setState(() {
        _starting = false;
        _phase = _Phase.select;
      });
      return;
    }

    final count = _c.lanes - 1;
    final profiles = buildBotProfiles(_c.level(_level), count);
    final names = pickBotNames(_c.botNames, count);
    final lanes = [for (var i = 0; i < _c.lanes; i++) if (i != _carIdx) i];

    _cancelTimers();
    _ticker.stop();
    _race
      ..stop()
      ..reset();
    _text = next;
    _bots = [for (var i = 0; i < lanes.length; i++) _Bot(profiles[i], lanes[i], names[i % names.length])];
    _engine.reset(next, _now);
    _burst = null;
    _syncInput('');
    _correct = 0;
    _done = false;
    _progress.resetAll();
    _hud.reset(timerMs: _limit * 1000.0, fraction: _limit > 0 ? 1 : null);
    setState(() {
      _starting = false;
      _finishMs = null;
      _timedOut = false;
      _urgent = false;
      _isNewBest = false;
      _serverResult = null;
      _liveWpm = 0;
      _rank = 1;
      _resultsReady = false;
      _customRace = _useCustom;
      _phase = _Phase.countdown;
    });
    // Гар countdown-ы үед нээгдэж, GO болохоос өмнө дэлгэц тогтворжино
    _requestFocus();
    _runCountdown();
  }

  /// 3 → 2 → 1 → GO (вэбтэй ижил хугацаа), дараа нь racing
  void _runCountdown() {
    _hud.setCountdown('3');
    HapticFeedback.selectionClick();
    _after(800, () {
      _hud.setCountdown('2');
      HapticFeedback.selectionClick();
    });
    _after(1600, () {
      _hud.setCountdown('1');
      HapticFeedback.selectionClick();
    });
    _after(2400, () {
      _hud.setCountdown('GO');
      HapticFeedback.mediumImpact();
    });
    _after(2700, _go);
    _after(3200, () => _hud.setCountdown(null));
  }

  void _go() {
    if (_phase != _Phase.countdown) return;
    _race
      ..reset()
      ..start();
    _engine.markStart(_now);
    _lastWpmAt = 0;
    _lastTickSec = -1;
    setState(() => _phase = _Phase.racing);
    _requestFocus();
    if (!_ticker.isActive) _ticker.start();
  }

  void _onTyped(String value) {
    if (_phase != _Phase.racing || _done) {
      // Countdown-ы үед бичсэнийг тооцохгүй
      if (_input.text != _engine.typed) _syncInput(_engine.typed);
      return;
    }
    final step = _engine.input(value, _now);
    if (step == null) return;
    if (_input.text != _engine.typed) _syncInput(_engine.typed);
    _correct = step.correct;
    _progress
      ..set(_carIdx, step.total == 0 ? 0 : step.correct / step.total)
      ..commit();
    _hud.update(accuracy: _engine.accuracy);
    final cps = step.wordCps;
    if (step.newError) {
      HapticFeedback.mediumImpact();
      _errorTick++;
    } else if (cps != null) {
      HapticFeedback.selectionClick();
      _progress.wordDone(_carIdx, cps);
      _wordTick++;
      // 5 тэмдэгт = 1 үг → тэмдэгт/сек × 12 = тэр үгийн WPM
      _burst = cps >= 3.5 ? '${jsRound(cps * 12)} WPM' : null;
    }
    setState(() {});
    if (step.finished) _finishRace();
  }

  void _onTick(Duration _) {
    final elapsed = _elapsed;
    final total = max(1, _text.length);
    final limitMs = _limit * 1000;

    if (_phase == _Phase.racing && !_done) {
      if (limitMs > 0) {
        final remain = max(0.0, limitMs - elapsed);
        _hud.update(timerMs: remain, fraction: remain / limitMs);
        final sec = (remain / 1000).ceil();
        if (sec <= 5 && sec > 0 && sec != _lastTickSec) {
          _lastTickSec = sec;
          HapticFeedback.lightImpact();
        }
        if (remain <= 0) {
          _timeUp();
          return;
        }
      } else {
        _hud.update(timerMs: elapsed);
      }
      if (elapsed - _lastWpmAt > 250) {
        _lastWpmAt = elapsed;
        _liveWpm = computeWpm(_correct, elapsed);
        _hud.update(wpm: _liveWpm);
        if (limitMs > 0) {
          final danger = limitMs - elapsed <= 5000;
          _hud.update(urgent: danger);
          if (danger != _urgent) setState(() => _urgent = danger);
        }
      }
    }

    var changed = false;
    for (final bot in _bots) {
      if (bot.finishedAt != null) continue;
      final p = bot.profile;
      final chars = botCharsAt(p.wpm, p.delay, p.phase, elapsed);
      _progress.set(bot.lane, min(1, chars / total));
      if (chars >= total) {
        bot.finishedAt = elapsed;
        changed = true;
      }
    }
    _progress.commit();
    if (changed) setState(() {});

    final allDone = _bots.every((b) => b.finishedAt != null);
    if ((_phase == _Phase.finished && allDone) || elapsed > 240000) _ticker.stop();
  }

  void _finishRace() {
    if (_done) return;
    _done = true;
    final ms = _elapsed;
    final place = 1 + _bots.where((b) => b.finishedAt != null && b.finishedAt! < ms).length;
    final wpm = computeWpm(_text.length, ms);
    _progress
      ..set(_carIdx, 1)
      ..commit();
    _hud.update(timerMs: ms, wpm: wpm, urgent: false);
    place == 1 ? HapticFeedback.heavyImpact() : HapticFeedback.mediumImpact();
    // Өөрийн өгүүлбэрээр уралдсан бол рекордод тооцохгүй (текстийн урт өөр өөр)
    final newBest = !_customRace && _store.saveBestIfBetter(_level, _limit, BestRecord(ms, wpm));
    _focus.unfocus();
    setState(() {
      _finishMs = ms;
      _rank = place;
      _phase = _Phase.finished;
      _urgent = false;
      _liveWpm = wpm;
      _isNewBest = newBest;
      _reloadBest();
    });
    _after(_resultsDelay.inMilliseconds, () => setState(() => _resultsReady = true));
    if (!_customRace) _submitScore(wpm, ms, place);
  }

  /// Leaderboard: WPM-ийг серверт бүртгэнэ (алдаа бол чимээгүй)
  Future<void> _submitScore(int wpm, double ms, int place) async {
    try {
      final res = await ref.read(gamesApiProvider).submitScore(
        GameKind.typeRush,
        wpm,
        meta: {'mode': 'solo', 'level': _level, 'limit': _limit, 'ms': ms.round(), 'rank': place},
      );
      if (!mounted) return;
      setState(() => _serverResult = res);
      ref.invalidate(typeRushLeaderboardProvider);
    } catch (_) {}
  }

  /// Цаг дуусав: уралдааныг тэр мөчид зогсооно
  void _timeUp() {
    if (_done) return;
    _done = true;
    final limitMs = _limit * 1000;
    _hud.update(timerMs: 0, fraction: 0, urgent: false);
    HapticFeedback.heavyImpact();
    _ticker.stop();
    _focus.unfocus();
    setState(() {
      _timedOut = true;
      _phase = _Phase.finished;
      _urgent = false;
      _liveWpm = computeWpm(_correct, limitMs);
    });
    _after(_resultsDelay.inMilliseconds, () => setState(() => _resultsReady = true));
  }

  /// Уралдааныг болиод сонголт руу буцна
  void _quit() {
    _done = true;
    _cancelTimers();
    _ticker.stop();
    _race.stop();
    _focus.unfocus();
    _progress.resetAll();
    _hud.reset();
    setState(() {
      _phase = _Phase.select;
      _urgent = false;
      _reloadBest();
    });
  }

  Future<void> _onBack() async {
    if (_phase == _Phase.select) {
      context.pop();
      return;
    }
    if (_phase == _Phase.finished) {
      _quit();
      return;
    }
    final leave = await confirmLeaveRace(
      context,
      title: 'Уралдааныг болих уу?',
      message: 'Энэ уралдаан өнөөдрийн тоглолтод тооцогдсон тул дахин эхлэхэд шинэ тоглолт болно.',
      leave: 'Болих',
    );
    if (leave && mounted && _inRace) _quit();
  }

  // ---------- Тооцоо ----------

  String get _playerName => ref.read(authControllerProvider).user?.displayName ?? 'Та';

  List<StandingRow> _standings() => [
        StandingRow(
          lane: _carIdx,
          name: _playerName,
          isPlayer: true,
          time: _finishMs,
          wpm: _finishMs != null ? computeWpm(_text.length, _finishMs!) : (_timedOut ? _liveWpm : null),
          note: _timedOut ? 'цаг дууссан' : null,
          failed: _timedOut,
        ),
        for (final b in _bots)
          StandingRow(
            lane: b.lane,
            name: b.name,
            isPlayer: false,
            time: b.finishedAt,
            wpm: b.profile.wpm,
            tag: 'БОТ',
            failed: _timedOut && b.finishedAt == null,
          ),
      ];

  List<TrackLane> _lanes() {
    final places = <int, int>{};
    if (_phase != _Phase.select) {
      final sorted = sortStandings(_standings());
      for (var i = 0; i < sorted.length; i++) {
        if (sorted[i].time != null) places[sorted[i].lane] = i + 1;
      }
    }
    return [
      for (var lane = 0; lane < _c.lanes; lane++)
        if (lane == _carIdx)
          TrackLane(name: _playerName, tag: 'ТА', isPlayer: true, place: places[lane])
        else
          switch (_bots.where((b) => b.lane == lane).firstOrNull) {
            final b? when _phase != _Phase.select =>
              TrackLane(name: b.name, tag: 'БОТ', sub: '${b.profile.wpm} wpm', place: places[lane]),
            _ => const TrackLane(name: 'Бот', tag: 'БОТ'),
          },
    ];
  }

  // ---------- Дэлгэцүүд ----------

  @override
  Widget build(BuildContext context) {
    final access = ref.watch(playAccessProvider(GameKind.typeRush));
    final blocked = access.value?.exhausted ?? false;

    // Түлхүүр нь зөвхөн дэлгэцийн төрлөөр — countdown → racing үед TextField дахин үүсэхгүй (фокус алдахгүй)
    final String view;
    final Widget child;
    if (_phase == _Phase.select) {
      view = blocked ? 'blocked' : 'select';
      child = blocked
          ? Column(
              children: [
                const GameTopBar(game: GameKind.typeRush),
                Expanded(child: GamePlayBlocker(game: GameKind.typeRush, allowance: access.value, onBack: () => context.pop())),
              ],
            )
          : _selectView(context);
    } else if (_phase == _Phase.finished && _resultsReady) {
      view = 'results';
      child = _resultsView(context, blocked);
    } else {
      view = 'race';
      child = _raceView(context);
    }

    return PopScope(
      canPop: _phase == _Phase.select,
      onPopInvokedWithResult: (didPop, _) {
        if (!didPop) _onBack();
      },
      child: AnimatedSwitcher(
        duration: const Duration(milliseconds: 200),
        child: KeyedSubtree(key: ValueKey(view), child: child),
      ),
    );
  }

  Widget _selectView(BuildContext context) {
    final c = context.colors;
    final levelCfg = _c.level(_level);
    final limitCfg = _c.timeLimit(_limit);
    final hasLimit = _limit > 0;
    final preview = sanitizeCustomText(_custom.text, _c.customTextMax);
    // Өөрийн өгүүлбэрийг заасан хугацаанд бичихэд шаардагдах WPM
    final requiredWpm = hasLimit ? jsRound((preview.length / 5) / (_limit / 60)) : 0;

    return Column(
      children: [
        const GameTopBar(game: GameKind.typeRush),
        Expanded(
          child: ListView(
            padding: const EdgeInsets.fromLTRB(20, 8, 20, 24),
            children: [
              ModeSwitch(mode: RaceMode.solo, onMode: widget.onMode),
              const SizedBox(height: 18),
              RaceScene(cars: _c.cars, lanes: _lanes(), progress: _progress, hud: _hud, laneHeight: 28, bandHeight: 62),
              const SizedBox(height: 12),
              Text('Хурдан, зөв бич — машин урагшилна.', textAlign: TextAlign.center, style: body(15, color: c.mist300)),
              const SizedBox(height: 20),
              const SectionLabel('Машинаа сонго'),
              Row(
                children: [
                  for (var i = 0; i < _c.cars.length; i++) ...[
                    if (i > 0) const SizedBox(width: 6),
                    Expanded(
                      child: CarTile(car: _c.cars[i], selected: i == _carIdx, onTap: () => setState(() => _carIdx = i)),
                    ),
                  ],
                ],
              ),
              const SizedBox(height: 18),
              const SectionLabel('Түвшин'),
              Row(
                children: [
                  for (var i = 0; i < _c.levels.length; i++) ...[
                    if (i > 0) const SizedBox(width: 8),
                    Expanded(
                      child: ChoicePill(
                        label: _c.levels[i].label,
                        active: _c.levels[i].code == _level,
                        onTap: () => setState(() {
                          _level = _c.levels[i].code;
                          _reloadBest();
                        }),
                      ),
                    ),
                  ],
                ],
              ),
              const SizedBox(height: 6),
              Text(levelCfg.hint, textAlign: TextAlign.center, style: body(12.5, color: c.mist500)),
              if (_best != null) ...[
                const SizedBox(height: 12),
                Row(
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: [
                    Icon(Icons.emoji_events_rounded, size: 16, color: c.modifier),
                    const SizedBox(width: 5),
                    Flexible(
                      child: Text(
                        '${levelCfg.code} · ${limitCfg.label} шилдэг: ${formatSeconds(_best!.ms)} сек · ${_best!.wpm} WPM',
                        style: body(13, bold: true, color: c.modifier),
                      ),
                    ),
                  ],
                ),
              ],
              const SizedBox(height: 16),
              _settingsHeader(c, hasLimit),
              if (_settingsOpen) ...[
                const SizedBox(height: 14),
                const SectionLabel('Цагийн хязгаар'),
                Row(
                  children: [
                    for (var i = 0; i < _c.timeLimits.length; i++) ...[
                      if (i > 0) const SizedBox(width: 6),
                      Expanded(
                        child: ChoicePill(
                          label: _c.timeLimits[i].value == 0 ? '∞' : '${_c.timeLimits[i].value}с',
                          active: _c.timeLimits[i].value == _limit,
                          onTap: () => setState(() {
                            _limit = _c.timeLimits[i].value;
                            _reloadBest();
                          }),
                        ),
                      ),
                    ],
                  ],
                ),
                const SizedBox(height: 6),
                Text(limitCfg.hint, textAlign: TextAlign.center, style: body(12.5, color: c.mist500)),
                const SizedBox(height: 16),
                const SectionLabel('Өгүүлбэр'),
                Row(
                  children: [
                    Expanded(
                      child: ChoicePill(label: 'Сангаас', active: !_useCustom, onTap: () => setState(() => _useCustom = false)),
                    ),
                    const SizedBox(width: 8),
                    Expanded(
                      child: ChoicePill(label: 'Өөрийн', active: _useCustom, onTap: () => setState(() => _useCustom = true)),
                    ),
                  ],
                ),
                const SizedBox(height: 10),
                if (_useCustom) ...[
                  TextField(
                    controller: _custom,
                    minLines: 2,
                    maxLines: 4,
                    autocorrect: false,
                    enableSuggestions: false,
                    style: body(15, color: c.mist50),
                    inputFormatters: [LengthLimitingTextInputFormatter(_c.customTextMax + 40)],
                    onChanged: (_) => setState(() => _customError = null),
                    decoration: InputDecoration(
                      hintText: 'Бичих өгүүлбэрээ энд оруул. Жишээ: The quick brown fox jumps over the lazy dog.',
                      hintMaxLines: 3,
                      errorText: _customError,
                    ),
                  ),
                  const SizedBox(height: 6),
                  Row(
                    children: [
                      Expanded(
                        child: Text(
                          '${_c.customTextMin}–${_c.customTextMax} тэмдэгт.',
                          style: body(12, color: c.mist500),
                        ),
                      ),
                      Text(
                        '${preview.length}/${_c.customTextMax}',
                        style: body(12, bold: true, color: preview.length >= _c.customTextMax ? c.danger : c.mist500),
                      ),
                    ],
                  ),
                  if (hasLimit && requiredWpm > 60) ...[
                    const SizedBox(height: 4),
                    Text('$_limit секундэд ~$requiredWpm WPM шаардана — цагаа нэм.', style: body(12.5, bold: true, color: c.modifier)),
                  ],
                ] else
                  Text('${levelCfg.code} түвшний санамсаргүй өгүүлбэр.', style: body(13, color: c.mist500)),
                const SizedBox(height: 16),
                for (final rule in const [
                  'Өгүүлбэрийг яг хэвээр нь бич.',
                  'Алдаа гарвал засах хүртэл машин хөдлөхгүй.',
                  'Барианд секунд, WPM, байраар дүгнэнэ.',
                ])
                  Padding(
                    padding: const EdgeInsets.only(bottom: 6),
                    child: Row(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Icon(Icons.check_circle_rounded, size: 17, color: c.success),
                        const SizedBox(width: 8),
                        Expanded(child: Text(rule, style: body(14, color: c.mist200))),
                      ],
                    ),
                  ),
                const SizedBox(height: 12),
                const CompactLeaderboard(),
              ],
            ],
          ),
        ),
        BottomActions(
          children: [
            ChunkyButton(label: 'Уралдаан эхлэх', icon: Icons.play_arrow_rounded, loading: _starting, onPressed: _startRace),
          ],
        ),
      ],
    );
  }

  Widget _settingsHeader(AppColors c, bool hasLimit) {
    return InkWell(
      borderRadius: BorderRadius.circular(14),
      onTap: () => setState(() => _settingsOpen = !_settingsOpen),
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
        decoration: BoxDecoration(
          borderRadius: BorderRadius.circular(14),
          border: Border.all(color: _customError != null ? c.danger : c.ink700, width: 2),
        ),
        child: Row(
          children: [
            Icon(Icons.tune_rounded, size: 20, color: c.mist400),
            const SizedBox(width: 10),
            Expanded(
              child: Text(
                'Тохиргоо, дүрэм · ${hasLimit ? '$_limitс' : '∞'} · ${_useCustom ? 'өөрийн өгүүлбэр' : 'сангаас'}',
                style: body(14, bold: true, color: c.mist200),
              ),
            ),
            Icon(_settingsOpen ? Icons.expand_less_rounded : Icons.expand_more_rounded, color: c.mist400),
          ],
        ),
      ),
    );
  }

  Widget _raceView(BuildContext context) {
    final c = context.colors;
    return LayoutBuilder(
      builder: (context, cons) {
        // Гар нээгдэхэд замууд нарийсна — бичих самбарт зай үлдээнэ
        final laneH = laneHeightFor(cons.maxHeight * 0.36, _c.lanes);
        return Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            RaceHudBar(
              hud: _hud,
              onClose: _onBack,
              countsDown: _limit > 0,
              trailing: Pill(label: _customRace ? 'ӨӨРИЙН' : _level, color: c.subject),
            ),
            Padding(
              padding: const EdgeInsets.fromLTRB(12, 4, 12, 8),
              child: RaceScene(
                cars: _c.cars,
                lanes: _lanes(),
                progress: _progress,
                hud: _hud,
                laneHeight: laneH,
                running: _phase == _Phase.racing || (_phase == _Phase.finished && !_timedOut),
                onTap: () => _inRace ? _requestFocus() : null,
              ),
            ),
            Expanded(
              child: Padding(
                padding: const EdgeInsets.fromLTRB(12, 0, 12, 4),
                child: _phase == _Phase.finished
                    ? _finishBanner(c)
                    : TypingPanel(
                        text: _text,
                        typed: _engine.typed,
                        active: _phase == _Phase.racing,
                        controller: _input,
                        focusNode: _focus,
                        onChanged: _onTyped,
                        urgent: _urgent,
                        errorTick: _errorTick,
                        wordTick: _wordTick,
                        burst: _burst,
                      ),
              ),
            ),
          ],
        );
      },
    );
  }

  Widget _finishBanner(AppColors c) {
    final timedOut = _timedOut;
    return Center(
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          PopIn(
            child: Robot(
              size: 84,
              mood: timedOut ? RobotMood.sad : (_rank == 1 ? RobotMood.jump : RobotMood.happy),
              body: Color(_c.car(_carIdx).color),
              antenna: timedOut ? RobotPalette.danger : RobotPalette.modifier,
            ),
          ),
          const SizedBox(height: 8),
          Text(
            timedOut ? 'Цаг дууслаа!' : '$_rank-р байр!',
            style: display(28, color: timedOut ? c.danger : (_rank == 1 ? c.modifier : c.mist50)),
          ),
          const SizedBox(height: 4),
          Text(
            timedOut ? 'Хэр явснаа харцгаая…' : '${formatSeconds(_finishMs ?? 0)} сек · $_liveWpm WPM',
            style: body(15, color: c.mist300),
          ),
        ],
      ),
    );
  }

  Widget _resultsView(BuildContext context, bool blocked) {
    final c = context.colors;
    final timedOut = _timedOut;
    final finishMs = _finishMs ?? _limit * 1000.0;
    final wpm = _finishMs != null ? computeWpm(_text.length, _finishMs!) : _liveWpm;
    final accuracy = _engine.accuracy;
    final chars = _finishMs != null ? _text.length : _engine.correctLen;
    final donePct = timedOut && _text.isNotEmpty ? jsRound(chars / _text.length * 100) : 100;
    final name = _playerName;
    final rankColor = _rank == 1 ? c.modifier : (_rank == 3 ? c.verb : c.mist50);
    final server = _serverResult;

    return RaceResultsView(
      celebrate: !timedOut && (_rank == 1 || _isNewBest),
      title: timedOut ? 'ЦАГ ДУУСЛАА' : '$_rank-Р БАЙР',
      titleColor: timedOut ? c.danger : rankColor,
      subtitle: timedOut
          ? 'Өгүүлбэрийн $donePct%-ийг бичсэн. Дараагийн удаа цагаа нэмэх эсвэл хурдаа ахиулаарай.'
          : _rank == 1
              ? 'Баяр хүргэе, $name! Та бүгдээс түрүүлж бариа хүрлээ.'
              : '${formatSeconds(finishMs)} секундэд бариа хүрлээ.',
      badge: _isNewBest && !timedOut ? Pill(label: 'Шинэ рекорд!', icon: Icons.bolt_rounded, color: c.modifier) : null,
      stats: [
        (label: timedOut ? 'Хугацаа' : 'Секунд', value: formatSeconds(finishMs), color: timedOut ? c.danger : c.verb),
        (label: 'WPM', value: '$wpm', color: c.brand),
        (
          label: 'Нарийвчлал',
          value: '$accuracy%',
          color: accuracy >= 95 ? c.success : (accuracy >= 85 ? c.modifier : c.danger),
        ),
        (label: 'Тэмдэгт', value: timedOut ? '$chars/${_text.length}' : '$chars', color: c.subject),
      ],
      standings: _standings(),
      cars: _c.cars,
      footnote: _customRace ? 'Өөрийн өгүүлбэрээр уралдсан тул рекордод тооцогдоогүй.' : null,
      extra: [
        if (server != null) ...[
          const SizedBox(height: 12),
          Text(
            'Leaderboard: #${server.rank} · шилдэг ${server.best} WPM · ${server.plays} уралдаан',
            textAlign: TextAlign.center,
            style: body(13.5, bold: true, color: c.mist300),
          ),
        ],
        const SizedBox(height: 16),
        const CompactLeaderboard(),
      ],
      actions: blocked
          ? [ChunkyButton(label: 'Цааш', trailingIcon: Icons.arrow_forward_rounded, onPressed: _quit)]
          : [
              ChunkyButton(label: 'Дахин уралдах', icon: Icons.replay_rounded, loading: _starting, onPressed: _startRace),
              ChunkyButton(label: 'Тохиргоо солих', variant: ChunkyVariant.secondary, onPressed: _quit),
            ],
    );
  }
}
