import 'dart:math';

/// "Олс татах" — дүрэм, асуулт сонгох, ботын шийдвэр (вэб: frontend/src/lib/tug-of-war.ts).
/// Хоёр баг (улаан / цэнхэр) олсны хоёр талд. Өгүүлбэрийн хоосон зайг 4 сонголтоос зөв нөхөх бүрт олс
/// тухайн баг руу [pullStep]-ээр татагдана. Тууз аль нэг багийн шугамыг (±1) давбал тэр баг хожно; хугацаа
/// дуусвал тууз аль талд байгаагаар шийднэ. Тогтмолууд backend (backend/src/tug-of-war)-тэй яг ижил байх ёстой.
/// Асуултын сан, ботын профайл нь assets/content/games/tug_of_war.json-оос (tool/export_tug_of_war.cjs).

/// Зөв хариулт бүрт олс хэр татагдах (±1 = шугам).
const pullStep = 0.12;

/// Буруу хариулсны дараа дараагийн асуулт ирэх хүртэлх түгжээ (мс).
const wrongLockMs = 1200;

/// Зөв хариулсны дараа дараагийн асуулт ирэх хүртэлх богино завсарлага (мс).
const correctLockMs = 450;
const countdownMs = 3200;

/// Нэг тоглолтод хост серверт илгээх асуултын тоо (дуусвал эхнээс нь давтана).
const questionsPerGame = 60;
const pointsPerCorrect = 10;

enum Team {
  red('Улаан баг', 'улаан'),
  blue('Цэнхэр баг', 'цэнхэр');

  const Team(this.label, this.adjective);

  final String label;

  /// "улаан" / "цэнхэр" — өгүүлбэр дотор
  final String adjective;

  Team get other => this == red ? blue : red;

  /// Олсны чиглэл: улаан зүүн тал (-1), цэнхэр баруун тал (+1).
  int get sign => this == red ? -1 : 1;

  static Team parse(Object? v) => v == 'blue' ? blue : red;
}

enum Difficulty {
  easy('Easy', 20),
  medium('Medium', 40),
  hard('Hard', 60),
  expert('Expert', 80);

  const Difficulty(this.label, this.winBonus);

  final String label;

  /// Ялалтын урамшуулал
  final int winBonus;

  static Difficulty parse(Object? v) => values.firstWhere((d) => d.name == v, orElse: () => easy);
}

/// Тоглолтын нийт хугацаа (секунд).
const tugDurations = <({int value, String label})>[
  (value: 180, label: '3 мин'),
  (value: 300, label: '5 мин'),
  (value: 480, label: '8 мин'),
  (value: 600, label: '10 мин'),
];

String durationLabel(int sec) => tugDurations.where((d) => d.value == sec).firstOrNull?.label ?? formatClock(sec * 1000);

/// Тоглолтын дүн: аль баг хожсон эсвэл тэнцээ.
enum Winner {
  red,
  blue,
  draw;

  Team? get team => switch (this) { red => Team.red, blue => Team.blue, draw => null };

  static Winner of(Team t) => t == Team.red ? red : blue;

  static Winner? parse(Object? v) => values.where((w) => w.name == v).firstOrNull;
}

/// Дууссан шалтгаан: шугам давсан / хугацаа дууссан / өрсөлдөгч орхисон (онлайн)
enum FinishReason {
  line,
  time,
  forfeit;

  static FinishReason? parse(Object? v) => values.where((r) => r.name == v).firstOrNull;
}

/// Туузны байрлалаас хожсон багийг тодорхойлно (шугам давсан бол).
Team? winnerByLine(double pos) {
  if (pos <= -1) return Team.red;
  if (pos >= 1) return Team.blue;
  return null;
}

/// Хугацаа дуусахад: тууз аль талд байгаа нь хожно, яг голд бол тэнцээ.
Winner winnerByTime(double pos) {
  if (pos.abs() < 1e-6) return Winner.draw;
  return pos < 0 ? Winner.red : Winner.blue;
}

/// Олсыг [team] руу нэг алхам татсан шинэ байрлал.
double pullPos(double pos, Team team) => (pos + team.sign * pullStep).clamp(-1.0, 1.0);

/// Тоглолтын оноо: зөв хариулт × 10 + хожсон бол хүндрэлийн урамшуулал.
int tugScore(int correct, bool won, Difficulty difficulty) => correct * pointsPerCorrect + (won ? difficulty.winBonus : 0);

String formatClock(num ms) {
  final s = max(0, (ms / 1000).ceil());
  return '${s ~/ 60}:${(s % 60).toString().padLeft(2, '0')}';
}

/// Нэг асуулт: өгүүлбэр (___ хоосон зай), 4 сонголт, зөв сонголтын индекс, монгол утга.
class TugQuestion {
  const TugQuestion({required this.text, required this.options, required this.answer, required this.mn});

  final String text;
  final List<String> options;
  final int answer;
  final String mn;

  factory TugQuestion.fromJson(Map<String, dynamic> j) => TugQuestion(
        text: j['text'] as String? ?? '',
        options: [for (final o in (j['options'] as List?) ?? const []) '$o'],
        answer: (j['answer'] as num?)?.toInt() ?? 0,
        mn: j['mn'] as String? ?? '',
      );

  Map<String, dynamic> toJson() => {'text': text, 'options': options, 'answer': answer, 'mn': mn};
}

/// Сангийн түүхий асуулт — эхний сонголт нь зөв.
class RawQuestion {
  const RawQuestion(this.text, this.options, this.mn);

  final String text;
  final List<String> options;
  final String mn;
}

class BotProfile {
  const BotProfile({required this.level, required this.label, required this.hint, required this.accuracy, required this.thinkMs});

  final Difficulty level;
  final String label;
  final String hint;

  /// Зөв хариулах магадлал.
  final double accuracy;

  /// Хариулах хугацаа [min, max] мс.
  final (int, int) thinkMs;

  factory BotProfile.fromJson(Map<String, dynamic> j) {
    final t = (j['thinkMs'] as List?) ?? const [4000, 6000];
    return BotProfile(
      level: Difficulty.parse(j['level']),
      label: j['label'] as String? ?? '',
      hint: j['hint'] as String? ?? '',
      accuracy: (j['accuracy'] as num?)?.toDouble() ?? 0.5,
      thinkMs: ((t[0] as num).toInt(), (t[1] as num).toInt()),
    );
  }
}

/// assets/content/games/tug_of_war.json
class TugBank {
  const TugBank({required this.tiers, required this.tiersByDifficulty, required this.botLevels, required this.botNames});

  final Map<int, List<RawQuestion>> tiers;
  final Map<Difficulty, List<int>> tiersByDifficulty;
  final List<BotProfile> botLevels;
  final List<String> botNames;

  factory TugBank.fromJson(Map<String, dynamic> j) {
    final bank = Map<String, dynamic>.from(j['bank'] as Map);
    final byDiff = Map<String, dynamic>.from(j['tiersByDifficulty'] as Map);
    return TugBank(
      tiers: {
        for (final e in bank.entries)
          int.parse(e.key): [
            for (final q in e.value as List)
              RawQuestion(q['text'] as String, [for (final o in q['options'] as List) '$o'], q['mn'] as String? ?? ''),
          ],
      },
      tiersByDifficulty: {
        for (final d in Difficulty.values) d: [for (final t in (byDiff[d.name] as List?) ?? const [1]) (t as num).toInt()],
      },
      botLevels: [for (final b in (j['botLevels'] as List?) ?? const []) BotProfile.fromJson(Map<String, dynamic>.from(b as Map))],
      botNames: [for (final n in (j['botNames'] as List?) ?? const []) '$n'],
    );
  }

  BotProfile botProfile(Difficulty level) => botLevels.firstWhere((b) => b.level == level, orElse: () => botLevels.first);

  String randomBotName([Random? rng]) => botNames.isEmpty ? 'Бот' : botNames[(rng ?? Random()).nextInt(botNames.length)];
}

List<T> _shuffled<T>(List<T> list, Random rng) => [...list]..shuffle(rng);

TugQuestion _toQuestion(RawQuestion raw, Random rng) {
  final correct = raw.options.first;
  final shuffled = _shuffled(raw.options, rng);
  return TugQuestion(text: raw.text, options: shuffled, answer: shuffled.indexOf(correct), mn: raw.mn);
}

/// Тоглолтын асуултууд: хүндрэлийн жингээр түвшингүүдээс холино, давхардахгүй.
/// Сан дуусвал (count их бол) дахин холиод үргэлжлүүлнэ. (вэб: pickQuestions)
List<TugQuestion> pickQuestions(TugBank bank, Difficulty difficulty, {int count = questionsPerGame, Random? rng}) {
  final r = rng ?? Random();
  final tiers = bank.tiersByDifficulty[difficulty]!;
  final pools = <int, List<RawQuestion>>{};
  void refill(int t) => pools[t] = _shuffled(bank.tiers[t] ?? const [], r);
  for (final t in tiers) {
    if (!pools.containsKey(t)) refill(t);
  }
  final out = <TugQuestion>[];
  final used = <String>{};
  var guard = 0;
  while (out.length < count && guard++ < count * 10) {
    final t = tiers[r.nextInt(tiers.length)];
    var pool = pools[t]!;
    if (pool.isEmpty) {
      refill(t);
      pool = pools[t]!;
      used.clear();
      if (pool.isEmpty) continue;
    }
    final raw = pool.removeLast();
    if (used.contains(raw.text) && out.length < (bank.tiers[t]?.length ?? 0)) continue;
    used.add(raw.text);
    out.add(_toQuestion(raw, r));
  }
  return out;
}

/// Асуултын текстийг хоосон зайгаар хуваана: ('She ', ' to school.')
(String, String) splitBlank(String text) {
  final i = text.indexOf('___');
  if (i < 0) return (text, '');
  return (text.substring(0, i), text.substring(i + 3));
}

/// Ботын нэг хариултыг урьдчилан шийднэ: хэзээ, зөв эсэх, аль сонголт.
({int delayMs, int option, bool correct}) planBotAnswer(BotProfile profile, TugQuestion q, [Random? rng]) {
  final r = rng ?? Random();
  final (lo, hi) = profile.thinkMs;
  final delayMs = (lo + r.nextDouble() * (hi - lo)).round();
  final correct = r.nextDouble() < profile.accuracy;
  if (correct) return (delayMs: delayMs, option: q.answer, correct: true);
  final wrong = [for (var i = 0; i < q.options.length; i++) if (i != q.answer) i];
  return (delayMs: delayMs, option: wrong[r.nextInt(wrong.length)], correct: false);
}
