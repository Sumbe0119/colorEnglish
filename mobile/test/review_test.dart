import 'package:flutter_test/flutter_test.dart';
import 'package:colorenglish_mobile/features/practice/library_screen.dart';

void main() {
  test('missed word resets, recall intervals grow and cap', () {
    expect(reviewMinutes[nextStage(4, false)], 10);
    expect(reviewMinutes[nextStage(0, true)], 1440);
    expect(nextStage(1, true), 2);
    expect(nextStage(5, true), 5);
  });
}
