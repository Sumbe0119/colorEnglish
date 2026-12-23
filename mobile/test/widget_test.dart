import 'package:colorenglish_mobile/core/widgets/colored_sentence.dart';
import 'package:colorenglish_mobile/features/auth/widgets/auth_widgets.dart';
import 'package:colorenglish_mobile/features/content/grammar_content.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  group('tokenize (вэб: lib/grammar/markup.ts)', () {
    test('өнгөт гишүүдийг задална', () {
      final t = tokenize('[She](s) [is](v) [tired](o) [today](m).');
      expect(t.where((x) => x.part != null).map((x) => (x.text, x.part)).toList(), [
        ('She', SentencePart.subject),
        ('is', SentencePart.verb),
        ('tired', SentencePart.object),
        ('today', SentencePart.modifier),
      ]);
      expect(t.map((x) => x.text).join(), 'She is tired today.');
    });

    test('markup-гүй мөр нэг token', () {
      final t = tokenize('Hello world');
      expect(t.length, 1);
      expect(t.first.part, isNull);
    });

    test('stripMarkup', () {
      expect(stripMarkup('[I](s) [am](v) [a student](o).'), 'I am a student.');
    });
  });

  group('Validators (вэб: lib/auth-schemas.ts)', () {
    test('нууц үг', () {
      expect(Validators.newPassword('short1A'), isNotNull);
      expect(Validators.newPassword('alllowercase1'), isNotNull);
      expect(Validators.newPassword('GoodPass1'), isNull);
    });

    test('код', () {
      expect(Validators.code('12345'), isNotNull);
      expect(Validators.code('12a456'), isNotNull);
      expect(Validators.code('123456'), isNull);
    });

    test('и-мэйл', () {
      expect(Validators.email(''), isNotNull);
      expect(Validators.email('a@b'), isNotNull);
      expect(Validators.email('a@b.mn'), isNull);
    });
  });

  test('grammarLevelFor (вэб: learning-overview.ts)', () {
    expect(grammarLevelFor('B1_PLUS'), 'b1');
    expect(grammarLevelFor('C2'), 'c1');
    expect(grammarLevelFor(null), 'a1');
  });
}
