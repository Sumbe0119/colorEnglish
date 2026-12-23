import 'dart:typed_data';

import 'package:colorenglish_mobile/features/games/draw_guess/draw_guess_models.dart';
import 'package:colorenglish_mobile/features/games/draw_guess/draw_strokes.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  group('зураасны кодчилол (вэб: draw-canvas.tsx)', () {
    test('norm — 0..1, 3 оронтой бутархай, хязгаарлана', () {
      expect(norm(200, 400), 0.5);
      expect(norm(1, 3), 0.333);
      expect(norm(2, 3), 0.667);
      expect(norm(-10, 400), 0.0);
      expect(norm(900, 400), 1.0);
    });

    test('op id — base36, backend-ийн 24 тэмдэгтийн хязгаарт багтана', () {
      final id = newOpId();
      expect(RegExp(r'^[0-9a-z]+$').hasMatch(id), isTrue);
      expect(id.length, lessThanOrEqualTo(24));
      expect(newOpId(), isNot(id));
    });

    test('DrawOp JSON — вэбийн {id, tool, color, size, points} бүтэц', () {
      final op = DrawOp(id: 'abc', tool: DrawTool.eraser, color: '#ff7f27', size: 12, points: [0.1, 0.2]);
      expect(op.toJson(), {'id': 'abc', 'tool': 'eraser', 'color': '#ff7f27', 'size': 12, 'points': [0.1, 0.2]});
      final back = DrawOp.tryParse({'id': 'x', 'tool': 'fill', 'color': '#000000', 'size': 1, 'points': [0, 1]})!;
      expect(back.tool, DrawTool.fill);
      expect(back.points, [0.0, 1.0]);
      expect(DrawOp.tryParse({'id': 'x', 'tool': 'laser', 'color': '#000000', 'size': 1, 'points': []}), isNull);
    });

    test('StrokeBatcher — эхний цэг даруй, дараа нь 45мс тутамд ижил id-тай хэсэг', () {
      var now = 1000;
      final sent = <DrawOp>[];
      final b = StrokeBatcher(onOp: sent.add, clock: () => now);
      final live = b.begin(DrawTool.pen, '#000000', 6, 0.1, 0.1);
      expect(sent, hasLength(1));
      expect(sent.first.points, [0.1, 0.1]);
      expect(sent.first.id, live.id);

      now += 10;
      expect(b.move(0.2, 0.2), isTrue);
      // Хэт ойрхон цэг алгасагдана
      expect(b.move(0.2005, 0.2), isFalse);
      expect(sent, hasLength(1));

      now += 50;
      b.move(0.3, 0.3);
      expect(sent, hasLength(2));
      expect(sent[1].points, [0.2, 0.2, 0.3, 0.3]);
      expect(sent[1].id, live.id);

      now += 5;
      b.move(0.4, 0.4);
      b.end();
      expect(sent, hasLength(3));
      expect(sent[2].points, [0.4, 0.4]);
      expect(live.points, [0.1, 0.1, 0.2, 0.2, 0.3, 0.3, 0.4, 0.4]);
      expect(b.active, isFalse);
    });

    test('StrokeBatcher — нэг хэсэг backend-ийн 400 утгын хязгаараас хэтрэхгүй', () {
      final sent = <DrawOp>[];
      final b = StrokeBatcher(onOp: sent.add, clock: () => 0);
      b.begin(DrawTool.pen, '#000000', 6, 0, 0);
      for (var i = 1; i <= 400; i++) {
        b.move(i * 0.0025, 0);
      }
      b.end();
      expect(sent.every((o) => o.points.length <= 400), isTrue);
      expect(sent.fold<int>(0, (a, o) => a + o.points.length), 802);
    });

    test('mergeOp — ижил id-тай зураасыг залгана, будалтыг үргэлж шинээр нэмнэ', () {
      final ops = <DrawOp>[];
      expect(mergeOp(ops, DrawOp(id: 'a', tool: DrawTool.pen, color: '#000000', size: 6, points: [0, 0])), -1);
      expect(mergeOp(ops, DrawOp(id: 'a', tool: DrawTool.pen, color: '#000000', size: 6, points: [1, 1])), 0);
      expect(ops.single.points, [0, 0, 1, 1]);
      mergeOp(ops, DrawOp(id: 'f', tool: DrawTool.fill, color: '#ff0000', size: 1, points: [0.5, 0.5]));
      expect(ops, hasLength(2));
    });
  });

  group('floodFill', () {
    Uint8List white(int w, int h) => Uint8List(w * h * 4)..fillRange(0, w * h * 4, 255);

    test('хаалттай хүрээг дотор нь л будна', () {
      const w = 10, h = 10;
      final d = white(w, h);
      // x = 5 дээр босоо хар шугам
      for (var y = 0; y < h; y++) {
        final i = (y * w + 5) * 4;
        d[i] = 0;
        d[i + 1] = 0;
        d[i + 2] = 0;
      }
      expect(floodFill(d, w, h, 0.1, 0.1, '#ff0000'), isTrue);
      int px(int x, int y) => (d[(y * w + x) * 4] << 16) | (d[(y * w + x) * 4 + 1] << 8) | d[(y * w + x) * 4 + 2];
      expect(px(0, 0), 0xff0000);
      expect(px(4, 9), 0xff0000);
      expect(px(5, 3), 0x000000);
      expect(px(6, 3), 0xffffff);
      // Ижил өнгөөр дахин будахад өөрчлөгдөхгүй
      expect(floodFill(d, w, h, 0.1, 0.1, '#ff0000'), isFalse);
    });
  });

  group('туслах', () {
    test('nextHintIn — 10 сек тутамд, сүүлийн тип 30 дахь секундэд', () {
      expect(nextHintIn(40), 10);
      expect(nextHintIn(33), 3);
      expect(nextHintIn(15), 5);
      expect(nextHintIn(9), isNull);
      expect(nextHintIn(null), isNull);
    });

    test('өрөөний код', () {
      expect(sanitizeRoomCode('ab-c12xyz'), 'ABC12');
      expect(sanitizeRoomCode(' k7 '), 'K7');
    });

    test('RoomState parse', () {
      final r = RoomState.tryParse({
        'code': 'ABCDE',
        'status': 'drawing',
        'hostUserId': 'u1',
        'maxPlayers': 8,
        'players': [
          {'userId': 'u1', 'name': 'Бат', 'isHost': true, 'score': 120, 'connected': true, 'guessedAt': null, 'turnPoints': 0},
          {'userId': 'u2', 'name': 'Сараа', 'isHost': false, 'score': 90, 'connected': true, 'guessedAt': 1700000000000, 'turnPoints': 100},
        ],
        'round': 1,
        'totalRounds': 3,
        'turn': 2,
        'totalTurns': 6,
        'turnKey': 2,
        'drawerUserId': 'u1',
        'masked': 'c_t',
        'revealedWord': null,
        'chooseEndAt': null,
        'turnStartAt': 1,
        'turnEndAt': 40001,
        'createdAt': 0,
      })!;
      expect(r.status, RoomStatus.drawing);
      expect(r.inGame, isTrue);
      expect(r.drawer?.name, 'Бат');
      expect(r.player('u2')?.guessed, isTrue);
    });
  });
}
