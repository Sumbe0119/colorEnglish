import 'dart:convert';
import 'dart:io';
import 'dart:math';

import 'package:colorenglish_mobile/features/games/sentence_builder/sentence_builder_logic.dart';
import 'package:flutter_test/flutter_test.dart';

SentencePuzzle _p(String answer, {List<String> alt = const [], String? parts}) =>
    SentencePuzzle(answer: answer, mn: '', alt: alt, level: 1, parts: parts);

void main() {
  const k = SbConstants();

  group('words', () {
    test('first word lowercased except I', () {
      expect(wordsOf(_p('She likes to read books')), ['she', 'likes', 'to', 'read', 'books']);
      expect(wordsOf(_p('I go to school today')).first, 'I');
      expect(wordsOf(_p("We eat breakfast at seven o'clock")).last, "o'clock");
    });

    test('roundSeconds matches web (5 → 45s, 8 → 84s, 12 → 136s)', () {
      expect(roundSeconds(_p('a b c d e'), k), 45);
      expect(roundSeconds(_p('a b c d e f g h'), k), 84);
      expect(roundSeconds(_p('a b c d e f g h i j k l'), k), 136);
    });
  });

  group('checking', () {
    final p = _p('Today I go to school', alt: ['I go to school today']);

    test('normalize ignores case, punctuation, curly quotes', () {
      expect(normalizeSentence("  It’s  cold, TODAY! "), "it's cold today");
    });

    test('answer and alt are correct', () {
      expect(isCorrectAnswer(p, 'today I go to school'), isTrue);
      expect(isCorrectAnswer(p, 'I go to school today.'), isTrue);
      expect(isCorrectAnswer(p, 'I go today to school'), isFalse);
      expect(isCorrectAnswer(p, '   '), isFalse);
    });

    test('hint: wrong order / missing / extra', () {
      expect(answerHint(p, 'I go today to school'), 'Бүх үг зөв, харин дараалал буруу байна. Дахин оролд!');
      expect(answerHint(p, 'I go to school'), 'Буруу байна — дутуу: today.');
      expect(answerHint(p, 'today I go to the school'), 'Буруу байна — илүү: the.');
    });
  });

  group('scoring', () {
    final p = _p('I go to school today');

    test('tip gives fixed points', () => expect(scoreFor(p, 45000, true, k), 4));
    test('full time → words×2 + 10', () => expect(scoreFor(p, 45000, false, k), 20));
    test('no time left → words×2', () => expect(scoreFor(p, 0, false, k), 10));
    test('half time → +5', () => expect(scoreFor(p, 22500, false, k), 15));
  });

  test('shuffledOrder is a permutation and not the original order', () {
    final p = _p('I go to school today');
    for (var seed = 0; seed < 30; seed++) {
      final o = shuffledOrder(p, random: Random(seed));
      expect([...o]..sort(), [0, 1, 2, 3, 4]);
      expect(o, isNot([0, 1, 2, 3, 4]));
    }
  });

  test('coloredMarkup groups consecutive parts', () {
    expect(coloredMarkup(_p('I go to school today', parts: 'svmmm')), '[I](s) [go](v) [to school today](m).');
    expect(coloredMarkup(_p('I go to school today')), 'I go to school today.');
  });

  group('asset', () {
    late SentenceBuilderData data;

    setUpAll(() {
      final raw = File('assets/content/games/sentence_builder.json').readAsStringSync();
      data = SentenceBuilderData.fromJson(jsonDecode(raw) as Map<String, dynamic>);
    });

    test('10 levels, every sentence colored with one part per word', () {
      expect(data.levels.length, data.constants.levelCount);
      for (final p in data.allPuzzles) {
        expect(p.parts, isNotNull, reason: p.answer);
        expect(p.parts!.length, wordCount(p), reason: p.answer);
      }
    });

    test('level 1 sentences have 5 words', () {
      expect(data.levelInfo(1).sentences.every((p) => wordCount(p) == 5), isTrue);
    });

    test('pickRoundPuzzles prefers non-mastered, then refills from mastered', () {
      final lv = data.levelInfo(5).sentences;
      final mastered = {for (final p in lv.skip(5)) puzzleKey(p)};
      final picked = pickRoundPuzzles(data, 5, mastered: mastered, random: Random(1));
      expect(picked.length, min(data.constants.roundsPerGame, lv.length));
      final fresh = picked.where((p) => !mastered.contains(puzzleKey(p))).length;
      expect(fresh, 5);
      expect(picked.take(5).every((p) => !mastered.contains(puzzleKey(p))), isTrue);
    });
  });
}
