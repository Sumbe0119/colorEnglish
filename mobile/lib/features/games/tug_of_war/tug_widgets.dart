import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:material_ui/material_ui.dart';

import '../../../core/theme/app_colors.dart';
import '../../../core/theme/app_theme.dart';
import '../../../core/widgets/chunky_button.dart';
import '../../../core/widgets/chunky_card.dart';
import '../../../core/widgets/select_tile.dart';
import '../core/games_api.dart';
import '../core/game_widgets.dart';
import '../core/art/art.dart';
import 'tug_logic.dart';
import 'tug_scene.dart';

/// Нэг хариултын үр дүн (картын сонголтуудыг будна)
typedef CardFeedback = ({int option, bool correct, int answer});

enum TugMode { solo, online }

Color teamColor(AppColors c, Team t) => t == Team.red ? c.danger : c.subject;

/// "Ганцаараа / Онлайн" шилжүүлэгч (вэб: ModeSwitch)
class TugModeSwitch extends StatelessWidget {
  const TugModeSwitch({super.key, required this.mode, required this.onMode});

  final TugMode mode;
  final ValueChanged<TugMode> onMode;

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    Widget item(TugMode m, IconData icon, String label) {
      final on = mode == m;
      return Expanded(
        child: Semantics(
          button: true,
          selected: on,
          child: GestureDetector(
            behavior: HitTestBehavior.opaque,
            onTap: on
                ? null
                : () {
                    HapticFeedback.selectionClick();
                    onMode(m);
                  },
            child: AnimatedContainer(
              duration: const Duration(milliseconds: 180),
              padding: const EdgeInsets.symmetric(vertical: 10),
              decoration: BoxDecoration(color: on ? c.brand : Colors.transparent, borderRadius: BorderRadius.circular(12)),
              child: Row(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  Icon(icon, size: 18, color: on ? c.onBrand : c.mist300),
                  const SizedBox(width: 6),
                  Text(label, style: display(14, color: on ? c.onBrand : c.mist300)),
                ],
              ),
            ),
          ),
        ),
      );
    }

    return Container(
      padding: const EdgeInsets.all(4),
      decoration: BoxDecoration(
        color: c.ink800,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: c.ink700, width: 2),
      ),
      child: Row(
        children: [
          item(TugMode.solo, Icons.smart_toy_rounded, 'Ганцаараа'),
          const SizedBox(width: 4),
          item(TugMode.online, Icons.groups_rounded, 'Онлайн'),
        ],
      ),
    );
  }
}

class TugSectionLabel extends StatelessWidget {
  const TugSectionLabel(this.text, {super.key, this.trailing});

  final String text;
  final Widget? trailing;

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    return Padding(
      padding: const EdgeInsets.only(bottom: 8),
      child: Row(
        children: [
          Expanded(child: Text(text.toUpperCase(), style: display(12.5, color: c.mist400).copyWith(letterSpacing: 1))),
          ?trailing,
        ],
      ),
    );
  }
}

/// Баг сонгох хавтан — багийн робот (сонгосон бол баярлана), нэр, (lobby-д) тоглогчийн нэр.
/// [empty] = lobby-д хоосон суудал (бүдэг робот).
class TeamTile extends StatelessWidget {
  const TeamTile({
    super.key,
    required this.team,
    required this.selected,
    this.subtitle,
    this.crown = false,
    this.empty = false,
    this.onTap,
  });

  final Team team;
  final bool selected;
  final String? subtitle;
  final bool crown;
  final bool empty;
  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    final tc = teamColor(c, team);
    return ChunkyCard(
      onTap: onTap,
      radius: 20,
      borderColor: selected ? tc : c.ink700,
      color: selected ? Color.alphaBlend(tc.withValues(alpha: 0.12), c.ink800) : c.ink800,
      padding: const EdgeInsets.fromLTRB(10, 10, 10, 10),
      child: Column(
        children: [
          SizedBox(
            height: 62,
            child: Stack(
              alignment: Alignment.bottomCenter,
              clipBehavior: Clip.none,
              children: [
                // Тавцан
                Positioned(
                  bottom: 0,
                  child: Container(
                    width: 54,
                    height: 9,
                    decoration: BoxDecoration(color: tc.withValues(alpha: 0.22), borderRadius: BorderRadius.circular(99)),
                  ),
                ),
                Padding(
                  padding: const EdgeInsets.only(bottom: 3),
                  child: Opacity(
                    opacity: empty ? 0.3 : 1,
                    child: Robot(
                      size: 58,
                      body: robotColor(team),
                      mood: selected ? RobotMood.happy : RobotMood.idle,
                      facing: team == Team.red ? 1 : -1,
                    ),
                  ),
                ),
                if (crown)
                  Positioned(
                    top: -4,
                    right: 0,
                    child: Icon(Icons.workspace_premium_rounded, size: 20, color: c.modifier),
                  ),
              ],
            ),
          ),
          const SizedBox(height: 6),
          Text(team.label, style: display(15, color: selected ? tc : c.mist50), overflow: TextOverflow.ellipsis),
          if (subtitle != null)
            Text(
              subtitle!,
              style: body(12.5, color: empty ? c.mist500 : c.mist300),
              overflow: TextOverflow.ellipsis,
              textAlign: TextAlign.center,
            ),
        ],
      ),
    );
  }
}

/// Тэнцүү өргөнтэй сонголтын мөр (хүндрэл, хугацаа)
class ChoiceRow<T> extends StatelessWidget {
  const ChoiceRow({super.key, required this.items, required this.value, required this.label, this.onChanged});

  final List<T> items;
  final T value;
  final String Function(T) label;

  /// null бол идэвхгүй (зочин lobby-д эзэн сонгоно)
  final ValueChanged<T>? onChanged;

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    return Row(
      children: [
        for (var i = 0; i < items.length; i++) ...[
          if (i > 0) const SizedBox(width: 8),
          Expanded(
            child: Builder(builder: (context) {
              final on = items[i] == value;
              final enabled = onChanged != null;
              return ChunkyCard(
                onTap: enabled && !on ? () => onChanged!(items[i]) : null,
                radius: 14,
                borderColor: on ? c.brand : c.ink700,
                color: on ? Color.alphaBlend(c.brand.withValues(alpha: 0.14), c.ink800) : c.ink800,
                padding: const EdgeInsets.symmetric(vertical: 10, horizontal: 2),
                child: Text(
                  label(items[i]),
                  textAlign: TextAlign.center,
                  maxLines: 1,
                  overflow: TextOverflow.fade,
                  softWrap: false,
                  style: display(13.5, color: on ? c.brand : (enabled ? c.mist200 : c.mist500)),
                ),
              );
            }),
          ),
        ],
      ],
    );
  }
}

/// Дүрэм + шилдгүүд — дэлгэх хэсэг (вэб: StartMore / StartRules / LeaderboardPanel)
class TugRulesCard extends StatefulWidget {
  const TugRulesCard({super.key, required this.rules, this.label = 'Дүрэм ба шилдгүүд', this.extra});

  final List<String> rules;
  final String label;
  final Widget? extra;

  @override
  State<TugRulesCard> createState() => _TugRulesCardState();
}

class _TugRulesCardState extends State<TugRulesCard> {
  bool _open = false;

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        TextButton.icon(
          onPressed: () => setState(() => _open = !_open),
          icon: Icon(_open ? Icons.expand_less_rounded : Icons.expand_more_rounded, color: c.mist400),
          label: Text(widget.label, style: body(14, bold: true, color: c.mist400)),
        ),
        AnimatedSize(
          duration: const Duration(milliseconds: 220),
          curve: Curves.easeOutCubic,
          alignment: Alignment.topCenter,
          child: !_open
              ? const SizedBox(width: double.infinity)
              : Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    ?widget.extra,
                    if (widget.extra != null) const SizedBox(height: 12),
                    for (final r in widget.rules)
                      Padding(
                        padding: const EdgeInsets.only(bottom: 8),
                        child: Row(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Padding(
                              padding: const EdgeInsets.only(top: 2),
                              child: Icon(Icons.check_circle_rounded, size: 17, color: c.object),
                            ),
                            const SizedBox(width: 8),
                            Expanded(child: Text(r, style: body(14, color: c.mist200))),
                          ],
                        ),
                      ),
                    const SizedBox(height: 4),
                    const TugLeaderboard(),
                  ],
                ),
        ),
      ],
    );
  }
}

/// Олс татахын шилдэг 5 (вэб: LeaderboardPanel scope=TUG_OF_WAR limit=5)
class TugLeaderboard extends ConsumerStatefulWidget {
  const TugLeaderboard({super.key, this.refreshKey = 0});

  final int refreshKey;

  @override
  ConsumerState<TugLeaderboard> createState() => _TugLeaderboardState();
}

class _TugLeaderboardState extends ConsumerState<TugLeaderboard> {
  late Future<Leaderboard> _future = _load();

  Future<Leaderboard> _load() => ref.read(gamesApiProvider).leaderboard(game: GameKind.tugOfWar, limit: 5);

  @override
  void didUpdateWidget(covariant TugLeaderboard old) {
    super.didUpdateWidget(old);
    if (old.refreshKey != widget.refreshKey) _future = _load();
  }

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    return Container(
      padding: const EdgeInsets.fromLTRB(14, 12, 14, 8),
      decoration: BoxDecoration(
        color: c.ink800,
        borderRadius: BorderRadius.circular(18),
        border: Border.all(color: c.ink700, width: 2),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Row(
            children: [
              Icon(Icons.emoji_events_rounded, size: 18, color: c.modifier),
              const SizedBox(width: 6),
              Text('Шилдгүүд', style: display(14, color: c.mist100)),
            ],
          ),
          const SizedBox(height: 6),
          FutureBuilder<Leaderboard>(
            future: _future,
            builder: (context, snap) {
              if (snap.connectionState != ConnectionState.done) {
                return const Padding(
                  padding: EdgeInsets.symmetric(vertical: 10),
                  child: Center(child: SizedBox(width: 20, height: 20, child: CircularProgressIndicator(strokeWidth: 2.5))),
                );
              }
              final lb = snap.data;
              if (lb == null || lb.entries.isEmpty) {
                return Padding(
                  padding: const EdgeInsets.symmetric(vertical: 8),
                  child: Text(snap.hasError ? 'Ачаалж чадсангүй' : 'Одоогоор оноо алга', style: body(13, color: c.mist500)),
                );
              }
              return Column(
                children: [
                  for (final e in lb.entries)
                    Padding(
                      padding: const EdgeInsets.symmetric(vertical: 4),
                      child: Row(
                        children: [
                          SizedBox(width: 26, child: Text('${e.rank}', style: display(14, color: e.rank <= 3 ? c.modifier : c.mist400))),
                          Expanded(child: Text(e.name, style: body(14, color: c.mist100), overflow: TextOverflow.ellipsis)),
                          Text('${e.score}', style: display(14, color: c.brand)),
                        ],
                      ),
                    ),
                  if (lb.myRank != null && !lb.entries.any((e) => e.rank == lb.myRank))
                    Padding(
                      padding: const EdgeInsets.only(top: 4, bottom: 2),
                      child: Text('Таны байр: #${lb.myRank} · ${lb.myScore ?? 0} оноо', style: body(12.5, bold: true, color: c.mist400)),
                    ),
                ],
              );
            },
          ),
        ],
      ),
    );
  }
}

// ───────────────────────── Асуултын карт ─────────────────────────

/// Өөрийн асуулт: өгүүлбэр (хоосон зайтай) + монгол утга + 2×2 том сонголт.
/// Шинэ асуулт бүрт ([round] өөрчлөгдөхөд) PopIn; зөв бол "+10" хөвнө, буруу бол ([wrongTick]) чичирнэ.
class QuestionPanel extends StatelessWidget {
  const QuestionPanel({
    super.key,
    required this.team,
    required this.question,
    required this.feedback,
    required this.enabled,
    required this.onPick,
    this.round = 0,
    this.wrongTick = 0,
  });

  final Team team;
  final TugQuestion? question;
  final CardFeedback? feedback;
  final bool enabled;
  final ValueChanged<int> onPick;
  final int round;
  final int wrongTick;

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    final q = question;
    final fb = feedback;
    final tc = teamColor(c, team);

    TileTone tone(int i) {
      if (fb == null) return q == null ? TileTone.muted : TileTone.normal;
      if (i == fb.option) return fb.correct ? TileTone.correct : TileTone.wrong;
      if (i == fb.answer) return TileTone.correct;
      return TileTone.muted;
    }

    final options = q?.options ?? const ['', '', '', ''];
    Widget tile(int i) => PopIn(
          key: ValueKey('t$round-$i'),
          delay: Duration(milliseconds: 60 + i * 45),
          from: 0.7,
          duration: const Duration(milliseconds: 320),
          child: SelectTile(
            title: i < options.length && options[i].isNotEmpty ? options[i] : ' ',
            center: true,
            tone: tone(i),
            onTap: enabled && fb == null && q != null ? () => onPick(i) : null,
          ),
        );

    final card = AnimatedContainer(
      duration: const Duration(milliseconds: 200),
      // Stack дотор байгаа тул өргөнийг заавал өгнө (үгүй бол текстийн хэмжээгээр агшина)
      width: double.infinity,
      padding: const EdgeInsets.fromLTRB(18, 16, 18, 14),
      decoration: BoxDecoration(
        color: fb == null ? c.ink800 : Color.alphaBlend((fb.correct ? c.success : c.danger).withValues(alpha: 0.08), c.ink800),
        borderRadius: BorderRadius.circular(22),
        border: Border.all(
          color: fb == null ? tc.withValues(alpha: 0.55) : (fb.correct ? c.success : c.danger),
          width: 2.5,
        ),
        boxShadow: [BoxShadow(color: (fb == null ? c.ink700 : (fb.correct ? c.success : c.danger)).withValues(alpha: 0.6), offset: const Offset(0, 4))],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          if (q == null) Text('…', style: display(22, color: c.mist500)) else _Sentence(question: q, feedback: fb),
          if (q != null && q.mn.isNotEmpty) ...[
            const SizedBox(height: 6),
            Text(q.mn, style: body(13.5, color: c.mist400)),
          ],
        ],
      ),
    );

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Stack(
          clipBehavior: Clip.none,
          children: [
            Shake(trigger: wrongTick, child: PopIn(key: ValueKey('q$round'), from: 0.6, child: card)),
            if (fb != null && fb.correct)
              Positioned(
                right: 14,
                top: -6,
                child: FloatUpText('+$pointsPerCorrect', key: ValueKey('up$round'), color: c.success, size: 28),
              ),
          ],
        ),
        SizedBox(
          height: 34,
          child: Center(
            child: AnimatedSwitcher(
              duration: const Duration(milliseconds: 160),
              transitionBuilder: (child, a) => ScaleTransition(scale: a, child: FadeTransition(opacity: a, child: child)),
              child: fb == null
                  ? const SizedBox.shrink()
                  : Row(
                      key: ValueKey(fb),
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        Icon(fb.correct ? Icons.check_circle_rounded : Icons.cancel_rounded,
                            size: 20, color: fb.correct ? c.success : c.danger),
                        const SizedBox(width: 6),
                        Text(
                          fb.correct ? 'Зөв! Олс татлаа 💪' : 'Буруу байна',
                          style: display(15, color: fb.correct ? c.success : c.danger),
                        ),
                      ],
                    ),
            ),
          ),
        ),
        Row(children: [Expanded(child: tile(0)), const SizedBox(width: 10), Expanded(child: tile(1))]),
        const SizedBox(height: 10),
        Row(children: [Expanded(child: tile(2)), const SizedBox(width: 10), Expanded(child: tile(3))]),
      ],
    );
  }
}

class _Sentence extends StatelessWidget {
  const _Sentence({required this.question, required this.feedback});

  final TugQuestion question;
  final CardFeedback? feedback;

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    final (before, after) = splitBlank(question.text);
    final fb = feedback;
    final filled = fb != null && fb.option < question.options.length ? question.options[fb.option] : null;
    final style = display(21, weight: FontWeight.w700, color: c.mist50, height: 1.45);
    final blankColor = fb == null ? c.mist400 : (fb.correct ? c.success : c.danger);
    return Text.rich(
      TextSpan(
        style: style,
        children: [
          TextSpan(text: before),
          WidgetSpan(
            alignment: PlaceholderAlignment.baseline,
            baseline: TextBaseline.alphabetic,
            child: Container(
              constraints: const BoxConstraints(minWidth: 56),
              margin: const EdgeInsets.symmetric(horizontal: 3),
              padding: const EdgeInsets.symmetric(horizontal: 6),
              decoration: BoxDecoration(
                color: fb == null ? Colors.transparent : blankColor.withValues(alpha: 0.12),
                border: Border(bottom: BorderSide(color: blankColor, width: 3)),
                borderRadius: const BorderRadius.vertical(top: Radius.circular(6)),
              ),
              child: Text(
                filled ?? ' ',
                textAlign: TextAlign.center,
                style: style.copyWith(
                  color: blankColor,
                  decoration: fb != null && !fb.correct ? TextDecoration.lineThrough : null,
                  decorationColor: blankColor,
                ),
              ),
            ),
          ),
          TextSpan(text: after),
        ],
      ),
    );
  }
}

/// Эсрэг талын (бот / өрсөлдөгч) товч мөр: нэр, төлөв, одоогийн өгүүлбэр.
class OpponentStrip extends StatelessWidget {
  const OpponentStrip({
    super.key,
    required this.team,
    required this.name,
    required this.tag,
    required this.question,
    required this.feedback,
    required this.thinking,
    this.tripTick = 0,
  });

  final Team team;
  final String name;
  final String tag;
  final TugQuestion? question;
  final CardFeedback? feedback;
  final bool thinking;

  /// Буруу хариулах бүрт нэмэгдэнэ — робот чичирнэ
  final int tripTick;

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    final tc = teamColor(c, team);
    final fb = feedback;
    final q = question;
    String sentence = '';
    if (q != null) {
      final (b, a) = splitBlank(q.text);
      final fill = fb != null && fb.option < q.options.length ? q.options[fb.option] : '___';
      sentence = '$b$fill$a';
    }
    final (statusText, statusColor) = fb != null
        ? (fb.correct ? ('зөв хариуллаа — олс татлаа!', c.success) : ('буруу хариуллаа', c.danger))
        : (thinking ? ('бодож байна…', c.mist400) : ('', c.mist400));

    return AnimatedContainer(
      duration: const Duration(milliseconds: 200),
      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
      decoration: BoxDecoration(
        color: Color.alphaBlend(tc.withValues(alpha: 0.06), c.ink800),
        borderRadius: BorderRadius.circular(18),
        border: Border.all(
          color: fb == null ? tc.withValues(alpha: 0.35) : (fb.correct ? c.success : c.danger).withValues(alpha: 0.7),
          width: 2,
        ),
      ),
      child: Row(
        children: [
          SizedBox(
            width: 30,
            height: 44,
            child: Shake(
              trigger: tripTick,
              distance: 5,
              child: Robot(
                size: 44,
                body: robotColor(team),
                facing: team == Team.red ? 1 : -1,
                mood: fb == null ? RobotMood.idle : (fb.correct ? RobotMood.happy : RobotMood.scared),
              ),
            ),
          ),
          const SizedBox(width: 10),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    Flexible(child: Text(name, style: display(14, color: c.mist50), overflow: TextOverflow.ellipsis)),
                    const SizedBox(width: 6),
                    Container(
                      padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 1),
                      decoration: BoxDecoration(color: tc.withValues(alpha: 0.16), borderRadius: BorderRadius.circular(6)),
                      child: Text(tag, style: display(10, color: tc).copyWith(letterSpacing: 0.8)),
                    ),
                    const Spacer(),
                    if (statusText.isNotEmpty)
                      Flexible(
                        flex: 3,
                        child: _Blink(
                          active: fb == null && thinking,
                          child: Text(statusText,
                              style: body(12, bold: true, color: statusColor), overflow: TextOverflow.ellipsis, textAlign: TextAlign.end),
                        ),
                      ),
                  ],
                ),
                const SizedBox(height: 2),
                Text(
                  sentence.isEmpty ? '…' : sentence,
                  style: body(13, color: c.mist300),
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class _Blink extends StatefulWidget {
  const _Blink({required this.active, required this.child});

  final bool active;
  final Widget child;

  @override
  State<_Blink> createState() => _BlinkState();
}

class _BlinkState extends State<_Blink> with SingleTickerProviderStateMixin {
  late final AnimationController _c = AnimationController(vsync: this, duration: const Duration(milliseconds: 700));

  @override
  void initState() {
    super.initState();
    if (widget.active) _c.repeat(reverse: true);
  }

  @override
  void didUpdateWidget(covariant _Blink old) {
    super.didUpdateWidget(old);
    if (widget.active && !_c.isAnimating) _c.repeat(reverse: true);
    if (!widget.active && _c.isAnimating) _c.stop();
  }

  @override
  void dispose() {
    _c.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => widget.active
      ? FadeTransition(opacity: Tween(begin: 0.35, end: 1.0).animate(_c), child: widget.child)
      : widget.child;
}

/// 3-2-1-GO давхарга
class CountdownOverlay extends StatelessWidget {
  const CountdownOverlay({super.key, required this.label});

  final String? label;

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    final l = label;
    return IgnorePointer(
      child: AnimatedOpacity(
        duration: const Duration(milliseconds: 200),
        opacity: l == null ? 0 : 1,
        child: Container(
          color: c.ink900.withValues(alpha: 0.72),
          alignment: Alignment.center,
          child: AnimatedSwitcher(
            duration: const Duration(milliseconds: 260),
            transitionBuilder: (child, a) => ScaleTransition(
              scale: Tween(begin: 1.8, end: 1.0).animate(CurvedAnimation(parent: a, curve: Curves.easeOutBack)),
              child: FadeTransition(opacity: a, child: child),
            ),
            child: Text(
              l ?? '',
              key: ValueKey(l),
              style: display(l == 'GO!' ? 84 : 110, color: l == 'GO!' ? c.success : c.mist50),
            ),
          ),
        ),
      ),
    );
  }
}

// ───────────────────────── Үр дүн ─────────────────────────

class TugResultView extends StatelessWidget {
  const TugResultView({
    super.key,
    required this.won,
    required this.draw,
    required this.myTeam,
    required this.reasonText,
    required this.score,
    required this.myCorrect,
    required this.myWrong,
    required this.oppName,
    required this.oppCorrect,
    this.notes = const [],
    required this.actions,
    this.leaderboardKey = 0,
  });

  final bool won;
  final bool draw;
  final Team myTeam;
  final String reasonText;
  final int score, myCorrect, myWrong;
  final String oppName;
  final int oppCorrect;
  final List<Widget> notes;
  final List<Widget> actions;
  final int leaderboardKey;

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    final tone = won ? c.success : (draw ? c.modifier : c.danger);
    return ListView(
      padding: const EdgeInsets.fromLTRB(22, 18, 22, 24),
      children: [
        _ResultStage(won: won, draw: draw, myTeam: myTeam),
        const SizedBox(height: 14),
        PopIn(
          delay: const Duration(milliseconds: 150),
          child: Text(
            won ? 'ТА ХОЖЛОО!' : (draw ? 'ТЭНЦЭЭ' : 'ХОЖИГДЛОО'),
            textAlign: TextAlign.center,
            style: display(32, color: tone).copyWith(letterSpacing: 1.5),
          ),
        ),
        const SizedBox(height: 6),
        Text(reasonText, textAlign: TextAlign.center, style: body(15, color: c.mist300)),
        const SizedBox(height: 20),
        Row(
          children: [
            Expanded(child: ResultStat(label: 'Оноо', value: '$score', color: c.modifier)),
            const SizedBox(width: 10),
            Expanded(child: ResultStat(label: 'Таны зөв', value: '$myCorrect', color: c.success)),
          ],
        ),
        const SizedBox(height: 10),
        Row(
          children: [
            Expanded(child: ResultStat(label: 'Таны буруу', value: '$myWrong', color: c.danger)),
            const SizedBox(width: 10),
            Expanded(child: ResultStat(label: oppName, value: '$oppCorrect', color: c.mist300)),
          ],
        ),
        if (notes.isNotEmpty) ...[const SizedBox(height: 14), ...notes],
        const SizedBox(height: 22),
        ...actions,
        const SizedBox(height: 18),
        TugLeaderboard(refreshKey: leaderboardKey),
      ],
    );
  }
}

/// Үр дүнгийн тайз: тэнгэр/талбай дээр миний баг (хожсон бол баярлаж, хожигдсон бол гунигтай) ба өрсөлдөгч.
class _ResultStage extends StatelessWidget {
  const _ResultStage({required this.won, required this.draw, required this.myTeam});

  final bool won;
  final bool draw;
  final Team myTeam;

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    final night = Theme.of(context).brightness == Brightness.dark;
    final mine = draw ? RobotMood.idle : (won ? RobotMood.happy : RobotMood.sad);
    final theirs = draw ? RobotMood.idle : (won ? RobotMood.sad : RobotMood.happy);
    final left = myTeam == Team.red;
    Widget robot(Team t, RobotMood mood, double size, int delay) => PopIn(
          delay: Duration(milliseconds: delay),
          child: mood == RobotMood.happy
              ? Pulse(scale: 1.07, period: const Duration(milliseconds: 380), child: Robot(size: size, body: robotColor(t), mood: mood, facing: t == Team.red ? 1 : -1, antenna: RobotPalette.modifier))
              : Robot(size: size, body: robotColor(t), mood: mood, facing: t == Team.red ? 1 : -1),
        );
    final myGroup = Row(
      mainAxisSize: MainAxisSize.min,
      crossAxisAlignment: CrossAxisAlignment.end,
      children: [
        robot(myTeam, mine, 70, 120),
        robot(myTeam, mine, 96, 0),
        robot(myTeam, mine, 70, 200),
      ],
    );
    final opp = robot(myTeam.other, theirs, 64, 280);
    return Container(
      height: 168,
      decoration: BoxDecoration(borderRadius: BorderRadius.circular(24), border: Border.all(color: c.ink700, width: 2)),
      child: ClipRRect(
        borderRadius: BorderRadius.circular(22),
        child: SceneBackdrop(
          groundFraction: 0.74,
          drift: 10,
          groundColor: night ? const Color(0xFF2F6B3C) : const Color(0xFF6CC15E),
          child: Stack(
            children: [
              if (won)
                Positioned(
                  top: 10,
                  left: 0,
                  right: 0,
                  child: Center(
                    child: PopIn(
                      delay: const Duration(milliseconds: 250),
                      child: Icon(Icons.emoji_events_rounded, size: 34, color: RobotPalette.modifier, shadows: [
                        Shadow(color: Colors.black.withValues(alpha: 0.3), offset: const Offset(0, 2), blurRadius: 4),
                      ]),
                    ),
                  ),
                ),
              Positioned(
                left: 12,
                right: 12,
                bottom: 14,
                child: Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  crossAxisAlignment: CrossAxisAlignment.end,
                  children: left ? [myGroup, opp] : [opp, myGroup],
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class TugNote extends StatelessWidget {
  const TugNote(this.text, {super.key, this.icon, this.color});

  final String text;
  final IconData? icon;
  final Color? color;

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    final tone = color ?? c.mist400;
    return Padding(
      padding: const EdgeInsets.only(bottom: 6),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.center,
        children: [
          if (icon != null) ...[Icon(icon, size: 17, color: tone), const SizedBox(width: 6)],
          Flexible(child: Text(text, textAlign: TextAlign.center, style: body(13.5, bold: true, color: tone))),
        ],
      ),
    );
  }
}

/// "Тоглолтоо орхих уу?" — true бол гарна
Future<bool> confirmLeaveMatch(BuildContext context, {required String message}) async {
  final c = context.colors;
  final leave = await showModalBottomSheet<bool>(
    context: context,
    builder: (ctx) => SafeArea(
      child: Padding(
        padding: const EdgeInsets.fromLTRB(24, 0, 24, 16),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            const Text('🪢', textAlign: TextAlign.center, style: TextStyle(fontSize: 48)),
            const SizedBox(height: 8),
            Text('Тоглолтоо орхих уу?', textAlign: TextAlign.center, style: Theme.of(ctx).textTheme.headlineSmall),
            const SizedBox(height: 6),
            Text(message, textAlign: TextAlign.center, style: body(15, color: c.mist300)),
            const SizedBox(height: 20),
            ChunkyButton(label: 'Үргэлжлүүлэх', onPressed: () => Navigator.pop(ctx, false)),
            const SizedBox(height: 6),
            ChunkyButton(label: 'Гарах', variant: ChunkyVariant.ghost, onPressed: () => Navigator.pop(ctx, true)),
          ],
        ),
      ),
    ),
  );
  return leave == true;
}

void showTugSnack(BuildContext context, String message) {
  final m = ScaffoldMessenger.maybeOf(context);
  m?.hideCurrentSnackBar();
  m?.showSnackBar(SnackBar(content: Text(message)));
}
