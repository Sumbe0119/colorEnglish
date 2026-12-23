import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:material_ui/material_ui.dart';

import '../../core/providers.dart';
import '../games/core/games_api.dart';
import '../auth/auth_controller.dart';

typedef RowData = Map<String, dynamic>;

final _board = FutureProvider.autoDispose.family<Leaderboard, GameKind?>((
  ref,
  game,
) {
  ref.watch(authControllerProvider.select((a) => a.user?.id));
  return ref.watch(gamesApiProvider).leaderboard(game: game);
});

class RankingsScreen extends ConsumerStatefulWidget {
  const RankingsScreen({super.key});
  @override
  ConsumerState<RankingsScreen> createState() => _RankingsState();
}

class _RankingsState extends ConsumerState<RankingsScreen> {
  GameKind? game;
  @override
  Widget build(BuildContext context) {
    final provider = _board(game);
    return Scaffold(
      appBar: AppBar(title: const Text('Тэргүүлэгчид')),
      body: SafeArea(
        child: Column(
          children: [
            SingleChildScrollView(
              scrollDirection: Axis.horizontal,
              child: Row(
                children: [
                  for (final kind in <GameKind?>[null, ...GameKind.values])
                    Padding(
                      padding: const EdgeInsets.all(6),
                      child: ChoiceChip(
                        label: Text(kind?.title ?? 'Нийт'),
                        selected: game == kind,
                        onSelected: (_) => setState(() => game = kind),
                      ),
                    ),
                ],
              ),
            ),
            Expanded(
              child: ref
                  .watch(provider)
                  .when(
                    loading: () =>
                        const Center(child: CircularProgressIndicator()),
                    error: (_, stack) => Center(
                      child: TextButton(
                        onPressed: () => ref.invalidate(provider),
                        child: const Text('Дахин ачаалах'),
                      ),
                    ),
                    data: (data) => RefreshIndicator(
                      onRefresh: () async {
                        ref.invalidate(provider);
                        await ref
                            .read(provider.future)
                            .then<void>((_) {}, onError: (Object _) {});
                      },
                      child: ListView(
                        physics: const AlwaysScrollableScrollPhysics(),
                        children: [
                          if (data.myRank != null)
                            ListTile(
                              title: Text('Миний байр · ${data.myRank}'),
                            ),
                          if (data.entries.isEmpty)
                            const ListTile(
                              title: Text('Оноо бүртгэгдээгүй байна'),
                            ),
                          for (final e in data.entries)
                            ListTile(
                              leading: Text('#${e.rank}'),
                              title: Text(
                                e.name,
                                overflow: TextOverflow.ellipsis,
                              ),
                              trailing: Text(
                                '${e.score} ${game?.unit ?? "оноо"}',
                              ),
                            ),
                        ],
                      ),
                    ),
                  ),
            ),
          ],
        ),
      ),
    );
  }
}

final _reading = FutureProvider.autoDispose.family<List<dynamic>, String>((
  ref,
  path,
) async {
  ref.watch(authControllerProvider.select((a) => a.user?.id));
  final data = (await ref.watch(apiClientProvider).dio.get<dynamic>(path)).data;
  return data is List ? data : data['chapters'] as List;
});

class LibraryScreen extends ConsumerWidget {
  const LibraryScreen({super.key, this.story});
  final RowData? story;
  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final provider = _reading(
      story == null ? '/reading/stories' : '/reading/stories/${story!["id"]}',
    );
    return Scaffold(
      appBar: AppBar(title: Text(story?['title'] ?? 'Унших')),
      body: SafeArea(
        child: ref
            .watch(provider)
            .when(
              loading: () => const Center(child: CircularProgressIndicator()),
              error: (_, stack) => Center(
                child: TextButton(
                  onPressed: () => ref.invalidate(provider),
                  child: const Text(
                    'Нээж чадсангүй. Эрх, холболтоо шалгаад дахин оролдох',
                  ),
                ),
              ),
              data: (rows) => RefreshIndicator(
                onRefresh: () async {
                  ref.invalidate(provider);
                  await ref
                      .read(provider.future)
                      .then<void>((_) {}, onError: (Object _) {});
                },
                child: ListView(
                  physics: const AlwaysScrollableScrollPhysics(),
                  padding: const EdgeInsets.all(12),
                  children: [
                    if (rows.isEmpty) const Text('Унших материал алга'),
                    for (final row in rows)
                      if (story == null)
                        ListTile(
                          title: Text(row['title']),
                          subtitle: Text(row['levelCode']),
                          enabled: row['isComingSoon'] != true,
                          onTap: () => Navigator.push(
                            context,
                            MaterialPageRoute<void>(
                              builder: (_) => LibraryScreen(story: row),
                            ),
                          ),
                        )
                      else if (row['canRead'] == true)
                        ExpansionTile(
                          title: Text(row['title']),
                          children: [
                            Padding(
                              padding: const EdgeInsets.all(12),
                              child: SelectableText(
                                row['body'],
                                style: const TextStyle(
                                  height: 1.65,
                                  fontSize: 17,
                                ),
                              ),
                            ),
                            for (final word in row['words'])
                              _SaveWord(word: word, storyId: story!['id']),
                          ],
                        )
                      else
                        ListTile(
                          title: Text(row['title']),
                          subtitle: const Text('VIP бүлэг'),
                        ),
                  ],
                ),
              ),
            ),
      ),
    );
  }
}

class _SaveWord extends ConsumerStatefulWidget {
  const _SaveWord({required this.word, required this.storyId});
  final RowData word;
  final String storyId;
  @override
  ConsumerState<_SaveWord> createState() => _SaveState();
}

class _SaveState extends ConsumerState<_SaveWord> {
  bool busy = false, saved = false;
  Future<void> save() async {
    setState(() => busy = true);
    try {
      await ref
          .read(apiClientProvider)
          .dio
          .post(
            '/reading/words/save',
            data: {
              'word': widget.word['word'],
              'meaningMn': widget.word['meaningMn'],
              'storyId': widget.storyId,
              'readingWordId': widget.word['id'],
            },
          );
      saved = true;
    } catch (_) {
      if (mounted) {
        ScaffoldMessenger.of(context)
            .showSnackBar(const SnackBar(content: Text('Хадгалж чадсангүй')));
      }
    } finally {
      if (mounted) setState(() => busy = false);
    }
  }

  @override
  Widget build(BuildContext context) => ListTile(
    title: Text(widget.word['word']),
    subtitle: Text(widget.word['meaningMn']),
    trailing: TextButton(
      onPressed: busy || saved ? null : save,
      child: Text(
        saved
            ? '✓'
            : busy
            ? '…'
            : 'Хадгалах',
      ),
    ),
  );
}

// Retry missed words after ten minutes. Successful reviews expand to one month.
const reviewMinutes = [10, 1440, 4320, 10080, 20160, 43200];
int nextStage(int stage, bool known) =>
    known ? (stage + 1).clamp(1, reviewMinutes.length - 1) : 0;

class WordReview extends ConsumerStatefulWidget {
  const WordReview({super.key});
  @override
  ConsumerState<WordReview> createState() => _WordReviewState();
}

class _WordReviewState extends ConsumerState<WordReview> {
  bool flipped = false, busy = false;
  @override
  Widget build(BuildContext context) {
    final provider = _reading('/reading/words/mine');
    final uid = ref.watch(authControllerProvider).user?.id;
    final prefs = ref.watch(prefsProvider);
    String key(dynamic word) => 'review:$uid:${word["id"]}';
    List<String> schedule(dynamic word) =>
        prefs.getStringList(key(word)) ?? ['0', '0'];
    return Scaffold(
      appBar: AppBar(title: const Text('Үгийн давтлага')),
      body: SafeArea(
        child: ref
            .watch(provider)
            .when(
              loading: () => const Center(child: CircularProgressIndicator()),
              error: (_, stack) => Center(
                child: TextButton(
                  onPressed: () => ref.invalidate(provider),
                  child: const Text('Дахин ачаалах'),
                ),
              ),
              data: (words) {
                final now = DateTime.now().millisecondsSinceEpoch;
                final due = words
                    .where((w) => (int.tryParse(schedule(w).last) ?? 0) <= now)
                    .toList();
                if (due.isEmpty) {
                  return Center(
                    child: TextButton(
                      onPressed: () => ref.invalidate(provider),
                      child: Text(
                        words.isEmpty
                            ? 'Өгүүллэгээс үг хадгалаарай'
                            : 'Давтах хугацаа болсон эсэхийг шалгах',
                      ),
                    ),
                  );
                }
                final word = due.first;
                Future<void> rate(bool known) async {
                  setState(() => busy = true);
                  final stage = nextStage(
                    int.tryParse(schedule(word).first) ?? 0,
                    known,
                  );
                  final next = DateTime.now().add(
                    Duration(minutes: reviewMinutes[stage]),
                  );
                  try {
                    final ok = await prefs.setStringList(key(word), [
                      '$stage',
                      '${next.millisecondsSinceEpoch}',
                    ]);
                    if (!ok) throw StateError('save');
                  } catch (_) {
                    if (context.mounted) {
                      ScaffoldMessenger.of(context).showSnackBar(
                        const SnackBar(
                          content: Text('Давтлагыг хадгалж чадсангүй'),
                        ),
                      );
                    }
                  } finally {
                    if (mounted) {
                      setState(() {
                        busy = false;
                        flipped = false;
                      });
                    }
                  }
                }

                return ListView(
                  padding: const EdgeInsets.all(20),
                  children: [
                    Text('Давтах үг · ${due.length}'),
                    const SizedBox(height: 28),
                    Text(
                      word['word'],
                      style: Theme.of(context).textTheme.headlineMedium,
                    ),
                    const SizedBox(height: 20),
                    if (flipped) ...[
                      Text(
                        word['meaningMn'],
                        style: Theme.of(context).textTheme.titleLarge,
                      ),
                      const SizedBox(height: 32),
                      OutlinedButton(
                        onPressed: busy ? null : () => rate(false),
                        child: const Text('Дахих · 10 минут'),
                      ),
                      FilledButton(
                        onPressed: busy ? null : () => rate(true),
                        child: const Text('Санасан'),
                      ),
                    ] else
                      OutlinedButton(
                        onPressed: () => setState(() => flipped = true),
                        child: const Text('Утгыг харах'),
                      ),
                  ],
                );
              },
            ),
      ),
    );
  }
}
