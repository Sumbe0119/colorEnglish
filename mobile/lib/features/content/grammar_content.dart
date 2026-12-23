import 'dart:convert';

import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

/// Дүрмийн түвшнүүд — дараалал нь заах дараалал (вэб: lib/grammar/{a1..c1})
const grammarLevels = ['a1', 'a2', 'b1', 'b2', 'c1'];

/// CEFR түвшин → дүрмийн хичээлийн түвшин (B1+ → B1, C2 → C1). Вэб: grammarLevelFor
String grammarLevelFor(String? code) => switch (code) {
      'A2' => 'a2',
      'B1' || 'B1_PLUS' => 'b1',
      'B2' || 'B2_PLUS' => 'b2',
      'C1' || 'C2' => 'c1',
      _ => 'a1',
    };

class RuleSummary {
  const RuleSummary(this.id, this.title, this.titleMn, this.quizCount);

  final int id;
  final String title;
  final String titleMn;
  final int quizCount;
}

final grammarIndexProvider = FutureProvider<Map<String, List<RuleSummary>>>((ref) async {
  final raw = jsonDecode(await rootBundle.loadString('assets/content/grammar/index.json')) as List;
  return {
    for (final l in raw)
      l['level'] as String: [
        for (final r in l['rules'] as List)
          RuleSummary(r['id'] as int, r['title'] as String, r['titleMn'] as String, r['quizCount'] as int),
      ],
  };
});

final grammarRulesProvider = FutureProvider.family<List<GrammarRule>, String>((ref, level) async {
  final raw = jsonDecode(await rootBundle.loadString('assets/content/grammar/$level.json')) as List;
  return [for (final r in raw) GrammarRule.fromJson(Map<String, dynamic>.from(r as Map))];
});

typedef Example = ({String en, String mn});

List<Example> _examples(dynamic list) => [
      for (final e in (list as List?) ?? const []) (en: e['en'] as String, mn: e['mn'] as String),
    ];

class UseCase {
  const UseCase(this.title, this.description, this.examples);

  final String title;
  final String description;
  final List<Example> examples;
}

class RuleForm {
  const RuleForm(this.label, this.structure, this.examples);

  final String label;
  final String structure;
  final List<Example> examples;
}

class CommonMistake {
  const CommonMistake(this.wrong, this.correct, this.explanation);

  final String wrong, correct, explanation;
}

class DialogueLine {
  const DialogueLine(this.speaker, this.en, this.mn);

  final String speaker, en, mn;
}

class QuizQuestion {
  const QuizQuestion({
    required this.id,
    required this.ruleId,
    required this.kind,
    required this.question,
    required this.options,
    required this.answer,
    required this.explanation,
    this.hint,
  });

  final String id;
  final int ruleId;

  /// fill | correct | translate
  final String kind;
  final String question;
  final List<String> options;
  final String answer;
  final String explanation;
  final String? hint;

  String get kindLabel => switch (kind) {
        'fill' => 'Хоосон зайг нөхөөрэй',
        'correct' => 'Зөв хувилбарыг сонгоорой',
        'translate' => 'Орчуулгыг сонгоорой',
        _ => 'Зөв хариултыг сонгоорой',
      };
}

class GrammarRule {
  const GrammarRule({
    required this.id,
    required this.title,
    required this.titleMn,
    required this.hook,
    required this.summary,
    required this.description,
    required this.structure,
    required this.structureParts,
    required this.tip,
    required this.examples,
    required this.useCases,
    required this.forms,
    required this.signalWords,
    required this.notes,
    required this.commonMistakes,
    required this.contrastTitle,
    required this.contrastPoints,
    required this.dialogue,
    required this.quiz,
  });

  final int id;
  final String title, titleMn, hook, summary, description, structure, tip;

  /// (text, part) — part нь subject/verb/object/modifier/plain
  final List<({String text, String part})> structureParts;
  final List<Example> examples;
  final List<UseCase> useCases;
  final List<RuleForm> forms;
  final List<String> signalWords;
  final List<String> notes;
  final List<CommonMistake> commonMistakes;
  final String contrastTitle;
  final List<String> contrastPoints;
  final List<DialogueLine> dialogue;
  final List<QuizQuestion> quiz;

  factory GrammarRule.fromJson(Map<String, dynamic> j) {
    final contrast = (j['mongolianContrast'] as Map?) ?? const {};
    return GrammarRule(
      id: j['id'] as int,
      title: j['title'] as String,
      titleMn: j['titleMn'] as String,
      hook: (j['hook'] as String?) ?? '',
      summary: (j['summary'] as String?) ?? '',
      description: (j['description'] as String?) ?? '',
      structure: (j['structure'] as String?) ?? '',
      structureParts: [
        for (final p in (j['structureParts'] as List?) ?? const []) (text: p['text'] as String, part: p['part'] as String),
      ],
      tip: (j['tip'] as String?) ?? '',
      examples: _examples(j['examples']),
      useCases: [
        for (final u in (j['useCases'] as List?) ?? const [])
          UseCase(u['title'] as String, u['description'] as String, _examples(u['examples'])),
      ],
      forms: [
        for (final f in (j['forms'] as List?) ?? const [])
          RuleForm(f['label'] as String, f['structure'] as String, _examples(f['examples'])),
      ],
      signalWords: List<String>.from((j['signalWords'] as List?) ?? const []),
      notes: List<String>.from((j['notes'] as List?) ?? const []),
      commonMistakes: [
        for (final m in (j['commonMistakes'] as List?) ?? const [])
          CommonMistake(m['wrong'] as String, m['correct'] as String, m['explanation'] as String),
      ],
      contrastTitle: (contrast['title'] as String?) ?? '',
      contrastPoints: List<String>.from((contrast['points'] as List?) ?? const []),
      dialogue: [
        for (final d in (j['dialogue'] as List?) ?? const [])
          DialogueLine(d['speaker'] as String, d['en'] as String, d['mn'] as String),
      ],
      quiz: [
        for (final q in (j['quiz'] as List?) ?? const [])
          QuizQuestion(
            id: q['id'] as String,
            ruleId: q['ruleId'] as int,
            kind: q['kind'] as String,
            question: q['question'] as String,
            options: List<String>.from(q['options'] as List),
            answer: q['answer'] as String,
            explanation: (q['explanation'] as String?) ?? '',
            hint: q['hint'] as String?,
          ),
      ],
    );
  }
}
