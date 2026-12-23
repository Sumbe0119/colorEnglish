import 'dart:math';

import 'package:colorenglish_mobile/features/games/type_rush/type_rush_logic.dart';
import 'package:flutter_test/flutter_test.dart';

TypeRushContent _content() => TypeRushContent(
      levels: const [
        RaceLevelConfig(code: 'A1', label: 'A1 · Хялбар', hint: '', minChars: 55, botMin: 14, botMax: 30),
        RaceLevelConfig(code: 'A2', label: 'A2 · Дунд', hint: '', minChars: 70, botMin: 20, botMax: 38),
      ],
      timeLimits: const [TimeLimitOption(0, 'Хязгааргүй', ''), TimeLimitOption(15, '15 сек', '')],
      cars: const [],
      botNames: const ['Бат', 'Сараа', 'Номин', 'Анар'],
      lanes: 5,
      customTextMin: 10,
      customTextMax: 300,
      fallbackSentences: const ['I am a student.', 'She is tired today.', 'They are at school.'],
      pools: {
        'A1': [
          'I am a student.',
          'She is tired today.',
          'They are at school.',
          'My phone is on the table.',
          'We are ready for the test.',
          'He plays football every weekend.',
          'The weather is cold in winter.',
          'I usually drink tea in the morning.',
        ],
        'A2': const ['Too short.'],
      },
    );

void main() {
  group('WPM / нарийвчлал (вэб: lib/type-rush.ts)', () {
    test('computeWpm — 5 тэмдэгт = 1 үг', () {
      expect(computeWpm(50, 60000), 10);
      expect(computeWpm(100, 30000), 40);
      expect(computeWpm(10, 0), 0);
      // JS Math.round: .5 → дээш
      expect(computeWpm(25, 120000), 3); // 2.5 → 3
    });

    test('computeAccuracy', () {
      expect(computeAccuracy(0, 0), 100);
      expect(computeAccuracy(100, 5), 95);
      expect(computeAccuracy(3, 5), 0);
    });

    test('formatSeconds', () {
      expect(formatSeconds(1500), '1.50');
      expect(formatSeconds(12340), '12.34');
      expect(formatSeconds(0), '0.00');
    });
  });

  group('ботууд', () {
    test('botCharsAt — хоцролтын өмнө 0, хэзээ ч ухрахгүй', () {
      expect(botCharsAt(30, 500, 1.2, 400), 0);
      var prev = 0.0;
      for (var t = 0; t < 60000; t += 50) {
        final v = botCharsAt(30, 500, 1.2, t);
        expect(v, greaterThanOrEqualTo(prev));
        prev = v;
      }
      // 30 WPM ≈ 2.5 тэмдэгт/сек → 60 сек-д ~150 (±15% долгион)
      expect(prev, inInclusiveRange(130, 170));
    });

    test('buildBotProfiles — хурд түвшний хязгаарт, ≥ 8', () {
      final level = _content().level('A1');
      final bots = buildBotProfiles(level, 4, random: Random(1));
      expect(bots, hasLength(4));
      for (final b in bots) {
        expect(b.wpm, inInclusiveRange(level.botMin - 3, level.botMax + 3));
        expect(b.delay, inInclusiveRange(200, 700));
      }
    });
  });

  group('уралдааны текст', () {
    test('хязгааргүй — доод уртад хүрэх хүртэл ≤ 3 өгүүлбэр нийлүүлнэ', () {
      final c = _content();
      for (var seed = 0; seed < 30; seed++) {
        final text = buildRaceText(c, 'A1', random: Random(seed));
        expect(text, isNotEmpty);
        final parts = RegExp(r'[.!?](?= |$)').allMatches(text).length;
        expect(parts, lessThanOrEqualTo(3));
      }
    });

    test('цагийн хязгаартай — дээд уртаас хэтрэхгүй (15с → ≤ 40)', () {
      final c = _content();
      for (var seed = 0; seed < 30; seed++) {
        final text = buildRaceText(c, 'A1', limit: 15, random: Random(seed));
        expect(text.length, lessThanOrEqualTo(40));
        expect(text, isNotEmpty);
      }
    });

    test('сан 3-аас цөөн бол fallback', () {
      final text = buildRaceText(_content(), 'A2', random: Random(3));
      expect(text.contains('Too short.'), isFalse);
    });
  });

  group('өөрийн өгүүлбэр', () {
    test('sanitizeCustomText — хашилт, мөр, зай', () {
      expect(sanitizeCustomText('  It’s “ok”\nnow   ', 300), 'It\'s "ok" now');
      expect(sanitizeCustomText('a' * 400, 300).length, 300);
    });

    test('validateCustomText', () {
      expect(validateCustomText('   ', min: 10, max: 300).error, 'Өгүүлбэрээ бичнэ үү.');
      expect(validateCustomText('short', min: 10, max: 300).ok, isFalse);
      expect(validateCustomText('This is long enough.', min: 10, max: 300).ok, isTrue);
    });
  });

  group('TypingEngine (вэб: use-typing-race.ts)', () {
    test('зөв prefix, алдаа, нарийвчлал', () {
      final e = TypingEngine('I am ok.');
      e.input('I', 100);
      e.input('I ', 200);
      final bad = e.input('I x', 300)!;
      expect(bad.newError, isTrue);
      expect(bad.correct, 2);
      expect(e.hasError, isTrue);
      // Алдаатай үргэлжлүүлэн бичих нь шинэ алдаа биш
      expect(e.input('I xy', 350)!.newError, isFalse);
      e.input('I ', 400);
      e.input('I a', 500);
      expect(e.hasError, isFalse);
      expect(e.errors, 1);
      expect(e.keystrokes, 5);
      expect(e.accuracy, 80);
    });

    test('үгийн хил давахад хурд, дуусахад finished', () {
      final e = TypingEngine('ab cd');
      e.markStart(0);
      expect(e.input('a', 100)!.wordCps, isNull);
      // Үгийн хил = зайны индекс — үг бүтэн бичигдмэгц тооцно
      final w = e.input('ab', 1000)!;
      expect(w.wordCps, closeTo(2.0, 0.001)); // 2 тэмдэгт / 1 сек
      expect(e.input('ab ', 1050)!.wordCps, isNull);
      e.input('ab c', 1100);
      final last = e.input('ab cd', 1500)!;
      expect(last.finished, isTrue);
      expect(last.wordCps, isNotNull);
      expect(e.input('ab cde', 1600), isNull);
    });

    test('ухаалаг хашилтыг энгийн болгоно (iOS)', () {
      final e = TypingEngine("It's");
      expect(e.input('It’s', 100)!.finished, isTrue);
    });

    test('урт оролтыг text + 8 хүртэл тайрна', () {
      final e = TypingEngine('abc');
      e.input('x' * 50, 10);
      expect(e.typed.length, 11);
    });
  });

  test('sortStandings — бариа хүрсэн нь эхэнд, үгүй бол замаар', () {
    final rows = sortStandings(const [
      StandingRow(lane: 3, name: 'c', isPlayer: false, time: null, wpm: null),
      StandingRow(lane: 1, name: 'a', isPlayer: true, time: 9000, wpm: 30),
      StandingRow(lane: 0, name: 'd', isPlayer: false, time: null, wpm: null),
      StandingRow(lane: 2, name: 'b', isPlayer: false, time: 8000, wpm: 35),
    ]);
    expect(rows.map((r) => r.name).join(), 'badc');
  });
}
