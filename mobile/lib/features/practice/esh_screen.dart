import 'dart:async';
import 'dart:convert';

import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:material_ui/material_ui.dart';

import '../../core/providers.dart';
import '../../core/widgets/section_title.dart';
import '../auth/auth_controller.dart';

class EshScreen extends ConsumerStatefulWidget {
  const EshScreen({super.key});
  @override
  ConsumerState<EshScreen> createState() => _EshState();
}

class _EshState extends ConsumerState<EshScreen> {
  late final String keyName;
  List<dynamic> questions = [];
  Map<String, String> picks = {};
  int deadline = 0;
  bool finished = false, review = false, failed = false, saveError = false;
  Timer? timer;
  int get now => DateTime.now().millisecondsSinceEpoch;
  bool get running => deadline > 0 && !finished;
  @override
  void initState() {
    super.initState();
    keyName =
        'esh:2026-a:${ref.read(authControllerProvider).user?.id ?? "guest"}';
    load();
  }

  Future<void> load() async {
    try {
      final data = jsonDecode(
        await rootBundle.loadString('assets/content/esh-2026-a.json'),
      ) as List;
      if (!mounted) return;
      questions = data;
      final raw = ref.read(prefsProvider).getString(keyName);
      if (raw != null) {
        final saved = jsonDecode(raw);
        picks = Map<String, String>.from(saved['picks']);
        deadline = saved['deadline'];
        finished = saved['finished'];
      }
      tick();
    } catch (_) {
      if (mounted) setState(() => failed = true);
    }
  }

  void tick() {
    timer?.cancel();
    if (running && now >= deadline) {
      finished = true;
      save();
    }
    if (running) timer = Timer(const Duration(seconds: 1), tick);
    setState(() {});
  }

  Future<void> save() async {
    try {
      final ok = await ref
          .read(prefsProvider)
          .setString(
            keyName,
            jsonEncode({
              'picks': picks,
              'deadline': deadline,
              'finished': finished,
            }),
          );
      if (!ok) throw StateError('save');
    } catch (_) {
      if (mounted) setState(() => saveError = true);
    }
  }

  @override
  void dispose() {
    timer?.cancel();
    super.dispose();
  }

  Future<void> change(bool timed) async {
    if (picks.isNotEmpty || deadline != 0) {
      final ok = await showDialog<bool>(
        context: context,
        builder: (ctx) => AlertDialog(
          title: Text(
            running
                ? 'Сорилыг дуусгах уу?'
                : 'Өмнөх оролдлогыг сольж эхлэх үү?',
          ),
          actions: [
            TextButton(
              onPressed: () => Navigator.pop(ctx, false),
              child: const Text('Буцах'),
            ),
            TextButton(
              onPressed: () => Navigator.pop(ctx, true),
              child: const Text('Тийм'),
            ),
          ],
        ),
      );
      if (!mounted || ok != true) return;
    }
    if (running) {
      finished = true;
    } else {
      picks = {};
      deadline = timed ? now + 4800000 : 0;
      finished = false;
      review = false;
      failed = false;
    }
    save();
    tick();
  }

  @override
  Widget build(BuildContext context) {
    final correct = questions.where((q) => picks[q['id']] == q['answer']);
    final score = correct.fold<int>(0, (a, q) => a + (q['weight'] as int));
    final seconds = ((deadline - now) / 1000).ceil().clamp(0, 4800);
    final items = questions
        .where((q) => !review || picks[q['id']] != q['answer'])
        .toList();
    return Scaffold(
      appBar: AppBar(
        title: Text(
          running
              ? '${seconds ~/ 60}:${(seconds % 60).toString().padLeft(2, "0")} · ${picks.length}/67'
              : 'ЭЕШ · 2026 А',
        ),
        actions: [
          if (running)
            TextButton(
              onPressed: () => change(false),
              child: const Text('Дуусгах'),
            ),
        ],
      ),
      body: SafeArea(
        child: failed
            ? Center(
                child: TextButton(
                  onPressed: () {
                    setState(() => failed = false);
                    load();
                  },
                  child: const Text('Дахин унших'),
                ),
              )
            : questions.isEmpty
            ? const Center(child: CircularProgressIndicator())
            : ListView.builder(
                padding: const EdgeInsets.all(16),
                itemCount: items.length + 1,
                itemBuilder: (context, index) {
                  if (index == 0) {
                    return Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        const SectionTitle('ЭЕШ бэлтгэл'),
                        const Text(
                          'ColorEnglish сургалтын материал. Түлхүүр нь албан ёсны биш.',
                        ),
                        if (saveError) const Text('Хадгалж чадсангүй'),
                        if (!running) ...[
                          Text(
                            '$score / 100 оноо · ${correct.length} зөв · ${picks.length} хариулсан',
                          ),
                          const SizedBox(height: 10),
                          Wrap(
                            spacing: 8,
                            runSpacing: 8,
                            children: [
                              FilledButton(
                                onPressed: () => change(true),
                                child: const Text('80 минутын сорил'),
                              ),
                              TextButton(
                                onPressed: () => change(false),
                                child: const Text('Шинэ дасгал'),
                              ),
                              if (finished)
                                TextButton(
                                  onPressed: () =>
                                      setState(() => review = !review),
                                  child: Text(
                                    review ? 'Бүгд' : 'Алдсан ба алгассан',
                                  ),
                                ),
                            ],
                          ),
                        ],
                        const SizedBox(height: 14),
                        LinearProgressIndicator(
                          minHeight: 8,
                          borderRadius: BorderRadius.circular(6),
                          value: picks.length / questions.length,
                        ),
                      ],
                    );
                  }
                  final q = items[index - 1];
                  final id = q['id'] as String;
                  final selected = picks[id];
                  final reveal = finished || (!running && selected != null);
                  final coll = q['collocation'];
                  return Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      const SizedBox(height: 24),
                      Text(
                        "${q['section']} · ${q['label']} · ${q['weight']} оноо",
                        style: Theme.of(context).textTheme.titleMedium,
                      ),
                      Text(q['task']),
                      Text(q['instruction']),
                      const SizedBox(height: 12),
                      if (q['note'] != null) Text(q['note']),
                      if (q['passage'] != null)
                        Text(q['passage']['summaryMn'].join('\n')),
                      if (q['bank'] != null)
                        for (final w in q['bank'])
                          Text("${w['key']}. ${w['text']}"),
                      if (q['prompt'] != null)
                        Text(
                          q['prompt'],
                          style: Theme.of(context).textTheme.titleMedium,
                        ),
                      if (q['segments'] != null)
                        Text(
                          (q['segments'] as List)
                              .map(
                                (s) => s is String
                                    ? s
                                    : "[${s['mark']}] ${s['text']}",
                              )
                              .join(),
                        ),
                      if (coll != null)
                        for (final word in coll['items'])
                          Text(
                            coll['blank'] == 'left'
                                ? "${coll['lead'] ?? ''} ___ $word"
                                : "$word ___",
                          ),
                      for (final o in q['options'])
                        Padding(
                          padding: const EdgeInsets.only(top: 8),
                          child: OutlinedButton(
                            style: OutlinedButton.styleFrom(
                              alignment: Alignment.centerLeft,
                              minimumSize: const Size(0, 50),
                              padding: const EdgeInsets.symmetric(
                                horizontal: 14,
                                vertical: 12,
                              ),
                              shape: RoundedRectangleBorder(
                                borderRadius: BorderRadius.circular(14),
                              ),
                              disabledForegroundColor: Theme.of(context)
                                  .colorScheme
                                  .onSurface,
                              backgroundColor: reveal && q['answer'] == o['key']
                                  ? Colors.green.withValues(alpha: .18)
                                  : selected == o['key']
                                  ? (reveal
                                            ? Theme.of(context)
                                                  .colorScheme
                                                  .error
                                            : Theme.of(context)
                                                  .colorScheme
                                                  .primary)
                                        .withValues(alpha: .14)
                                  : null,
                            ),
                            onPressed: reveal
                                ? null
                                : () {
                                    if (running && now >= deadline) {
                                      tick();
                                      return;
                                    }
                                    setState(() => picks[id] = o['key']);
                                    save();
                                  },
                            child: Text(
                              "${selected == o['key'] ? '● ' : ''}${o['key']}. ${o['text']}",
                            ),
                          ),
                        ),
                      if (reveal) ...[
                        const SizedBox(height: 16),
                        Text(
                          "${selected == q['answer']
                              ? 'Зөв'
                              : selected == null
                              ? 'Алгассан'
                              : 'Буруу'} · ${q['answer']}",
                        ),
                        const SizedBox(height: 6),
                        Text(q['why'], style: const TextStyle(height: 1.55)),
                        if (q['caution'] != null) Text(q['caution']),
                      ],
                      const Divider(),
                    ],
                  );
                },
              ),
      ),
    );
  }
}
