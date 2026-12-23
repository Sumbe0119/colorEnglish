import 'dart:convert';
import 'dart:io';
import 'dart:math';

import 'package:colorenglish_mobile/features/games/tug_of_war/tug_logic.dart';
import 'package:colorenglish_mobile/features/games/tug_of_war/tug_online_models.dart';
import 'package:flutter_test/flutter_test.dart';

Map<String, dynamic> _json() =>
    Map<String, dynamic>.from(jsonDecode(File('assets/content/games/tug_of_war.json').readAsStringSync()) as Map);

void main() {
  final json = _json();
  final bank = TugBank.fromJson(json);

  group('Тогтмолууд вэб/backend-тэй ижил (tug_of_war.json)', () {
    test('дүрмийн тогтмолууд', () {
      expect(json['pullStep'], pullStep);
      expect(json['wrongLockMs'], wrongLockMs);
      expect(json['correctLockMs'], correctLockMs);
      expect(json['countdownMs'], countdownMs);
      expect(json['questionsPerGame'], questionsPerGame);
      expect(json['pointsPerCorrect'], pointsPerCorrect);
      for (final d in Difficulty.values) {
        expect((json['winBonus'] as Map)[d.name], d.winBonus, reason: d.name);
      }
      expect([for (final d in json['durations'] as List) (d['value'], d['label'])], [for (final d in tugDurations) (d.value, d.label)]);
    });

    test('сан ба ботууд', () {
      expect(bank.tiers.keys.toSet(), {1, 2, 3, 4});
      for (final list in bank.tiers.values) {
        expect(list, isNotEmpty);
        for (final q in list) {
          expect(q.options, hasLength(4));
          expect(q.text, contains('___'));
        }
      }
      expect(bank.botLevels.map((b) => b.level), Difficulty.values);
      expect(bank.botNames, isNotEmpty);
    });
  });

  group('pickQuestions', () {
    test('60 асуулт, зөв хариулт нь сангийн эхний сонголт', () {
      final correctByText = {
        for (final list in bank.tiers.values)
          for (final q in list) q.text: q.options.first,
      };
      for (final d in Difficulty.values) {
        final qs = pickQuestions(bank, d, rng: Random(d.index));
        expect(qs, hasLength(questionsPerGame));
        for (final q in qs) {
          expect(q.options, hasLength(4));
          expect(q.answer, inInclusiveRange(0, 3));
          expect(q.options[q.answer], correctByText[q.text]);
        }
      }
    });

    test('хүндрэлийн түвшингүүдээс л сонгоно', () {
      final tierOf = {
        for (final e in bank.tiers.entries)
          for (final q in e.value) q.text: e.key,
      };
      final qs = pickQuestions(bank, Difficulty.expert, rng: Random(7));
      expect(qs.map((q) => tierOf[q.text]).toSet().difference({3, 4}), isEmpty);
    });

    test('backend-ийн шалгалтыг давна (4 сонголт, ≤60 тэмдэгт, ≥10 асуулт)', () {
      final qs = pickQuestions(bank, Difficulty.medium, rng: Random(3));
      expect(qs.length, greaterThanOrEqualTo(10));
      for (final q in qs) {
        final j = q.toJson();
        expect((j['options'] as List).every((o) => (o as String).length <= 60), isTrue);
        expect((j['text'] as String).length, lessThanOrEqualTo(200));
      }
    });
  });

  group('дүрэм', () {
    test('олс татах, шугам, хугацаа', () {
      var pos = 0.0;
      for (var i = 0; i < 9; i++) {
        pos = pullPos(pos, Team.blue);
      }
      expect(pos, 1.0);
      expect(winnerByLine(pos), Team.blue);
      expect(winnerByLine(pullPos(0, Team.red)), isNull);
      expect(winnerByLine(-1), Team.red);
      expect(winnerByTime(0), Winner.draw);
      expect(winnerByTime(-0.12), Winner.red);
      expect(winnerByTime(0.24), Winner.blue);
    });

    test('оноо', () {
      expect(tugScore(7, false, Difficulty.hard), 70);
      expect(tugScore(7, true, Difficulty.hard), 130);
      expect(tugScore(0, true, Difficulty.expert), 80);
    });

    test('formatClock', () {
      expect(formatClock(180000), '3:00');
      expect(formatClock(9001), '0:10');
      expect(formatClock(-5), '0:00');
    });

    test('splitBlank', () {
      expect(splitBlank('She ___ to school.'), ('She ', ' to school.'));
      expect(splitBlank('No blank'), ('No blank', ''));
    });

    test('planBotAnswer', () {
      final q = TugQuestion(text: 'I ___ a student.', options: const ['is', 'am', 'are', 'be'], answer: 1, mn: '');
      const sure = BotProfile(level: Difficulty.expert, label: '', hint: '', accuracy: 1, thinkMs: (1600, 3000));
      const never = BotProfile(level: Difficulty.easy, label: '', hint: '', accuracy: 0, thinkMs: (6500, 10000));
      final rng = Random(1);
      for (var i = 0; i < 50; i++) {
        final a = planBotAnswer(sure, q, rng);
        expect(a.correct, isTrue);
        expect(a.option, 1);
        expect(a.delayMs, inInclusiveRange(1600, 3000));
        final b = planBotAnswer(never, q, rng);
        expect(b.correct, isFalse);
        expect(b.option, isNot(1));
        expect(b.delayMs, inInclusiveRange(6500, 10000));
      }
    });
  });

  group('онлайн загварууд', () {
    test('RoomState.fromJson', () {
      final room = RoomState.fromJson({
        'code': 'AB2CD',
        'status': 'finished',
        'hostUserId': 'u1',
        'difficulty': 'hard',
        'durationSec': 300,
        'players': [
          {'userId': 'u1', 'name': 'Бат', 'team': 'red', 'isHost': true, 'connected': true, 'qIndex': 3, 'correct': 2, 'wrong': 1, 'lastResult': 'wrong', 'lastOption': 2},
          {'userId': 'u2', 'name': 'Сараа', 'team': 'blue', 'isHost': false, 'connected': true, 'qIndex': 32, 'correct': 9, 'wrong': 0, 'lastResult': null, 'lastOption': null},
        ],
        'questions': [
          {'text': 'I ___ ok.', 'options': ['am', 'is', 'are', 'be'], 'answer': 0, 'mn': ''},
        ],
        'pos': 1,
        'startAt': 1000,
        'endAt': 301000,
        'winner': 'blue',
        'reason': 'line',
        'createdAt': 1,
      });
      expect(room.status, RoomStatus.finished);
      expect(room.difficulty, Difficulty.hard);
      expect(room.winner, Winner.blue);
      expect(room.reason, FinishReason.line);
      expect(room.player('u1')!.lastCorrect, isFalse);
      expect(room.opponentOf('u1')!.name, 'Сараа');
      expect(room.questionAt(5)!.text, 'I ___ ok.');
      expect(room.pos, 1.0);
    });
  });
}
