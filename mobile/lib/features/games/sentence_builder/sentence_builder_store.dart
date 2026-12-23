import 'dart:convert';

import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:shared_preferences/shared_preferences.dart';

import '../../../core/providers.dart';
import 'sentence_builder_logic.dart';

/// assets/content/games/sentence_builder.json (tool/export_sentence_builder.cjs)
final sentenceBuilderDataProvider = FutureProvider<SentenceBuilderData>((ref) async {
  final raw = jsonDecode(await rootBundle.loadString('assets/content/games/sentence_builder.json'));
  return SentenceBuilderData.fromJson(Map<String, dynamic>.from(raw as Map));
});

final sentenceBuilderStoreProvider = Provider<SentenceBuilderStore>((ref) => SentenceBuilderStore(ref.watch(prefsProvider)));

typedef BestScore = ({int score, int correct});

/// Төхөөрөмж дээрх явц (вэбийн localStorage-тэй ижил түлхүүрүүд):
/// нээгдсэн level, эзэмшсэн өгүүлбэрүүд (сервертэй нэгтгэнэ), шилдэг оноо.
class SentenceBuilderStore {
  SentenceBuilderStore(this._prefs);

  final SharedPreferences _prefs;

  static const _unlockedKey = 'ce.sentence-builder.unlocked';
  static const _masteryKey = 'ce.sentence-builder.mastered';
  static const _bestKey = 'ce.sentence-builder.best';

  int loadUnlocked(int levelCount) => (_prefs.getInt(_unlockedKey) ?? 1).clamp(1, levelCount);

  Future<void> saveUnlocked(int level) => _prefs.setInt(_unlockedKey, level);

  Set<String> loadMastered() {
    try {
      final raw = _prefs.getString(_masteryKey);
      if (raw == null) return {};
      final list = jsonDecode(raw);
      return list is List ? list.whereType<String>().toSet() : {};
    } catch (_) {
      return {};
    }
  }

  Future<void> saveMastered(Set<String> keys) => _prefs.setString(_masteryKey, jsonEncode(keys.toList()));

  BestScore? loadBest() {
    try {
      final raw = _prefs.getString(_bestKey);
      if (raw == null) return null;
      final v = jsonDecode(raw) as Map;
      final score = v['score'];
      final correct = v['correct'];
      if (score is! num || correct is! num) return null;
      return (score: score.toInt(), correct: correct.toInt());
    } catch (_) {
      return null;
    }
  }

  /// Шинэ рекорд бол хадгалаад true
  bool saveBestIfBetter(BestScore result) {
    final prev = loadBest();
    if (prev != null && prev.score >= result.score) return false;
    _prefs.setString(
      _bestKey,
      jsonEncode({'score': result.score, 'correct': result.correct, 'at': DateTime.now().toUtc().toIso8601String()}),
    );
    return true;
  }
}
