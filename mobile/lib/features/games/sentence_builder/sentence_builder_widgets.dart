import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:material_ui/material_ui.dart';

import '../../../core/theme/app_colors.dart';
import '../../../core/theme/app_theme.dart';
import '../../../core/widgets/colored_sentence.dart';
import '../core/games_api.dart';

enum WordTileTone { normal, correct, wrong }

/// Үгийн chunky хавтан — өгүүлбэрийн гишүүний өнгөөр (Эзэн · Үйл үг · Тусагдахуун · Нөхцөл).
/// [placeholder] — үгийн сангаас аль хэдийн сонгогдсон үгийн "нүх" (хэмжээ нь хэвээр).
class WordTile extends StatefulWidget {
  const WordTile({
    super.key,
    required this.word,
    this.part,
    this.onTap,
    this.placeholder = false,
    this.tone = WordTileTone.normal,
    this.size = 18,
  });

  final String word;
  final SentencePart? part;
  final VoidCallback? onTap;
  final bool placeholder;
  final WordTileTone tone;
  final double size;

  @override
  State<WordTile> createState() => _WordTileState();
}

class _WordTileState extends State<WordTile> {
  bool _down = false;
  static const _depth = 4.0;

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    final text = Text(
      widget.word,
      style: display(widget.size, color: widget.placeholder ? Colors.transparent : _fg(c)),
    );
    final pad = EdgeInsets.symmetric(horizontal: widget.size * 0.75, vertical: widget.size * 0.42);
    if (widget.placeholder) {
      return Container(
        margin: const EdgeInsets.only(top: _depth),
        padding: pad,
        decoration: BoxDecoration(color: c.ink700, borderRadius: BorderRadius.circular(14)),
        child: text,
      );
    }
    final edge = _edge(c);
    final pressed = _down && widget.onTap != null;
    return Semantics(
      button: widget.onTap != null,
      label: widget.part == null ? widget.word : '${widget.word}, ${partLabel[widget.part]}',
      child: GestureDetector(
        behavior: HitTestBehavior.opaque,
        onTapDown: widget.onTap == null ? null : (_) => setState(() => _down = true),
        onTapCancel: () => setState(() => _down = false),
        onTapUp: widget.onTap == null ? null : (_) => setState(() => _down = false),
        onTap: widget.onTap == null
            ? null
            : () {
                HapticFeedback.selectionClick();
                widget.onTap!();
              },
        child: AnimatedContainer(
          duration: const Duration(milliseconds: 80),
          margin: EdgeInsets.only(top: pressed ? _depth : 0, bottom: pressed ? 0 : _depth),
          padding: pad,
          decoration: BoxDecoration(
            color: _face(c),
            borderRadius: BorderRadius.circular(14),
            border: Border.all(color: edge, width: 2),
            boxShadow: pressed ? const [] : [BoxShadow(color: edge, offset: const Offset(0, _depth))],
          ),
          child: text,
        ),
      ),
    );
  }

  Color _partColor(AppColors c) => widget.part == null ? c.mist100 : partColor(c, widget.part);

  Color _fg(AppColors c) => switch (widget.tone) {
        WordTileTone.correct => c.success,
        WordTileTone.wrong => c.danger,
        WordTileTone.normal => _partColor(c),
      };

  Color _edge(AppColors c) => switch (widget.tone) {
        WordTileTone.correct => c.success.withValues(alpha: 0.7),
        WordTileTone.wrong => c.danger.withValues(alpha: 0.7),
        WordTileTone.normal => widget.part == null ? c.ink600 : _partColor(c).withValues(alpha: 0.55),
      };

  Color _face(AppColors c) => switch (widget.tone) {
        WordTileTone.correct => Color.alphaBlend(c.success.withValues(alpha: 0.12), c.ink800),
        WordTileTone.wrong => Color.alphaBlend(c.danger.withValues(alpha: 0.1), c.ink800),
        WordTileTone.normal => Color.alphaBlend(_partColor(c).withValues(alpha: 0.08), c.ink800),
      };
}

/// Хариултын хоосон нүд (дугаартай). [next] — дараагийн бөглөх нүд.
class EmptySlot extends StatelessWidget {
  const EmptySlot({super.key, required this.number, required this.next});

  final int number;
  final bool next;

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    return Container(
      width: 46,
      height: 42,
      margin: const EdgeInsets.only(top: 4),
      alignment: Alignment.center,
      decoration: BoxDecoration(
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: next ? c.brand : c.ink600, width: next ? 2 : 1.5),
        color: next ? c.brand.withValues(alpha: 0.08) : null,
      ),
      child: Text('$number', style: display(12, color: next ? c.brand : c.mist500)),
    );
  }
}

/// "Өгүүлбэр бүтээх"-ийн шилдэг 5 (вэб: LeaderboardPanel compact). [refreshKey] өөрчлөгдвөл дахин ачаална.
class SbLeaderboard extends ConsumerStatefulWidget {
  const SbLeaderboard({super.key, this.refreshKey = 0});

  final int refreshKey;

  @override
  ConsumerState<SbLeaderboard> createState() => _SbLeaderboardState();
}

class _SbLeaderboardState extends ConsumerState<SbLeaderboard> {
  late Future<Leaderboard> _future = _load();

  Future<Leaderboard> _load() => ref.read(gamesApiProvider).leaderboard(game: GameKind.sentenceBuilder, limit: 5);

  @override
  void didUpdateWidget(SbLeaderboard old) {
    super.didUpdateWidget(old);
    if (old.refreshKey != widget.refreshKey) setState(() => _future = _load());
  }

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    return Container(
      padding: const EdgeInsets.fromLTRB(16, 14, 16, 10),
      decoration: BoxDecoration(
        color: c.ink800,
        borderRadius: BorderRadius.circular(20),
        border: Border.all(color: c.ink700, width: 2),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Row(
            children: [
              Icon(Icons.emoji_events_rounded, size: 20, color: c.modifier),
              const SizedBox(width: 6),
              Text('Тэргүүлэгчид', style: display(15, color: c.mist50)),
            ],
          ),
          const SizedBox(height: 8),
          FutureBuilder<Leaderboard>(
            future: _future,
            builder: (context, snap) {
              if (snap.connectionState != ConnectionState.done) {
                return const Padding(
                  padding: EdgeInsets.all(12),
                  child: Center(child: SizedBox(width: 22, height: 22, child: CircularProgressIndicator(strokeWidth: 2.5))),
                );
              }
              final lb = snap.data;
              if (lb == null) {
                return Padding(
                  padding: const EdgeInsets.symmetric(vertical: 8),
                  child: Text('Тэргүүлэгчдийг татаж чадсангүй', style: body(13.5, color: c.mist400)),
                );
              }
              if (lb.entries.isEmpty) {
                return Padding(
                  padding: const EdgeInsets.symmetric(vertical: 8),
                  child: Text('Одоогоор оноо алга — эхний тоглогч бол!', style: body(13.5, color: c.mist400)),
                );
              }
              return Column(
                children: [
                  for (final e in lb.entries)
                    Padding(
                      padding: const EdgeInsets.symmetric(vertical: 5),
                      child: Row(
                        children: [
                          SizedBox(
                            width: 28,
                            child: Text(
                              '#${e.rank}',
                              style: display(13.5, color: e.rank <= 3 ? c.modifier : c.mist500),
                            ),
                          ),
                          Expanded(
                            child: Text(e.name, overflow: TextOverflow.ellipsis, style: body(14.5, bold: true, color: c.mist100)),
                          ),
                          Text('${e.score}', style: display(15, color: c.brand)),
                        ],
                      ),
                    ),
                  if (lb.myRank != null && !lb.entries.any((e) => e.rank == lb.myRank)) ...[
                    Divider(color: c.ink700, height: 12),
                    Row(
                      children: [
                        SizedBox(width: 28, child: Text('#${lb.myRank}', style: display(13.5, color: c.brand))),
                        Expanded(child: Text('Та', style: body(14.5, bold: true, color: c.brand))),
                        Text('${lb.myScore ?? 0}', style: display(15, color: c.brand)),
                      ],
                    ),
                  ],
                ],
              );
            },
          ),
        ],
      ),
    );
  }
}
