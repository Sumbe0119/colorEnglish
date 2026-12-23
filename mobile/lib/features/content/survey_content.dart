import 'dart:convert';

import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

/// assets/content/surveys.json (вэб: lib/learning-style.ts + lib/mbti.ts, tool/export_content.cjs)
final surveysProvider = FutureProvider<Surveys>((ref) async {
  final raw = jsonDecode(await rootBundle.loadString('assets/content/surveys.json')) as Map<String, dynamic>;
  return Surveys.fromJson(raw);
});

typedef SurveyOption = ({String value, String text});

class SurveyQuestion {
  const SurveyQuestion(this.id, this.text, this.options);

  final String id;
  final String text;
  final List<SurveyOption> options;
}

class StyleLabel {
  const StyleLabel(this.label, this.short, this.emoji, this.desc);

  final String label, short, emoji, desc;
}

class MbtiDimension {
  const MbtiDimension(this.key, this.letters, this.title, this.labels);

  final String key;
  final List<String> letters;
  final String title;
  final Map<String, String> labels;
}

class MbtiType {
  const MbtiType(this.name, this.emoji, this.desc);

  final String name, emoji, desc;
}

class Surveys {
  Surveys({
    required this.styles,
    required this.styleLabels,
    required this.styleQuestions,
    required this.styleTips,
    required this.styleFeatures,
    required this.mbtiLetters,
    required this.mbtiDimensions,
    required this.mbtiLetterLabels,
    required this.mbtiQuestions,
    required this.mbtiTypes,
    required this.mbtiLetterTips,
  });

  final List<String> styles;
  final Map<String, StyleLabel> styleLabels;
  final List<SurveyQuestion> styleQuestions;
  final Map<String, List<String>> styleTips;
  final Map<String, String> styleFeatures;

  final List<String> mbtiLetters;
  final List<MbtiDimension> mbtiDimensions;
  final Map<String, String> mbtiLetterLabels;
  final List<SurveyQuestion> mbtiQuestions;
  final Map<String, MbtiType> mbtiTypes;
  final Map<String, String> mbtiLetterTips;

  static Map<String, String> _strMap(dynamic m) => (m as Map).map((k, v) => MapEntry(k as String, v as String));

  static List<SurveyQuestion> _questions(dynamic list, String valueKey) => [
        for (final q in list as List)
          SurveyQuestion(q['id'] as String, q['text'] as String, [
            for (final o in q['options'] as List) (value: o[valueKey] as String, text: o['text'] as String),
          ]),
      ];

  factory Surveys.fromJson(Map<String, dynamic> j) {
    final ls = j['learningStyle'] as Map<String, dynamic>;
    final mb = j['mbti'] as Map<String, dynamic>;
    return Surveys(
      styles: List<String>.from(ls['styles'] as List),
      styleLabels: (ls['labels'] as Map).map(
        (k, v) => MapEntry(k as String, StyleLabel(v['label'] as String, v['short'] as String, v['emoji'] as String, v['desc'] as String)),
      ),
      styleQuestions: _questions(ls['questions'], 'style'),
      styleTips: (ls['tips'] as Map).map((k, v) => MapEntry(k as String, List<String>.from(v as List))),
      styleFeatures: _strMap(ls['features']),
      mbtiLetters: List<String>.from(mb['letters'] as List),
      mbtiDimensions: [
        for (final d in mb['dimensions'] as List)
          MbtiDimension(d['key'] as String, List<String>.from(d['letters'] as List), d['title'] as String, _strMap(d['labels'])),
      ],
      mbtiLetterLabels: _strMap(mb['letterLabels']),
      mbtiQuestions: _questions(mb['questions'], 'letter'),
      mbtiTypes: (mb['types'] as Map).map(
        (k, v) => MapEntry(k as String, MbtiType(v['name'] as String, v['emoji'] as String, v['desc'] as String)),
      ),
      mbtiLetterTips: _strMap(mb['letterTips']),
    );
  }

  /// Оноог их→бага дарааллаар (вэб: rankLearningStyles)
  List<String> rankStyles(Map<String, num> scores) => [...styles]..sort((a, b) => (scores[b] ?? 0).compareTo(scores[a] ?? 0));
}
