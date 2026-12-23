// Зураг таах — жижиг UI хэсгүүд: тоглогчийн chip, урсгал, таах оролт, зурагчийн хэрэгсэл,
// үгийн мөр (тип), самбар дээрх давхарга (үг сонгох / илчлэлт).
import 'package:flutter/services.dart';
import 'package:material_ui/material_ui.dart';

import '../../../core/theme/app_colors.dart';
import '../../../core/theme/app_theme.dart';
import '../../../core/widgets/common.dart';
import '../core/art/art.dart';
import 'draw_guess_art.dart';
import 'draw_guess_models.dart';
import 'draw_strokes.dart';

/// Тоглогчийн өнгө — өрөөнд орсон дараалал (вэб: PLAYER_COLORS)
Color playerColor(AppColors c, int index) =>
    [c.brand, c.verb, c.success, c.modifier, c.danger, c.warning, c.subject, c.mist400][index % 8];

class ConnPill extends StatelessWidget {
  const ConnPill({super.key, required this.conn});

  final ConnState conn;

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    return switch (conn) {
      ConnState.online => Pill(label: 'Холбогдсон', icon: Icons.wifi_rounded, color: c.success),
      ConnState.connecting => Pill(label: 'Холбогдож байна…', icon: Icons.wifi_rounded, color: c.modifier),
      ConnState.offline => Pill(label: 'Холболтгүй', icon: Icons.wifi_off_rounded, color: c.danger),
    };
  }
}

/// Тоглолтын үеийн оноо — хэвтээ туузан жагсаалт, тоглогч бүр жижиг робот.
/// Оноо нэмэгдэхэд chip дээрээс "+N" хөвж гарна.
class ScoreStrip extends StatefulWidget {
  const ScoreStrip({super.key, required this.room, required this.userId});

  final RoomState room;
  final String userId;

  @override
  State<ScoreStrip> createState() => _ScoreStripState();
}

class _ScoreStripState extends State<ScoreStrip> {
  final Map<String, int> _scores = {};

  /// userId → (давтагдахгүй түлхүүр, "+N")
  final Map<String, (int, String)> _floats = {};
  int _seq = 0;

  @override
  void initState() {
    super.initState();
    for (final p in widget.room.players) {
      _scores[p.userId] = p.score;
    }
  }

  @override
  void didUpdateWidget(ScoreStrip old) {
    super.didUpdateWidget(old);
    for (final p in widget.room.players) {
      final before = _scores[p.userId];
      if (before != null && p.score > before) {
        final key = ++_seq;
        _floats[p.userId] = (key, '+${p.score - before}');
        Future<void>.delayed(const Duration(milliseconds: 1100), () {
          if (mounted && _floats[p.userId]?.$1 == key) setState(() => _floats.remove(p.userId));
        });
      }
      _scores[p.userId] = p.score;
    }
  }

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    final room = widget.room;
    final reveal = room.status == RoomStatus.reveal;
    return SizedBox(
      height: 56,
      child: ListView.separated(
        scrollDirection: Axis.horizontal,
        padding: const EdgeInsets.fromLTRB(12, 12, 12, 2),
        itemCount: room.players.length,
        separatorBuilder: (_, _) => const SizedBox(width: 8),
        itemBuilder: (context, i) {
          final p = room.players[i];
          final color = playerColor(c, i);
          final mine = p.userId == widget.userId;
          final drawing = p.userId == room.drawerUserId;
          final float = _floats[p.userId];
          final mood = !p.connected
              ? RobotMood.sad
              : p.guessed
                  ? RobotMood.happy
                  : RobotMood.idle;
          final chip = Opacity(
            opacity: p.connected ? 1 : 0.45,
            child: AnimatedContainer(
              duration: const Duration(milliseconds: 250),
              padding: const EdgeInsets.fromLTRB(6, 2, 10, 2),
              decoration: BoxDecoration(
                color: p.guessed ? Color.alphaBlend(c.success.withValues(alpha: 0.14), c.ink800) : c.ink800,
                borderRadius: BorderRadius.circular(14),
                border: Border.all(color: p.guessed ? c.success : (mine ? color : c.ink700), width: 2),
              ),
              child: Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  Stack(
                    clipBehavior: Clip.none,
                    children: [
                      Hop(
                        trigger: p.guessedAt,
                        height: 8,
                        child: MiniRobot(
                          size: 36,
                          color: color,
                          mood: mood,
                          // Зурагч болон таасан хүний робот л хөдөлнө (бусад нь хямд, статик)
                          animate: p.connected && (drawing || p.guessed),
                          antenna: drawing ? RobotPalette.modifier : RobotPalette.success,
                        ),
                      ),
                      if (drawing || p.guessed)
                        Positioned(
                          right: -6,
                          top: 2,
                          child: PopIn(
                            key: ValueKey('${room.turnKey}-${p.userId}-${drawing ? 'd' : 'g'}'),
                            child: Container(
                              width: 16,
                              height: 16,
                              decoration: BoxDecoration(
                                color: drawing ? c.brand : c.success,
                                shape: BoxShape.circle,
                                border: Border.all(color: c.ink800, width: 1.5),
                              ),
                              child: Icon(drawing ? Icons.edit_rounded : Icons.check_rounded, size: 10, color: c.onBrand),
                            ),
                          ),
                        ),
                    ],
                  ),
                  const SizedBox(width: 8),
                  Column(
                    mainAxisAlignment: MainAxisAlignment.center,
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      ConstrainedBox(
                        constraints: const BoxConstraints(maxWidth: 76),
                        child: Text(mine ? 'Та' : p.name,
                            overflow: TextOverflow.ellipsis, style: body(12, bold: true, color: c.mist200, height: 1.1)),
                      ),
                      Row(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          Text('${p.score}', style: display(15, color: c.mist50, height: 1.1)),
                          if (reveal && p.turnPoints > 0) ...[
                            const SizedBox(width: 3),
                            Text('+${p.turnPoints}', style: display(12, color: c.success, height: 1.1)),
                          ],
                        ],
                      ),
                    ],
                  ),
                ],
              ),
            ),
          );
          return Stack(
            clipBehavior: Clip.none,
            alignment: Alignment.center,
            children: [
              chip,
              if (float != null)
                Positioned(
                  top: -4,
                  child: FloatUpText(float.$2, key: ValueKey(float.$1), color: c.success, size: 16, rise: 16),
                ),
            ],
          );
        },
      ),
    );
  }
}

/// Эрэмбэлсэн оноо — дууссан дэлгэц (вэб: Scoreboard)
class FinalScoreboard extends StatelessWidget {
  const FinalScoreboard({super.key, required this.players, required this.userId});

  final List<RoomPlayer> players;
  final String userId;

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    final sorted = [for (var i = 0; i < players.length; i++) (players[i], playerColor(c, i))]
      ..sort((a, b) => b.$1.score != a.$1.score ? b.$1.score - a.$1.score : a.$1.name.compareTo(b.$1.name));
    final rankTone = [c.modifier, c.mist300, c.verb];
    return Column(
      children: [
        for (var i = 0; i < sorted.length; i++)
          PopIn(
            delay: Duration(milliseconds: 250 + i * 90),
            from: 0.7,
            child: Padding(
              padding: const EdgeInsets.only(bottom: 8),
              child: Opacity(
                opacity: sorted[i].$1.connected ? 1 : 0.5,
                child: Container(
                  padding: const EdgeInsets.fromLTRB(12, 4, 12, 4),
                  decoration: BoxDecoration(
                    color: sorted[i].$1.userId == userId ? Color.alphaBlend(c.brand.withValues(alpha: 0.12), c.ink800) : c.ink800,
                    borderRadius: BorderRadius.circular(16),
                    border: Border.all(color: sorted[i].$1.userId == userId ? c.brand : c.ink700, width: 2),
                  ),
                  child: Row(
                    children: [
                      SizedBox(
                        width: 26,
                        child: i < 3
                            ? Icon(Icons.military_tech_rounded, color: rankTone[i], size: 24)
                            : Text('${i + 1}', textAlign: TextAlign.center, style: display(15, color: c.mist500)),
                      ),
                      const SizedBox(width: 8),
                      MiniRobot(
                        size: 42,
                        color: sorted[i].$2,
                        animate: false,
                        mood: i == 0 ? RobotMood.happy : RobotMood.idle,
                      ),
                      const SizedBox(width: 10),
                      Expanded(
                        child: Text(
                          '${sorted[i].$1.name}${sorted[i].$1.userId == userId ? ' (та)' : ''}${sorted[i].$1.connected ? '' : ' · салсан'}',
                          overflow: TextOverflow.ellipsis,
                          style: body(15, bold: true, color: c.mist100),
                        ),
                      ),
                      if (sorted[i].$1.isHost) ...[
                        Icon(Icons.workspace_premium_rounded, size: 16, color: c.modifier),
                        const SizedBox(width: 8),
                      ],
                      Text('${sorted[i].$1.score}', style: display(18, color: c.mist50)),
                    ],
                  ),
                ),
              ),
            ),
          ),
      ],
    );
  }
}

/// Таалтын урсгал — шинэ нь доор (вэб: GuessFeed)
class FeedList extends StatelessWidget {
  const FeedList({super.key, required this.items});

  final List<FeedItem> items;

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    return Container(
      decoration: BoxDecoration(
        color: c.ink800,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: c.ink700, width: 2),
      ),
      clipBehavior: Clip.antiAlias,
      child: items.isEmpty
          ? Center(child: Text('Таасан үгнүүд энд урсана…', style: body(13, color: c.mist500)))
          : ListView.builder(
              reverse: true,
              padding: const EdgeInsets.all(8),
              itemCount: items.length,
              itemBuilder: (context, i) => Padding(
                padding: const EdgeInsets.only(top: 4),
                child: _FeedRow(item: items[items.length - 1 - i]),
              ),
            ),
    );
  }
}

class _FeedRow extends StatelessWidget {
  const _FeedRow({required this.item});

  final FeedItem item;

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    Widget box(Color bg, Widget child, {Color? border}) => Container(
          padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
          decoration: BoxDecoration(
            color: bg,
            borderRadius: BorderRadius.circular(10),
            border: border == null ? null : Border.all(color: border, width: 1.5),
          ),
          child: child,
        );
    switch (item.kind) {
      case FeedKind.system:
        return box(c.ink700.withValues(alpha: 0.6),
            Text(item.text, textAlign: TextAlign.center, style: body(12, color: c.mist400)));
      case FeedKind.close:
        return box(c.modifier.withValues(alpha: 0.12), Text(item.text, style: body(13, bold: true, color: c.modifier)),
            border: c.modifier.withValues(alpha: 0.4));
      case FeedKind.mineCorrect:
        return box(
          c.success.withValues(alpha: 0.15),
          Row(children: [
            Icon(Icons.check_circle_rounded, size: 16, color: c.success),
            const SizedBox(width: 6),
            Expanded(child: Text(item.text, style: body(13, bold: true, color: c.success))),
          ]),
          border: c.success.withValues(alpha: 0.45),
        );
      case FeedKind.correct:
        return box(
          c.success.withValues(alpha: 0.1),
          Row(children: [
            Icon(Icons.check_rounded, size: 16, color: c.success),
            const SizedBox(width: 6),
            Expanded(
              child: Text.rich(
                TextSpan(children: [
                  TextSpan(text: item.name ?? '', style: body(13, bold: true, color: c.success)),
                  TextSpan(text: ' зөв таалаа!', style: body(13, color: c.success)),
                ]),
              ),
            ),
          ]),
        );
      case FeedKind.guess:
        return box(
          item.mine ? c.brand.withValues(alpha: 0.1) : c.ink700.withValues(alpha: 0.45),
          Text.rich(
            TextSpan(children: [
              TextSpan(text: item.name ?? '', style: body(13, bold: true, color: item.mine ? c.brand : c.mist300)),
              TextSpan(text: ': ', style: body(13, color: c.mist500)),
              TextSpan(text: item.text, style: body(13, color: c.mist100)),
            ]),
          ),
        );
    }
  }
}

/// Таах оролт — гарын дээр наалдана
class GuessInput extends StatefulWidget {
  const GuessInput({
    super.key,
    required this.enabled,
    required this.disabledNote,
    required this.urgent,
    required this.guessed,
    required this.onGuess,
  });

  final bool enabled;
  final String disabledNote;
  final bool urgent;
  final bool guessed;
  final Future<void> Function(String text) onGuess;

  @override
  State<GuessInput> createState() => _GuessInputState();
}

class _GuessInputState extends State<GuessInput> {
  final _ctl = TextEditingController();
  final _focus = FocusNode();
  bool _sending = false;

  @override
  void initState() {
    super.initState();
    _ctl.addListener(() => setState(() {}));
  }

  @override
  void didUpdateWidget(GuessInput old) {
    super.didUpdateWidget(old);
    // Зөв таасан / ээлж дууссан — гарыг хаана
    if (old.enabled && !widget.enabled) {
      _focus.unfocus();
      _ctl.clear();
    }
  }

  @override
  void dispose() {
    _ctl.dispose();
    _focus.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    final text = _ctl.text.trim();
    if (text.isEmpty || !widget.enabled || _sending) return;
    setState(() => _sending = true);
    try {
      await widget.onGuess(text);
      _ctl.clear();
    } finally {
      if (mounted) {
        setState(() => _sending = false);
        if (widget.enabled) _focus.requestFocus();
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    final accent = widget.guessed ? c.success : (widget.urgent ? c.danger : c.brand);
    final canSend = widget.enabled && !_sending && _ctl.text.trim().isNotEmpty;
    final border = OutlineInputBorder(
      borderRadius: BorderRadius.circular(16),
      borderSide: BorderSide(color: widget.enabled ? (widget.urgent ? c.danger : c.ink600) : c.ink700, width: 2),
    );
    return Row(
      children: [
        Expanded(
          child: TextField(
            controller: _ctl,
            focusNode: _focus,
            enabled: widget.enabled,
            autocorrect: false,
            enableSuggestions: false,
            textCapitalization: TextCapitalization.none,
            keyboardType: TextInputType.visiblePassword,
            textInputAction: TextInputAction.send,
            inputFormatters: [LengthLimitingTextInputFormatter(maxGuessLen)],
            onSubmitted: (_) => _submit(),
            style: display(18, weight: FontWeight.w700, color: c.mist50),
            decoration: InputDecoration(
              isDense: true,
              filled: true,
              fillColor: c.ink800,
              hintText: widget.enabled ? 'Англи үгээ бич…' : widget.disabledNote,
              hintStyle: body(15, color: widget.guessed ? c.success : c.mist500),
              prefixIcon: widget.guessed ? Icon(Icons.check_circle_rounded, color: c.success) : null,
              contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 14),
              border: border,
              enabledBorder: border,
              disabledBorder: border.copyWith(borderSide: BorderSide(color: widget.guessed ? c.success : c.ink700, width: 2)),
              focusedBorder: border.copyWith(borderSide: BorderSide(color: accent, width: 2.5)),
            ),
          ),
        ),
        const SizedBox(width: 8),
        Semantics(
          button: true,
          label: 'Таах',
          child: GestureDetector(
            onTap: canSend ? _submit : null,
            child: AnimatedContainer(
              duration: const Duration(milliseconds: 150),
              width: 52,
              height: 52,
              decoration: BoxDecoration(
                color: canSend ? c.brand : c.ink700,
                borderRadius: BorderRadius.circular(16),
                boxShadow: canSend ? [BoxShadow(color: c.brandShade, offset: const Offset(0, 4))] : const [],
              ),
              child: _sending
                  ? Padding(
                      padding: const EdgeInsets.all(15),
                      child: CircularProgressIndicator(strokeWidth: 2.5, color: c.onBrand),
                    )
                  : Icon(Icons.send_rounded, color: canSend ? c.onBrand : c.mist500),
            ),
          ),
        ),
      ],
    );
  }
}

/// Зурагчийн хэрэгсэл: 20 өнгө, үзэг/баллуур/будах, зузаан, буцаах/цэвэрлэх
class DrawToolbar extends StatelessWidget {
  const DrawToolbar({
    super.key,
    required this.tool,
    required this.color,
    required this.size,
    required this.onTool,
    required this.onColor,
    required this.onSize,
    required this.onUndo,
    required this.onClear,
  });

  final DrawTool tool;
  final String color;
  final int size;
  final ValueChanged<DrawTool> onTool;
  final ValueChanged<String> onColor;
  final ValueChanged<int> onSize;
  final VoidCallback onUndo;
  final VoidCallback onClear;

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    Widget swatch(String hex) {
      final selected = hex == color && tool != DrawTool.eraser;
      return Expanded(
        child: Semantics(
          button: true,
          selected: selected,
          label: 'Өнгө $hex',
          child: GestureDetector(
            onTap: () {
              HapticFeedback.selectionClick();
              onColor(hex);
            },
            child: AnimatedContainer(
              duration: const Duration(milliseconds: 120),
              height: 26,
              margin: EdgeInsets.all(selected ? 0 : 2),
              decoration: BoxDecoration(
                color: Color(hexToArgb(hex)),
                borderRadius: BorderRadius.circular(8),
                border: Border.all(color: selected ? c.brand : c.ink600, width: selected ? 3 : 1.5),
              ),
            ),
          ),
        ),
      );
    }

    final brushColor = tool == DrawTool.eraser ? const Color(0xFFFFFFFF) : Color(hexToArgb(color));
    return Container(
      padding: const EdgeInsets.all(8),
      decoration: BoxDecoration(
        color: c.ink800,
        borderRadius: BorderRadius.circular(18),
        border: Border.all(color: c.ink700, width: 2),
      ),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          Row(children: [for (final p in palette.take(10)) swatch(p)]),
          const SizedBox(height: 4),
          Row(children: [for (final p in palette.skip(10)) swatch(p)]),
          const SizedBox(height: 8),
          Row(
            children: [
              _ToolGroup(children: [
                _ToolButton(icon: Icons.brush_rounded, label: 'Үзэг', active: tool == DrawTool.pen, onTap: () => onTool(DrawTool.pen)),
                _ToolButton(
                    icon: Icons.cleaning_services_rounded,
                    label: 'Баллуур',
                    active: tool == DrawTool.eraser,
                    onTap: () => onTool(DrawTool.eraser)),
                _ToolButton(
                    icon: Icons.format_color_fill_rounded,
                    label: 'Будах',
                    active: tool == DrawTool.fill,
                    onTap: () => onTool(DrawTool.fill)),
              ]),
              const SizedBox(width: 6),
              Expanded(
                child: Opacity(
                  opacity: tool == DrawTool.fill ? 0.4 : 1,
                  child: _ToolGroup(children: [
                    for (final s in brushSizes)
                      _ToolButton(
                        label: 'Зузаан $s',
                        active: size == s,
                        onTap: () => onSize(s),
                        child: Container(
                          width: (s + 4).clamp(6, 20).toDouble(),
                          height: (s + 4).clamp(6, 20).toDouble(),
                          decoration: BoxDecoration(
                            color: brushColor,
                            shape: BoxShape.circle,
                            border: Border.all(color: c.ink500, width: 1),
                          ),
                        ),
                      ),
                  ]),
                ),
              ),
              const SizedBox(width: 6),
              _ToolGroup(children: [
                _ToolButton(icon: Icons.undo_rounded, label: 'Буцаах', onTap: onUndo),
                _ToolButton(icon: Icons.delete_outline_rounded, label: 'Цэвэрлэх', danger: true, onTap: onClear),
              ]),
            ],
          ),
        ],
      ),
    );
  }
}

class _ToolGroup extends StatelessWidget {
  const _ToolGroup({required this.children});

  final List<Widget> children;

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    return Container(
      padding: const EdgeInsets.all(2),
      decoration: BoxDecoration(color: c.ink900, borderRadius: BorderRadius.circular(12)),
      child: Row(mainAxisSize: MainAxisSize.min, children: children),
    );
  }
}

class _ToolButton extends StatelessWidget {
  const _ToolButton({required this.label, required this.onTap, this.icon, this.child, this.active = false, this.danger = false});

  final String label;
  final VoidCallback onTap;
  final IconData? icon;
  final Widget? child;
  final bool active;
  final bool danger;

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    final fg = active ? c.onBrand : (danger ? c.danger : c.mist300);
    return Tooltip(
      message: label,
      child: Semantics(
        button: true,
        selected: active,
        label: label,
        child: GestureDetector(
          behavior: HitTestBehavior.opaque,
          onTap: () {
            HapticFeedback.selectionClick();
            onTap();
          },
          child: AnimatedContainer(
            duration: const Duration(milliseconds: 120),
            width: 38,
            height: 36,
            alignment: Alignment.center,
            decoration: BoxDecoration(
              color: active ? c.brand : Colors.transparent,
              borderRadius: BorderRadius.circular(10),
            ),
            child: child ?? Icon(icon, size: 20, color: fg),
          ),
        ),
      ),
    );
  }
}

/// Таагчдад — нууц үгийн үсгийн хайрцагнууд (нээгдсэн үсэг тод)
class MaskedWord extends StatelessWidget {
  const MaskedWord({super.key, required this.masked, required this.turnKey});

  final String masked;

  /// Шинэ ээлж бүрт хайрцагнууд дараалан "пүмп" хийж гарна
  final int turnKey;

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    final chars = masked.characters.toList();
    return FittedBox(
      fit: BoxFit.scaleDown,
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          for (var i = 0; i < chars.length; i++)
            if (chars[i] == ' ')
              const SizedBox(width: 12)
            else
              // Түлхүүрт үсэг орсон тул тип нээгдэхэд тэр хайрцаг л дахин "пүмп" хийнэ
              PopIn(
                key: ValueKey('$turnKey-$i-${chars[i]}'),
                delay: Duration(milliseconds: chars[i] == '_' ? i * 35 : 0),
                from: chars[i] == '_' ? 0.4 : 0.1,
                child: Container(
                  width: 24,
                  height: 32,
                  margin: const EdgeInsets.symmetric(horizontal: 1.5),
                  alignment: Alignment.center,
                  decoration: BoxDecoration(
                    color: chars[i] == '_' ? c.ink800 : Color.alphaBlend(c.modifier.withValues(alpha: 0.25), c.ink800),
                    borderRadius: BorderRadius.circular(7),
                    border: Border(bottom: BorderSide(color: chars[i] == '_' ? c.ink500 : c.modifier, width: 3)),
                    boxShadow: chars[i] == '_' ? null : [BoxShadow(color: c.modifier.withValues(alpha: 0.35), blurRadius: 8)],
                  ),
                  child: Text(chars[i] == '_' ? '' : chars[i], style: display(18, color: c.mist50)),
                ),
              ),
        ],
      ),
    );
  }
}

/// Самбар дээрх бүдэг давхарга
class BoardScrim extends StatelessWidget {
  const BoardScrim({super.key, required this.child});

  final Widget child;

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    return Positioned.fill(
      child: ColoredBox(
        color: c.ink950.withValues(alpha: 0.72),
        child: Center(
          child: SingleChildScrollView(
            padding: const EdgeInsets.all(10),
            child: PopIn(from: 0.6, child: child),
          ),
        ),
      ),
    );
  }
}

/// Зурагч — 3 үгнээс сонгох
class ChoosePanel extends StatelessWidget {
  const ChoosePanel({super.key, required this.options, required this.tick, required this.remaining, required this.busy, required this.onChoose});

  final List<WordEntry>? options;
  /// 250мс tick + үлдсэн секунд
  final Listenable tick;
  final int Function() remaining;
  final bool busy;
  final ValueChanged<int> onChoose;

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    return Container(
      constraints: const BoxConstraints(maxWidth: 420),
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: c.ink900,
        borderRadius: BorderRadius.circular(20),
        border: Border.all(color: c.brand, width: 2),
      ),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Text('ТАНЫ ЭЭЛЖ — ЗУРАХ ҮГЭЭ СОНГО', textAlign: TextAlign.center, style: display(12, color: c.brand).copyWith(letterSpacing: 0.8)),
          ListenableBuilder(
            listenable: tick,
            builder: (context, _) => Text(
              '${remaining()} секундийн дараа эхнийх нь автоматаар сонгогдоно.',
              textAlign: TextAlign.center,
              style: body(12, color: c.mist400),
            ),
          ),
          const SizedBox(height: 8),
          if (options == null)
            Text('Үгнүүдийг ачаалж байна…', textAlign: TextAlign.center, style: body(13, color: c.mist400))
          else
            for (var i = 0; i < options!.length; i++)
              PopIn(
                delay: Duration(milliseconds: 120 + i * 90),
                from: 0.6,
                child: Padding(
                  padding: const EdgeInsets.only(top: 6),
                  child: _WordOption(word: options![i], color: [c.subject, c.verb, c.object][i % 3], onTap: busy ? null : () => onChoose(i)),
                ),
              ),
        ],
      ),
    );
  }
}

class _WordOption extends StatefulWidget {
  const _WordOption({required this.word, required this.color, required this.onTap});

  final WordEntry word;
  final Color color;
  final VoidCallback? onTap;

  @override
  State<_WordOption> createState() => _WordOptionState();
}

class _WordOptionState extends State<_WordOption> {
  bool _down = false;

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    return GestureDetector(
      onTapDown: (_) => setState(() => _down = true),
      onTapCancel: () => setState(() => _down = false),
      onTapUp: (_) => setState(() => _down = false),
      onTap: widget.onTap,
      child: AnimatedContainer(
        duration: const Duration(milliseconds: 90),
        margin: EdgeInsets.only(top: _down ? 3 : 0, bottom: _down ? 0 : 3),
        padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
        decoration: BoxDecoration(
          color: Color.alphaBlend(widget.color.withValues(alpha: 0.12), c.ink800),
          borderRadius: BorderRadius.circular(14),
          border: Border.all(color: widget.color, width: 2),
          boxShadow: _down ? const [] : [BoxShadow(color: widget.color.withValues(alpha: 0.6), offset: const Offset(0, 3))],
        ),
        child: Row(
          children: [
            Text(widget.word.word, style: display(18, color: c.mist50)),
            const SizedBox(width: 10),
            Expanded(
              child: Text(widget.word.meaning,
                  textAlign: TextAlign.end, overflow: TextOverflow.ellipsis, style: body(13, color: c.mist400)),
            ),
          ],
        ),
      ),
    );
  }
}

/// Ээлж дууссаны дараа — үг, таасан хүмүүс, зурагчийн оноо
class RevealPanel extends StatelessWidget {
  const RevealPanel({super.key, required this.room, required this.userId});

  final RoomState room;
  final String userId;

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    final guessed = room.players.where((p) => p.guessed).toList()..sort((a, b) => a.guessedAt!.compareTo(b.guessedAt!));
    final drawer = room.drawer;
    Widget row(IconData icon, String label, int pts, Color color) => Container(
          margin: const EdgeInsets.only(top: 4),
          padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
          decoration: BoxDecoration(color: color.withValues(alpha: 0.12), borderRadius: BorderRadius.circular(10)),
          child: Row(children: [
            Icon(icon, size: 15, color: color),
            const SizedBox(width: 6),
            Expanded(child: Text(label, overflow: TextOverflow.ellipsis, style: body(13, bold: true, color: color))),
            Text('+$pts', style: display(13, color: color)),
          ]),
        );
    return Container(
      constraints: const BoxConstraints(maxWidth: 360),
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: c.ink900,
        borderRadius: BorderRadius.circular(20),
        border: Border.all(color: c.modifier, width: 2),
      ),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          Text('ҮГ НЬ', style: display(11, color: c.modifier).copyWith(letterSpacing: 1.6)),
          FittedBox(fit: BoxFit.scaleDown, child: Text(room.revealedWord?.word ?? '—', style: display(28, color: c.mist50))),
          if ((room.revealedWord?.meaning ?? '').isNotEmpty)
            Text(room.revealedWord!.meaning, textAlign: TextAlign.center, style: body(13, color: c.mist400)),
          const SizedBox(height: 6),
          if (guessed.isEmpty)
            Text('Хэн ч таасангүй', style: body(13, color: c.mist500))
          else
            for (var i = 0; i < guessed.length; i++)
              row(Icons.check_rounded, '${i + 1}. ${guessed[i].userId == userId ? 'Та' : guessed[i].name}', guessed[i].turnPoints,
                  c.success),
          if (drawer != null && drawer.turnPoints > 0)
            row(Icons.brush_rounded, '${drawer.userId == userId ? 'Та' : drawer.name} (зурсан)', drawer.turnPoints, c.brand),
          const SizedBox(height: 6),
          Text('Дараагийн ээлж удахгүй…', style: body(11, color: c.mist500)),
        ],
      ),
    );
  }
}

/// Дүрэм (вэб: StartRules)
class RulesCard extends StatelessWidget {
  const RulesCard({super.key});

  static const rules = [
    '2–8 хүн. Өрөө үүсгээд кодоо найзууддаа илгээ.',
    'Нэг нь $turnSeconds сек зурна, бусад нь англиар таана.',
    '$hintEverySeconds сек тутамд нэг үсэг нээгдэнэ.',
    'Түрүүлж таасан нь их оноо, зурагч +10.',
    'Хүн бүр 3 удаа зурна — хамгийн их оноотой нь ялна.',
  ];

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    final tones = [c.subject, c.verb, c.object, c.modifier, c.brand];
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        for (var i = 0; i < rules.length; i++)
          Padding(
            padding: const EdgeInsets.only(bottom: 8),
            child: Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Container(
                  width: 22,
                  height: 22,
                  alignment: Alignment.center,
                  decoration: BoxDecoration(color: tones[i].withValues(alpha: 0.18), shape: BoxShape.circle),
                  child: Text('${i + 1}', style: display(12, color: tones[i])),
                ),
                const SizedBox(width: 10),
                Expanded(child: Text(rules[i], style: body(14, color: c.mist300))),
              ],
            ),
          ),
      ],
    );
  }
}
