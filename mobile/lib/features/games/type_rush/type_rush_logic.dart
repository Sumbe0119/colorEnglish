import 'dart:math';

/// "Бичих уралдаан"-ы цэвэр логик (Flutter-гүй) — вэб: frontend/src/lib/type-rush.ts,
/// components/type-rush/use-typing-race.ts, results-panel.tsx. Дүрэм, WPM, нарийвчлал, ботын хурд
/// нь вэб болон backend (type-rush.service.ts)-тэй яг ижил байх ёстой.

/// JS-ийн Math.round (эерэг тоонд .5 → дээш)
int jsRound(num x) => (x + 0.5).floor();

class RaceLevelConfig {
  const RaceLevelConfig({
    required this.code,
    required this.label,
    required this.hint,
    required this.minChars,
    required this.botMin,
    required this.botMax,
  });

  /// 'A1' | 'A2' | 'B1'
  final String code;
  final String label;
  final String hint;

  /// Уралдааны текстийн доод урт (тэмдэгт)
  final int minChars;
  final int botMin;
  final int botMax;

  factory RaceLevelConfig.fromJson(Map<String, dynamic> j) {
    final wpm = (j['botWpm'] as List).cast<num>();
    return RaceLevelConfig(
      code: j['code'] as String,
      label: j['label'] as String,
      hint: j['hint'] as String,
      minChars: (j['minChars'] as num).toInt(),
      botMin: wpm[0].toInt(),
      botMax: wpm[1].toInt(),
    );
  }
}

class TimeLimitOption {
  const TimeLimitOption(this.value, this.label, this.hint);

  /// Секунд. 0 = хязгааргүй
  final int value;
  final String label;
  final String hint;
}

class RaceCar {
  const RaceCar({required this.id, required this.name, required this.nick, required this.color, required this.dark});

  final String id;

  /// Монгол нэр (өнгө)
  final String name;
  final String nick;

  /// 0xAARRGGBB
  final int color;
  final int dark;

  static int _hex(String s) => 0xFF000000 | int.parse(s.replaceFirst('#', ''), radix: 16);

  factory RaceCar.fromJson(Map<String, dynamic> j) => RaceCar(
        id: j['id'] as String,
        name: j['name'] as String,
        nick: j['nick'] as String,
        color: _hex(j['color'] as String),
        dark: _hex(j['dark'] as String),
      );
}

/// assets/content/games/type_rush.json (tool/export_type_rush.cjs)
class TypeRushContent {
  const TypeRushContent({
    required this.levels,
    required this.timeLimits,
    required this.cars,
    required this.botNames,
    required this.lanes,
    required this.customTextMin,
    required this.customTextMax,
    required this.fallbackSentences,
    required this.pools,
  });

  final List<RaceLevelConfig> levels;
  final List<TimeLimitOption> timeLimits;
  final List<RaceCar> cars;
  final List<String> botNames;
  final int lanes;
  final int customTextMin;
  final int customTextMax;
  final List<String> fallbackSentences;
  final Map<String, List<String>> pools;

  factory TypeRushContent.fromJson(Map<String, dynamic> j) => TypeRushContent(
        levels: [for (final l in j['levels'] as List) RaceLevelConfig.fromJson(Map<String, dynamic>.from(l as Map))],
        timeLimits: [
          for (final t in j['timeLimits'] as List)
            TimeLimitOption((t['value'] as num).toInt(), t['label'] as String, t['hint'] as String),
        ],
        cars: [for (final c in j['cars'] as List) RaceCar.fromJson(Map<String, dynamic>.from(c as Map))],
        botNames: List<String>.from(j['botNames'] as List),
        lanes: (j['lanes'] as num).toInt(),
        customTextMin: (j['customTextMin'] as num).toInt(),
        customTextMax: (j['customTextMax'] as num).toInt(),
        fallbackSentences: List<String>.from(j['fallbackSentences'] as List),
        pools: {
          for (final e in (j['pools'] as Map).entries) e.key as String: List<String>.from(e.value as List),
        },
      );

  RaceLevelConfig level(String code) => levels.firstWhere((l) => l.code == code, orElse: () => levels.first);

  TimeLimitOption timeLimit(int value) =>
      timeLimits.firstWhere((t) => t.value == value, orElse: () => timeLimits.first);

  String levelLabel(String code) => levels.where((l) => l.code == code).firstOrNull?.label ?? code;

  RaceCar car(int lane) => cars[lane.clamp(0, cars.length - 1)];
}

// ---------- Өөрийн өгүүлбэр ----------

/// Мөр дамжилт, давхар зай, тусгай хашилтыг цэвэрлэж, дээд уртад хүртэл тайрна.
String sanitizeCustomText(String raw, int max) {
  final s = raw
      .replaceAll(RegExp('[’‘]'), "'")
      .replaceAll(RegExp('[“”]'), '"')
      .replaceAll(RegExp(r'[\u0000-\u001f]+'), ' ')
      .replaceAll(RegExp(r'\s+'), ' ')
      .trim();
  return s.length > max ? s.substring(0, max) : s;
}

/// ok=false бол error-т монгол тайлбар
({bool ok, String text, String? error}) validateCustomText(String raw, {required int min, required int max}) {
  final text = sanitizeCustomText(raw, max);
  if (text.isEmpty) return (ok: false, text: text, error: 'Өгүүлбэрээ бичнэ үү.');
  if (text.length < min) return (ok: false, text: text, error: 'Дор хаяж $min тэмдэгт байх ёстой.');
  return (ok: true, text: text, error: null);
}

// ---------- Уралдааны текст ----------

/// Цагийн хязгаартай үед биелүүлж болохуйц бичих хурд (тэмдэгт/сек ≈ 26 WPM)
const _targetCps = 2.2;

/// Түвшний сангаас санамсаргүй сонгож доод уртад хүртэл нийлүүлнэ (≤ 3 өгүүлбэр).
/// Цагийн хязгаартай бол тэр хугацаанд дуусгах боломжтой урттай текст гаргана.
String buildRaceText(TypeRushContent content, String level, {String? avoid, int limit = 0, Random? random}) {
  final rnd = random ?? Random();
  final cfg = content.level(level);
  final base = content.pools[level] ?? const <String>[];
  final basePool = base.length >= 3 ? base : content.fallbackSentences;
  final minChars = limit > 0 ? min(cfg.minChars, jsRound(limit * _targetCps)) : cfg.minChars;
  // Цагтай үед дээд урт ч бий — өөрөөр бол 15 сек-д 110 тэмдэгт гарч, биелэшгүй болно.
  final maxChars = limit > 0 ? max(minChars, jsRound(limit * _targetCps * 1.2)) : 1 << 30;

  var pool = basePool;
  if (limit > 0) {
    final fits = basePool.where((s) => s.length <= maxChars).toList();
    pool = fits.isNotEmpty ? fits : [([...basePool]..sort((a, b) => a.length - b.length)).first];
  }

  String compose() {
    final parts = <String>[];
    var len = 0;
    var guard = 0;
    while (len < minChars && parts.length < 3 && guard++ < 40) {
      final s = pool[rnd.nextInt(pool.length)];
      if (parts.contains(s)) continue;
      if (len + s.length + (parts.isNotEmpty ? 1 : 0) > maxChars) continue;
      parts.add(s);
      len += s.length + (parts.length > 1 ? 1 : 0);
    }
    return parts.join(' ');
  }

  var text = compose();
  if (avoid != null && text == avoid) text = compose();
  return text;
}

/// Стандарт WPM: 5 тэмдэгт = 1 үг
int computeWpm(int chars, num ms) {
  if (ms <= 0) return 0;
  return jsRound((chars / 5) / (ms / 60000));
}

int computeAccuracy(int keystrokes, int errors) {
  if (keystrokes <= 0) return 100;
  return max(0, jsRound(((keystrokes - errors) / keystrokes) * 100));
}

String formatSeconds(num ms) => (ms / 1000).toStringAsFixed(2);

// ---------- Ботууд ----------

class BotProfile {
  const BotProfile({required this.wpm, required this.delay, required this.phase});

  final int wpm;

  /// GO-гийн дараах хоцролт (мс)
  final double delay;

  /// Хурдны долгионы фаз
  final double phase;
}

/// count ботод тархсан (бага → их) хурд, бага зэрэг санамсаргүй; замуудад холино.
List<BotProfile> buildBotProfiles(RaceLevelConfig level, int count, {Random? random}) {
  final rnd = random ?? Random();
  final profiles = <BotProfile>[];
  for (var i = 0; i < count; i++) {
    final t = (i + 0.5) / count;
    final wpm = jsRound(level.botMin + (level.botMax - level.botMin) * t + (rnd.nextDouble() * 6 - 3));
    profiles.add(BotProfile(wpm: max(8, wpm), delay: 200 + rnd.nextDouble() * 500, phase: rnd.nextDouble() * pi * 2));
  }
  for (var i = profiles.length - 1; i > 0; i--) {
    final j = rnd.nextInt(i + 1);
    final tmp = profiles[i];
    profiles[i] = profiles[j];
    profiles[j] = tmp;
  }
  return profiles;
}

const _waveFreq = 0.9; // rad/s
const _waveAmp = 0.1; // backend type-rush.service.ts-тэй ижил

/// Ботын бичсэн тэмдэгтийн тоо (цаг хугацааны функц) — хэзээ ч ухрахгүй.
double botCharsAt(num wpm, num delay, num phase, num elapsedMs) {
  final t = max(0.0, (elapsedMs - delay) / 1000);
  final cps = (wpm * 5) / 60;
  final wave = (_waveAmp / _waveFreq) * (cos(phase) - cos(_waveFreq * t + phase));
  return cps * (t + wave);
}

/// Санамсаргүй дарааллаар ботын нэрс
List<String> pickBotNames(List<String> names, int count, {Random? random}) {
  final list = [...names]..shuffle(random ?? Random());
  return list.take(count).toList();
}

// ---------- Бичих логик (use-typing-race.ts) ----------

int commonPrefixLength(String a, String b) {
  final n = min(a.length, b.length);
  var i = 0;
  while (i < n && a.codeUnitAt(i) == b.codeUnitAt(i)) {
    i++;
  }
  return i;
}

/// Гар утасны гарын "ухаалаг" хашилтыг энгийн болгоно (iOS ’ → ')
String normalizeTyped(String s) => s.replaceAll(RegExp('[’‘]'), "'").replaceAll(RegExp('[“”]'), '"');

class TypingStep {
  const TypingStep({required this.correct, required this.total, required this.wordCps, required this.finished, required this.newError});

  /// Зөв бичсэн тэмдэгт (prefix)
  final int correct;
  final int total;

  /// Үгийн хил давсан бол тэр үгийн хурд (тэмдэгт/сек), үгүй бол null
  final double? wordCps;
  final bool finished;

  /// Зөв prefix-ээс анх гажсан товчлуур
  final bool newError;
}

/// Зөв prefix, алдаа, үгийн хил давах бүрийн хурд. Solo болон онлайн горим хоёулаа ашиглана.
class TypingEngine {
  TypingEngine([String text = '']) {
    reset(text, 0);
  }

  String _text = '';
  List<int> _boundaries = const [];
  String typed = '';
  int keystrokes = 0;
  int errors = 0;
  int _maxBoundary = 0;
  double _lastBoundaryAt = 0;
  bool finished = false;

  String get text => _text;

  int get correctLen => commonPrefixLength(typed, _text);

  bool get hasError => typed.length > correctLen;

  int get accuracy => computeAccuracy(keystrokes, errors);

  void reset(String text, num nowMs) {
    _text = text;
    _boundaries = [
      for (var i = 0; i < text.length; i++)
        if (text.codeUnitAt(i) == 0x20) i,
      text.length,
    ];
    typed = '';
    keystrokes = 0;
    errors = 0;
    _maxBoundary = 0;
    _lastBoundaryAt = nowMs.toDouble();
    finished = false;
  }

  /// GO мөчид — эхний үгийн хурдыг зөв хэмжихэд
  void markStart(num nowMs) => _lastBoundaryAt = nowMs.toDouble();

  /// Оролтын шинэ утга. Дууссан бол null.
  TypingStep? input(String raw, num nowMs) {
    if (finished) return null;
    final text = _text;
    final prev = typed;
    var next = normalizeTyped(raw);
    if (next.length > text.length + 8) next = next.substring(0, text.length + 8);

    var newError = false;
    if (next.length > prev.length) {
      keystrokes += next.length - prev.length;
      if (text.startsWith(prev) && !text.startsWith(next)) {
        errors++;
        newError = true;
      }
    }
    typed = next;

    final correct = commonPrefixLength(next, text);
    double? fastest;
    for (final b in _boundaries) {
      if (b <= _maxBoundary || correct < b) continue;
      final wordLen = b - _maxBoundary;
      final dt = max(1.0, nowMs - _lastBoundaryAt);
      fastest = max(fastest ?? 0, wordLen / (dt / 1000));
      _maxBoundary = b;
      _lastBoundaryAt = nowMs.toDouble();
    }
    if (next == text) finished = true;
    return TypingStep(correct: correct, total: text.length, wordCps: fastest, finished: finished, newError: newError);
  }
}

// ---------- Үр дүнгийн жагсаалт ----------

class StandingRow {
  const StandingRow({
    required this.lane,
    required this.name,
    required this.isPlayer,
    required this.time,
    required this.wpm,
    this.tag,
    this.note,
    this.failed = false,
  });

  final int lane;
  final String name;
  final bool isPlayer;

  /// null = одоогоор бариа хүрээгүй
  final double? time;
  final int? wpm;
  final String? tag;
  final String? note;

  /// Уралдаан дууссан ч бариа хүрээгүй (цаг дууссан)
  final bool failed;
}

List<StandingRow> sortStandings(List<StandingRow> rows) => [...rows]..sort((a, b) {
    if (a.time == null && b.time == null) return a.lane - b.lane;
    if (a.time == null) return 1;
    if (b.time == null) return -1;
    return a.time!.compareTo(b.time!);
  });
