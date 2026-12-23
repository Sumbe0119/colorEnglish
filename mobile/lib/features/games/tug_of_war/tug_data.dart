import 'dart:convert';

import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:shared_preferences/shared_preferences.dart';

import 'tug_logic.dart';

/// Асуултын сан + ботын профайл (tool/export_tug_of_war.cjs → assets/content/games/tug_of_war.json)
final tugBankProvider = FutureProvider<TugBank>((ref) async {
  final raw = jsonDecode(await rootBundle.loadString('assets/content/games/tug_of_war.json'));
  return TugBank.fromJson(Map<String, dynamic>.from(raw as Map));
});

/// Төхөөрөмж дээрх шилдэг үр дүн (вэб: loadBest/recordBest — ижил түлхүүр)
class TugBest {
  const TugBest({this.score = 0, this.wins = 0, this.plays = 0});

  final int score;
  final int wins;
  final int plays;
}

/// Сүүлд сонгосон тохиргоо (вэб: loadPrefs/savePrefs)
class TugPrefs {
  const TugPrefs({this.team = Team.red, this.difficulty = Difficulty.easy, this.duration = 180});

  final Team team;
  final Difficulty difficulty;
  final int duration;
}

class TugStorage {
  TugStorage(this._prefs);

  final SharedPreferences _prefs;

  static const _bestKey = 'ce.tug-of-war.best';
  static const _prefsKey = 'ce.tug-of-war.prefs';

  Map<String, dynamic> _read(String key) {
    try {
      final raw = _prefs.getString(key);
      return raw == null ? const {} : Map<String, dynamic>.from(jsonDecode(raw) as Map);
    } catch (_) {
      return const {};
    }
  }

  TugBest loadBest() {
    final v = _read(_bestKey);
    return TugBest(
      score: (v['score'] as num?)?.toInt() ?? 0,
      wins: (v['wins'] as num?)?.toInt() ?? 0,
      plays: (v['plays'] as num?)?.toInt() ?? 0,
    );
  }

  /// Тоглолт дууссаны дараа бүртгэнэ; шинэ рекорд бол true.
  bool recordBest(int score, bool won) {
    final prev = loadBest();
    _prefs.setString(
      _bestKey,
      jsonEncode({'score': score > prev.score ? score : prev.score, 'wins': prev.wins + (won ? 1 : 0), 'plays': prev.plays + 1}),
    );
    return score > prev.score;
  }

  TugPrefs loadPrefs() {
    final v = _read(_prefsKey);
    final d = (v['duration'] as num?)?.toInt();
    return TugPrefs(
      team: Team.parse(v['team']),
      difficulty: Difficulty.parse(v['difficulty']),
      duration: tugDurations.any((x) => x.value == d) ? d! : 180,
    );
  }

  void savePrefs(TugPrefs p) => _prefs.setString(
        _prefsKey,
        jsonEncode({'team': p.team.name, 'difficulty': p.difficulty.name, 'duration': p.duration}),
      );
}
