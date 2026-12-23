// "Өгүүлбэр бүтээх" — өгөгдөл ба цэвэр логик (вэб: frontend/src/lib/sentence-builder.ts).
// Өгүүлбэрүүд assets/content/games/sentence_builder.json-оос (tool/export_sentence_builder.cjs) уншигдана.
// Дүрэм, оноо, хугацаа вэбтэй яг ижил; энд Flutter-ээс хамааралгүй функцууд л байна (unit test-д).
import 'dart:math';

/// Вэбийн тогтмолууд (ROUNDS_PER_GAME, BASE_ROUND_SECONDS …) — JSON-оос.
class SbConstants {
  const SbConstants({
    this.roundsPerGame = 10,
    this.levelCount = 10,
    this.baseRoundSeconds = 30,
    this.secondsPerExtraWord = 10,
    this.secondsPerWord = 3,
    this.minWords = 5,
    this.pointsWithTip = 4,
    this.pointsPerWord = 2,
    this.bonusMax = 10,
  });

  final int roundsPerGame;
  final int levelCount;
  final int baseRoundSeconds;
  final int secondsPerExtraWord;
  final int secondsPerWord;
  final int minWords;
  final int pointsWithTip;
  final int pointsPerWord;
  final int bonusMax;

  factory SbConstants.fromJson(Map<String, dynamic> j) {
    int v(String k, int d) => (j[k] as num?)?.toInt() ?? d;
    return SbConstants(
      roundsPerGame: v('roundsPerGame', 10),
      levelCount: v('levelCount', 10),
      baseRoundSeconds: v('baseRoundSeconds', 30),
      secondsPerExtraWord: v('secondsPerExtraWord', 10),
      secondsPerWord: v('secondsPerWord', 3),
      minWords: v('minWords', 5),
      pointsWithTip: v('pointsWithTip', 4),
      pointsPerWord: v('pointsPerWord', 2),
      bonusMax: v('bonusMax', 10),
    );
  }
}

class SentencePuzzle {
  const SentencePuzzle({required this.answer, required this.mn, this.alt = const [], this.level = 0, this.parts});

  /// Зөв өгүүлбэр (эхний хувилбар)
  final String answer;

  /// Монгол утга
  final String mn;

  /// Мөн зөв гэж тооцох бусад дараалал
  final List<String> alt;
  final int level;

  /// Үг бүрийн өгүүлбэрийн гишүүн: s / v / o / m (wordsOf-ийн дараалал). null — өнгөгүй.
  final String? parts;

  factory SentencePuzzle.fromJson(Map<String, dynamic> j, int level) => SentencePuzzle(
        answer: j['answer'] as String,
        mn: j['mn'] as String,
        alt: List<String>.from((j['alt'] as List?) ?? const []),
        level: level,
        parts: j['parts'] as String?,
      );
}

class SentenceLevel {
  const SentenceLevel({required this.level, required this.title, required this.grammar, required this.sentences});

  final int level;

  /// Богино нэр
  final String title;

  /// Дүрмийн тайлбар
  final String grammar;
  final List<SentencePuzzle> sentences;
}

class SentenceBuilderData {
  const SentenceBuilderData({required this.constants, required this.levels});

  final SbConstants constants;
  final List<SentenceLevel> levels;

  List<SentencePuzzle> get allPuzzles => [for (final l in levels) ...l.sentences];

  SentenceLevel levelInfo(int level) => levels[level.clamp(1, levels.length) - 1];

  factory SentenceBuilderData.fromJson(Map<String, dynamic> j) => SentenceBuilderData(
        constants: SbConstants.fromJson(Map<String, dynamic>.from((j['constants'] as Map?) ?? const {})),
        levels: [
          for (final l in j['levels'] as List)
            SentenceLevel(
              level: (l['level'] as num).toInt(),
              title: l['title'] as String,
              grammar: l['grammar'] as String,
              sentences: [
                for (final s in l['sentences'] as List)
                  SentencePuzzle.fromJson(Map<String, dynamic>.from(s as Map), (l['level'] as num).toInt()),
              ],
            ),
        ],
      );
}

final _quotes = RegExp('[’‘`]');
final _punct = RegExp(r'[.!?,;:]+');
final _spaces = RegExp(r'\s+');
final _nonWord = RegExp(r"[^a-z0-9' ]+");
final _pronounI = RegExp(r"^I($|')");

/// Өгүүлбэрийн үгс (цэг таслалгүй, анхны том үсгээр)
List<String> tokenizeSentence(String s) =>
    s.replaceAll(_quotes, "'").replaceAll(_punct, ' ').split(_spaces).where((w) => w.isNotEmpty).toList();

/// Тоглоомын үгс: эхний үгийг жижиг үсгээр — зөв дарааллыг үсгээр таахгүй ("I" хэвээр).
List<String> wordsOf(SentencePuzzle p) {
  final t = tokenizeSentence(p.answer);
  return [for (var i = 0; i < t.length; i++) i == 0 && !_pronounI.hasMatch(t[i]) ? t[i].toLowerCase() : t[i]];
}

int wordCount(SentencePuzzle p) => tokenizeSentence(p.answer).length;

/// Суурь + үг бүрт 3с + 5-аас илүү үг бүрт 10с (5 үг = 45с, 8 үг = 84с, 12 үг = 136с).
int roundSeconds(SentencePuzzle p, SbConstants k) {
  final n = wordCount(p);
  return k.baseRoundSeconds + n * k.secondsPerWord + (n - k.minWords) * k.secondsPerExtraWord;
}

/// Том/жижиг үсэг, цэг таслал, давхар зайг үл тооцно.
String normalizeSentence(String input) =>
    input.replaceAll(_quotes, "'").toLowerCase().replaceAll(_nonWord, ' ').replaceAll(_spaces, ' ').trim();

/// Эзэмшлийн түлхүүр (серверт хадгалагдана — вэбтэй ижил)
String puzzleKey(SentencePuzzle p) => normalizeSentence(p.answer);

bool isCorrectAnswer(SentencePuzzle p, String input) {
  final n = normalizeSentence(input);
  if (n.isEmpty) return false;
  if (normalizeSentence(p.answer) == n) return true;
  return p.alt.any((a) => normalizeSentence(a) == n);
}

/// Буруу хариултын зөвлөмж: дутуу үг, илүү үг, эсвэл дараалал буруу.
String answerHint(SentencePuzzle p, String input) {
  final pool = [for (final w in wordsOf(p)) normalizeSentence(w)];
  final got = normalizeSentence(input).split(' ').where((w) => w.isNotEmpty);
  final extra = <String>[];
  for (final g in got) {
    final i = pool.indexOf(g);
    if (i >= 0) {
      pool.removeAt(i);
    } else {
      extra.add(g);
    }
  }
  final parts = [
    if (pool.isNotEmpty) 'дутуу: ${pool.join(', ')}',
    if (extra.isNotEmpty) 'илүү: ${extra.join(', ')}',
  ];
  if (parts.isEmpty) return 'Бүх үг зөв, харин дараалал буруу байна. Дахин оролд!';
  return 'Буруу байна — ${parts.join(' · ')}.';
}

/// Tip-д харуулах жишээ өгүүлбэр (цэгтэй)
String exampleSentence(SentencePuzzle p) => RegExp(r'[.!?]$').hasMatch(p.answer) ? p.answer : '${p.answer}.';

/// Жишээ өгүүлбэрийг өнгөт markup болгоно: `[I](s) [go](v) [to school today](m).`
/// (core/widgets/colored_sentence.dart-ийн ColoredSentence-д). Өнгөгүй бол энгийн текст.
String coloredMarkup(SentencePuzzle p) {
  final words = tokenizeSentence(p.answer);
  final parts = p.parts;
  if (parts == null || parts.length != words.length) return exampleSentence(p);
  final out = StringBuffer();
  var i = 0;
  while (i < words.length) {
    var j = i;
    while (j + 1 < words.length && parts[j + 1] == parts[i]) {
      j++;
    }
    if (out.isNotEmpty) out.write(' ');
    out.write('[${words.sublist(i, j + 1).join(' ')}](${parts[i]})');
    i = j + 1;
  }
  final end = RegExp(r'[.!?]$').firstMatch(p.answer)?.group(0) ?? '.';
  return '$out$end';
}

/// Нэг тоглолтын өгүүлбэрүүд: бүгд сонгосон level-ээс. Эзэмшсэнийг эхлээд алгасна;
/// шинэ нь дуусвал эзэмшсэнээс нь дахин авна.
List<SentencePuzzle> pickRoundPuzzles(
  SentenceBuilderData data,
  int level, {
  int? count,
  Set<String> mastered = const {},
  Random? random,
}) {
  final rnd = random ?? Random();
  final n = count ?? data.constants.roundsPerGame;
  final lv = data.levelInfo(level);
  final fresh = lv.sentences.where((p) => !mastered.contains(puzzleKey(p))).toList()..shuffle(rnd);
  final rest = lv.sentences.where((p) => mastered.contains(puzzleKey(p))).toList()..shuffle(rnd);
  final out = <SentencePuzzle>[];
  while (out.length < n && (fresh.isNotEmpty || rest.isNotEmpty)) {
    out.add(fresh.isNotEmpty ? fresh.removeLast() : rest.removeLast());
  }
  return out;
}

/// Үгийн хавтангийн холисон дараалал (wordsOf-ийн индексүүд). Анхны дараалалтай яг адил бол дахин холино.
List<int> shuffledOrder(SentencePuzzle p, {Random? random}) {
  final rnd = random ?? Random();
  final base = wordsOf(p);
  bool same(List<int> o) => [for (var i = 0; i < o.length; i++) base[o[i]] == base[i]].every((x) => x);
  var order = List<int>.generate(base.length, (i) => i)..shuffle(rnd);
  for (var tries = 0; tries < 5 && same(order); tries++) {
    order.shuffle(rnd);
  }
  return order;
}

/// Оноо: үгийн тоо × 2 + үлдсэн хугацааны урамшуулал (≤10). Tip ашигласан бол тогтмол 4.
int scoreFor(SentencePuzzle p, double remainMs, bool usedTip, SbConstants k) {
  if (usedTip) return k.pointsWithTip;
  final total = roundSeconds(p, k) * 1000;
  final bonus = min(k.bonusMax, (remainMs / total * k.bonusMax).round());
  return wordCount(p) * k.pointsPerWord + bonus;
}

/// Level тус бүрт эзэмшсэн өгүүлбэрийн тоо
List<({int level, int done, int total})> masteryByLevel(SentenceBuilderData data, Set<String> mastered) => [
      for (final lv in data.levels)
        (
          level: lv.level,
          done: lv.sentences.where((p) => mastered.contains(puzzleKey(p))).length,
          total: lv.sentences.length,
        ),
    ];
