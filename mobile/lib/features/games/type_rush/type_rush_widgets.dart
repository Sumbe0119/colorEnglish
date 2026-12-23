import 'dart:math';

import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:material_ui/material_ui.dart';

import '../../../core/theme/app_colors.dart';
import '../../../core/theme/app_theme.dart';
import '../../../core/widgets/chunky_button.dart';
import '../../auth/auth_controller.dart';
import '../core/art/art.dart';
import '../core/game_widgets.dart';
import 'race_scene.dart';
import 'type_rush_data.dart';
import 'type_rush_logic.dart';

/// "Бичих уралдаан"-ы нийтлэг UI: замын дүрслэл, HUD, бичих самбар, үр дүн, сонголтын хавтан.
/// Уралдааны зурагт үзэгдэл, машин, тавцан нь race_scene.dart-д.

enum RaceMode { solo, online }

// ---------- HUD ----------

/// Уралдааны дээд мөр: хаах · цаг · WPM · нарийвчлал · [trailing]
class RaceHudBar extends StatelessWidget {
  const RaceHudBar({super.key, required this.hud, required this.onClose, this.countsDown = false, this.trailing, this.closeIcon});

  final RaceHud hud;
  final VoidCallback onClose;
  final bool countsDown;
  final Widget? trailing;
  final IconData? closeIcon;

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    return Padding(
      padding: const EdgeInsets.fromLTRB(4, 6, 12, 4),
      child: ListenableBuilder(
        listenable: hud,
        builder: (context, _) {
          final timeColor = hud.urgent ? c.danger : c.mist50;
          return Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              Row(
                children: [
                  IconButton(
                    tooltip: 'Болих',
                    onPressed: onClose,
                    icon: Icon(closeIcon ?? Icons.close_rounded, color: c.mist400, size: 26),
                  ),
                  // Нарийн дэлгэцэнд багтахгүй бол жижгэрнэ (overflow-гүй)
                  Expanded(
                    child: FittedBox(
                      fit: BoxFit.scaleDown,
                      alignment: Alignment.centerLeft,
                      child: Row(
                        children: [
                          _HudStat(
                            icon: countsDown ? Icons.hourglass_bottom_rounded : Icons.timer_rounded,
                            value: formatSeconds(hud.timerMs),
                            unit: 'сек',
                            color: timeColor,
                            iconColor: hud.urgent ? c.danger : c.mist400,
                          ),
                          const SizedBox(width: 12),
                          _HudStat(icon: Icons.speed_rounded, value: '${hud.wpm}', unit: 'WPM', color: c.brand, iconColor: c.brand),
                          const SizedBox(width: 12),
                          _HudStat(
                            icon: Icons.gps_fixed_rounded,
                            value: '${hud.accuracy}%',
                            color: hud.accuracy >= 95 ? c.success : (hud.accuracy >= 85 ? c.modifier : c.danger),
                            iconColor: c.mist400,
                          ),
                        ],
                      ),
                    ),
                  ),
                  if (trailing != null) ...[const SizedBox(width: 8), trailing!],
                ],
              ),
              if (hud.fraction != null)
                Padding(
                  padding: const EdgeInsets.fromLTRB(12, 2, 0, 0),
                  child: ClipRRect(
                    borderRadius: BorderRadius.circular(4),
                    child: LinearProgressIndicator(
                      value: hud.fraction!.clamp(0.0, 1.0),
                      minHeight: 5,
                      backgroundColor: c.ink700,
                      color: hud.urgent ? c.danger : c.modifier,
                    ),
                  ),
                ),
            ],
          );
        },
      ),
    );
  }
}

class _HudStat extends StatelessWidget {
  const _HudStat({required this.icon, required this.value, required this.color, required this.iconColor, this.unit});

  final IconData icon;
  final String value;
  final String? unit;
  final Color color;
  final Color iconColor;

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    return Row(
      mainAxisSize: MainAxisSize.min,
      crossAxisAlignment: CrossAxisAlignment.center,
      children: [
        Icon(icon, size: 17, color: iconColor),
        const SizedBox(width: 4),
        Text(value, style: display(17, color: color).copyWith(fontFeatures: const [FontFeature.tabularFigures()])),
        if (unit != null) ...[
          const SizedBox(width: 3),
          Text(unit!, style: body(11, bold: true, color: c.mist500)),
        ],
      ],
    );
  }
}

// ---------- Бичих самбар ----------

enum _Run { done, wrong, caret, word, pending }

/// Өгүүлбэр (тэмдэгт бүрээр өнгөлсөн: зөв · алдаа · курсор · одоогийн үг) + бичих талбар.
/// Эцэг нь өндрийг хязгаарласан (Expanded) байх ёстой — гар нээгдэхэд текст гүйлгэгдэнэ.
class TypingPanel extends StatefulWidget {
  const TypingPanel({
    super.key,
    required this.text,
    required this.typed,
    required this.active,
    required this.controller,
    required this.focusNode,
    required this.onChanged,
    this.urgent = false,
    this.autofocus = true,
    this.errorTick = 0,
    this.wordTick = 0,
    this.burst,
  });

  final String text;
  final String typed;
  final bool autofocus;

  /// Өөрчлөгдөх бүрт самбар чичирнэ (алдаа)
  final int errorTick;

  /// Өөрчлөгдөх бүрт самбар ногооноор "цохилно" (үг дууслаа)
  final int wordTick;

  /// Хурдан үгэнд дээшээ хөвөх текст ("48 WPM")
  final String? burst;

  /// GO болсон (бичиж болно)
  final bool active;
  final TextEditingController controller;
  final FocusNode focusNode;
  final ValueChanged<String> onChanged;
  final bool urgent;

  @override
  State<TypingPanel> createState() => _TypingPanelState();
}

class _TypingPanelState extends State<TypingPanel> with SingleTickerProviderStateMixin {
  final _scroll = ScrollController();
  late final AnimationController _pulse = AnimationController(vsync: this, duration: const Duration(milliseconds: 380), value: 1);
  double _width = 0;
  TextSpan? _span;

  static const _pad = EdgeInsets.symmetric(horizontal: 16, vertical: 12);

  @override
  void dispose() {
    _scroll.dispose();
    _pulse.dispose();
    super.dispose();
  }

  TextStyle get _base => body(21, color: context.colors.mist400, height: 1.65).copyWith(letterSpacing: 0.4);

  TextSpan _buildSpan(AppColors c) {
    final text = widget.text;
    final typed = widget.typed;
    final correct = commonPrefixLength(typed, text);
    final caret = typed.length;
    // Одоогийн үг — зөв бичсэн хэсгийн төгсгөл байрлах үг
    final pos = min(correct, text.length);
    final ws = pos == 0 ? 0 : text.lastIndexOf(' ', pos - 1) + 1;
    final weRaw = text.indexOf(' ', pos);
    final we = weRaw < 0 ? text.length : weRaw;

    _Run kind(int i) {
      if (i < correct) return _Run.done;
      if (i < caret) return _Run.wrong;
      if (i == caret && widget.active) return _Run.caret;
      if (i >= ws && i < we) return _Run.word;
      return _Run.pending;
    }

    TextStyle style(_Run k) => switch (k) {
          _Run.done => TextStyle(color: c.success),
          _Run.wrong => TextStyle(color: c.danger, backgroundColor: c.danger.withValues(alpha: 0.22)),
          _Run.caret => TextStyle(
              color: c.mist50,
              backgroundColor: c.brand.withValues(alpha: 0.28),
              decoration: TextDecoration.underline,
              decorationColor: c.brand,
              decorationThickness: 3,
            ),
          _Run.word => TextStyle(color: c.mist50, backgroundColor: c.brand.withValues(alpha: 0.10)),
          _Run.pending => TextStyle(color: c.mist400),
        };

    final spans = <TextSpan>[];
    var i = 0;
    while (i < text.length) {
      final k = kind(i);
      var j = i + 1;
      while (j < text.length && kind(j) == k) {
        j++;
      }
      spans.add(TextSpan(text: text.substring(i, j), style: style(k)));
      i = j;
    }
    if (widget.active && caret >= text.length) {
      spans.add(TextSpan(text: ' ', style: style(_Run.caret)));
    }
    return TextSpan(style: _base, children: spans);
  }

  /// Курсор харагдах хүрээнээс гарвал тийш гүйлгэнэ
  void _ensureCaretVisible() {
    final span = _span;
    if (!mounted || span == null || _width <= 0 || !_scroll.hasClients) return;
    final tp = TextPainter(text: span, textDirection: TextDirection.ltr, textScaler: MediaQuery.textScalerOf(context))
      ..layout(maxWidth: _width);
    final offset = min(widget.typed.length, widget.text.length);
    final caret = tp.getOffsetForCaret(TextPosition(offset: offset), Rect.zero);
    final line = tp.preferredLineHeight;
    tp.dispose();
    final view = _scroll.position.viewportDimension - _pad.vertical;
    final top = _scroll.offset;
    double? target;
    if (caret.dy < top) {
      target = caret.dy;
    } else if (caret.dy + line > top + view) {
      target = caret.dy + line - view + line * 0.5;
    }
    if (target != null) {
      _scroll.animateTo(
        target.clamp(0.0, _scroll.position.maxScrollExtent),
        duration: const Duration(milliseconds: 160),
        curve: Curves.easeOut,
      );
    }
  }

  @override
  void didUpdateWidget(TypingPanel old) {
    super.didUpdateWidget(old);
    if (old.typed.length != widget.typed.length || old.text != widget.text) {
      WidgetsBinding.instance.addPostFrameCallback((_) => _ensureCaretVisible());
    }
    if (old.text != widget.text && _scroll.hasClients) _scroll.jumpTo(0);
    if (old.wordTick != widget.wordTick && widget.wordTick > 0) _pulse.forward(from: 0);
  }

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    final correct = commonPrefixLength(widget.typed, widget.text);
    final hasError = widget.typed.length > correct;
    _span = _buildSpan(c);
    final borderColor = hasError
        ? c.danger
        : widget.urgent
            ? c.danger.withValues(alpha: 0.7)
            : (widget.active ? c.brand : c.ink600);

    OutlineInputBorder border(Color col) =>
        OutlineInputBorder(borderRadius: BorderRadius.circular(16), borderSide: BorderSide(color: col, width: 2.5));

    final textBox = LayoutBuilder(
      builder: (context, cons) {
        _width = cons.maxWidth - _pad.horizontal;
        return SingleChildScrollView(
          controller: _scroll,
          padding: _pad,
          child: Semantics(label: widget.text, child: Text.rich(_span!)),
        );
      },
    );

    return Shake(
      trigger: widget.errorTick,
      distance: 7,
      child: Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Expanded(
          child: GestureDetector(
            behavior: HitTestBehavior.opaque,
            onTap: () => widget.focusNode.requestFocus(),
            child: Stack(
              clipBehavior: Clip.none,
              children: [
                Positioned.fill(
                  // Үг дуусахад хүрээ ногооноор гэрэлтэж, бага зэрэг томорно
                  child: AnimatedBuilder(
                    animation: _pulse,
                    builder: (context, child) {
                      final v = 1 - Curves.easeOut.transform(_pulse.value);
                      return Transform.scale(
                        scale: 1 + 0.012 * v,
                        child: Container(
                          decoration: BoxDecoration(
                            color: c.ink800,
                            borderRadius: BorderRadius.circular(18),
                            border: Border.all(
                              color: hasError ? c.danger.withValues(alpha: 0.6) : Color.lerp(c.ink700, c.success, v)!,
                              width: 2,
                            ),
                            boxShadow: v > 0.01 ? [BoxShadow(color: c.success.withValues(alpha: 0.35 * v), blurRadius: 14)] : null,
                          ),
                          child: child,
                        ),
                      );
                    },
                    child: textBox,
                  ),
                ),
                if (widget.burst != null)
                  Positioned(
                    right: 12,
                    top: 4,
                    child: FloatUpText(widget.burst!, key: ValueKey(widget.wordTick), color: c.modifier, size: 20, rise: 34),
                  ),
              ],
            ),
          ),
        ),
        const SizedBox(height: 8),
        TextField(
          controller: widget.controller,
          focusNode: widget.focusNode,
          autofocus: widget.autofocus,
          onChanged: widget.onChanged,
          // Enter дарахад фокус алдахгүй (гар хаагдахгүй)
          onEditingComplete: () {},
          autocorrect: false,
          enableSuggestions: false,
          enableIMEPersonalizedLearning: false,
          textCapitalization: TextCapitalization.sentences,
          smartDashesType: SmartDashesType.disabled,
          smartQuotesType: SmartQuotesType.disabled,
          keyboardType: TextInputType.text,
          textInputAction: TextInputAction.go,
          // Хуулж буулгахгүй
          enableInteractiveSelection: false,
          contextMenuBuilder: null,
          maxLines: 1,
          style: body(19, color: c.mist50, height: 1.2),
          cursorColor: c.brand,
          decoration: InputDecoration(
            hintText: widget.active ? 'Энд бич…' : 'Бэлэн үү… GO гэмэгц бич',
            isDense: true,
            contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 14),
            fillColor: hasError ? Color.alphaBlend(c.danger.withValues(alpha: 0.08), c.ink800) : c.ink800,
            enabledBorder: border(hasError ? c.danger : c.ink600),
            focusedBorder: border(borderColor),
            prefixIcon: Icon(Icons.keyboard_rounded, color: hasError ? c.danger : c.mist500, size: 22),
          ),
        ),
        SizedBox(
          height: 22,
          child: Padding(
            padding: const EdgeInsets.only(top: 4, left: 4),
            child: Text(
              hasError
                  ? 'Алдаа — Backspace дараад засаарай. Машин зөв бичтэл хөдлөхгүй.'
                  : widget.active
                      ? 'Хуулж буулгах боломжгүй. Алдаагүй, хурдан бич!'
                      : 'GO гэмэгц бичиж эхэл.',
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              style: body(12, bold: hasError, color: hasError ? c.danger : c.mist500, height: 1.2),
            ),
          ),
        ),
      ],
    ),
    );
  }
}

// ---------- Сонголтууд ----------

/// Ганцаараа / Онлайн
class ModeSwitch extends StatelessWidget {
  const ModeSwitch({super.key, required this.mode, required this.onMode});

  final RaceMode mode;
  final ValueChanged<RaceMode> onMode;

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    Widget item(RaceMode m, IconData icon, String label) {
      final active = m == mode;
      return Expanded(
        child: GestureDetector(
          behavior: HitTestBehavior.opaque,
          onTap: active
              ? null
              : () {
                  HapticFeedback.selectionClick();
                  onMode(m);
                },
          child: AnimatedContainer(
            duration: const Duration(milliseconds: 160),
            padding: const EdgeInsets.symmetric(vertical: 10),
            decoration: BoxDecoration(
              color: active ? c.brand : Colors.transparent,
              borderRadius: BorderRadius.circular(13),
            ),
            child: Row(
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                Icon(icon, size: 18, color: active ? c.onBrand : c.mist400),
                const SizedBox(width: 6),
                Text(label, style: display(14.5, color: active ? c.onBrand : c.mist300)),
              ],
            ),
          ),
        ),
      );
    }

    return Container(
      padding: const EdgeInsets.all(4),
      decoration: BoxDecoration(
        color: c.ink800,
        borderRadius: BorderRadius.circular(17),
        border: Border.all(color: c.ink700, width: 2),
      ),
      child: Row(
        children: [
          item(RaceMode.solo, Icons.smart_toy_rounded, 'Ганцаараа'),
          item(RaceMode.online, Icons.groups_rounded, 'Онлайн'),
        ],
      ),
    );
  }
}

/// Жижиг сонголтын товч (түвшин, цаг)
class ChoicePill extends StatelessWidget {
  const ChoicePill({super.key, required this.label, required this.active, required this.onTap, this.sub});

  final String label;
  final String? sub;
  final bool active;
  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    final disabled = onTap == null && !active;
    return GestureDetector(
      behavior: HitTestBehavior.opaque,
      onTap: onTap == null || active
          ? null
          : () {
              HapticFeedback.selectionClick();
              onTap!();
            },
      child: AnimatedContainer(
        duration: const Duration(milliseconds: 140),
        padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 11),
        decoration: BoxDecoration(
          color: active ? Color.alphaBlend(c.brand.withValues(alpha: 0.14), c.ink800) : c.ink800,
          borderRadius: BorderRadius.circular(14),
          border: Border.all(color: active ? c.brand : c.ink600, width: 2),
        ),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Text(
              label,
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              textAlign: TextAlign.center,
              style: display(14, color: active ? c.brand : (disabled ? c.mist500 : c.mist100)),
            ),
            if (sub != null)
              Text(sub!, maxLines: 1, overflow: TextOverflow.ellipsis, style: body(11, color: c.mist500, height: 1.2)),
          ],
        ),
      ),
    );
  }
}

/// Машин сонгох хавтан
class CarTile extends StatelessWidget {
  const CarTile({super.key, required this.car, required this.selected, this.onTap, this.caption, this.captionIcon, this.disabled = false});

  final RaceCar car;
  final bool selected;
  final bool disabled;
  final VoidCallback? onTap;
  final String? caption;
  final IconData? captionIcon;

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    return Semantics(
      button: true,
      selected: selected,
      label: '${car.name} машин',
      child: GestureDetector(
        behavior: HitTestBehavior.opaque,
        onTap: disabled || onTap == null
            ? null
            : () {
                HapticFeedback.selectionClick();
                onTap!();
              },
        child: AnimatedContainer(
          duration: const Duration(milliseconds: 140),
          padding: const EdgeInsets.fromLTRB(4, 10, 4, 8),
          decoration: BoxDecoration(
            color: selected ? Color.alphaBlend(c.brand.withValues(alpha: 0.14), c.ink800) : c.ink800,
            borderRadius: BorderRadius.circular(16),
            border: Border.all(color: selected ? c.brand : c.ink600, width: selected ? 2.5 : 2),
          ),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              LayoutBuilder(
                builder: (context, cons) => CarGlyph(car: car, width: min(52, cons.maxWidth), dim: disabled),
              ),
              if (caption != null) ...[
                const SizedBox(height: 4),
                Row(
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: [
                    if (captionIcon != null) ...[Icon(captionIcon, size: 12, color: c.modifier), const SizedBox(width: 2)],
                    Flexible(
                      child: Text(
                        caption!,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: body(11, bold: selected, color: selected ? c.brand : c.mist400, height: 1.2),
                      ),
                    ),
                  ],
                ),
              ],
            ],
          ),
        ),
      ),
    );
  }
}

class SectionLabel extends StatelessWidget {
  const SectionLabel(this.text, {super.key, this.trailing});

  final String text;
  final Widget? trailing;

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    return Padding(
      padding: const EdgeInsets.only(bottom: 8),
      child: Row(
        children: [
          Expanded(child: Text(text.toUpperCase(), style: display(12.5, color: c.mist400).copyWith(letterSpacing: 0.9))),
          ?trailing,
        ],
      ),
    );
  }
}

// ---------- Үр дүн ----------

class StandingsList extends StatelessWidget {
  const StandingsList({super.key, required this.rows, required this.cars});

  final List<StandingRow> rows;
  final List<RaceCar> cars;

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    final sorted = sortStandings(rows);
    Color rankColor(int r) => r == 1 ? c.modifier : (r == 2 ? c.mist100 : (r == 3 ? c.verb : c.mist300));
    return Container(
      decoration: BoxDecoration(
        color: c.ink800,
        borderRadius: BorderRadius.circular(18),
        border: Border.all(color: c.ink700, width: 2),
      ),
      child: Column(
        children: [
          for (var i = 0; i < sorted.length; i++) ...[
            if (i > 0) Divider(height: 2, color: c.ink700),
            Container(
              color: sorted[i].isPlayer ? c.brand.withValues(alpha: 0.10) : null,
              padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
              child: Row(
                children: [
                  SizedBox(
                    width: 22,
                    child: Text(
                      sorted[i].time == null ? '—' : '${i + 1}',
                      style: display(16, color: sorted[i].time == null ? c.mist500 : rankColor(i + 1)),
                    ),
                  ),
                  Container(
                    width: 10,
                    height: 10,
                    decoration: BoxDecoration(color: Color(cars[sorted[i].lane % cars.length].color), shape: BoxShape.circle),
                  ),
                  const SizedBox(width: 8),
                  Expanded(
                    child: Wrap(
                      crossAxisAlignment: WrapCrossAlignment.center,
                      spacing: 6,
                      runSpacing: 2,
                      children: [
                        Text(
                          sorted[i].name,
                          style: body(14, bold: sorted[i].isPlayer, color: sorted[i].isPlayer ? c.mist50 : c.mist200),
                        ),
                        if (sorted[i].isPlayer)
                          _Tag('ТА', bg: c.brand, fg: c.onBrand)
                        else if (sorted[i].tag != null)
                          _Tag(sorted[i].tag!, bg: c.ink700, fg: c.mist300),
                        if (sorted[i].note != null) Text(sorted[i].note!, style: body(12, color: c.mist500)),
                      ],
                    ),
                  ),
                  const SizedBox(width: 8),
                  SizedBox(
                    width: 74,
                    child: Text(
                      sorted[i].time != null
                          ? '${formatSeconds(sorted[i].time!)}с'
                          : (sorted[i].failed ? 'дуусгаагүй' : 'явж байна'),
                      textAlign: TextAlign.right,
                      style: sorted[i].time != null
                          ? display(14, weight: FontWeight.w700, color: c.mist100)
                          : body(12, color: c.mist500),
                    ),
                  ),
                  SizedBox(
                    width: 46,
                    child: Text(
                      sorted[i].wpm?.toString() ?? '—',
                      textAlign: TextAlign.right,
                      style: display(14, weight: FontWeight.w700, color: c.mist300),
                    ),
                  ),
                ],
              ),
            ),
          ],
        ],
      ),
    );
  }
}

class _Tag extends StatelessWidget {
  const _Tag(this.label, {required this.bg, required this.fg});

  final String label;
  final Color bg;
  final Color fg;

  @override
  Widget build(BuildContext context) => Container(
        padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 1),
        decoration: BoxDecoration(color: bg, borderRadius: BorderRadius.circular(6)),
        child: Text(label, style: display(10.5, color: fg)),
      );
}

/// Уралдааны үр дүн: тавцан (роботууд), байр, 4 үзүүлэлт, жагсаалт, товчнууд (доод мөрөнд).
/// [celebrate] — 1-р байр / шинэ рекорд бол confetti + салют.
class RaceResultsView extends StatefulWidget {
  const RaceResultsView({
    super.key,
    required this.title,
    required this.titleColor,
    required this.subtitle,
    required this.stats,
    required this.standings,
    required this.cars,
    required this.actions,
    this.celebrate = false,
    this.badge,
    this.footnote,
    this.extra = const [],
  });

  final String title;
  final Color titleColor;
  final String subtitle;
  final List<({String label, String value, Color color})> stats;
  final List<StandingRow> standings;
  final List<RaceCar> cars;
  final List<Widget> actions;
  final bool celebrate;

  /// "Шинэ рекорд!" гэх мэт
  final Widget? badge;
  final String? footnote;
  final List<Widget> extra;

  @override
  State<RaceResultsView> createState() => _RaceResultsViewState();
}

class _RaceResultsViewState extends State<RaceResultsView> {
  final _confetti = ConfettiController();

  @override
  void initState() {
    super.initState();
    if (widget.celebrate) {
      WidgetsBinding.instance.addPostFrameCallback((_) {
        if (!mounted) return;
        _confetti.burst(origin: const Alignment(0, -0.5), count: 110);
        Future<void>.delayed(const Duration(milliseconds: 450), () {
          if (mounted) _confetti.burst(origin: const Alignment(-0.5, -0.7), count: 50, fireworks: true);
        });
        Future<void>.delayed(const Duration(milliseconds: 800), () {
          if (mounted) _confetti.burst(origin: const Alignment(0.55, -0.6), count: 50, fireworks: true);
        });
      });
    }
  }

  @override
  void dispose() {
    _confetti.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    final w = widget;
    return Stack(
      children: [
        Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Expanded(
              child: ListView(
                padding: const EdgeInsets.fromLTRB(20, 8, 20, 20),
                children: [
                  RacePodium(rows: w.standings, cars: w.cars),
                  const SizedBox(height: 14),
                  PopIn(
                    delay: const Duration(milliseconds: 250),
                    child: Text(w.title, textAlign: TextAlign.center, style: display(28, color: w.titleColor).copyWith(letterSpacing: 1.2)),
                  ),
                  const SizedBox(height: 6),
                  Text(w.subtitle, textAlign: TextAlign.center, style: body(15, color: c.mist300)),
                  if (w.badge != null) ...[
                    const SizedBox(height: 10),
                    Center(child: PopIn(delay: const Duration(milliseconds: 500), child: Pulse(child: w.badge!))),
                  ],
                  const SizedBox(height: 18),
                  for (var r = 0; r < w.stats.length; r += 2) ...[
                    Row(
                      children: [
                        for (var k = r; k < min(r + 2, w.stats.length); k++) ...[
                          if (k > r) const SizedBox(width: 12),
                          Expanded(
                            child: PopIn(
                              delay: Duration(milliseconds: 300 + k * 90),
                              child: ResultStat(label: w.stats[k].label, value: w.stats[k].value, color: w.stats[k].color),
                            ),
                          ),
                        ],
                      ],
                    ),
                    const SizedBox(height: 12),
                  ],
                  const SizedBox(height: 6),
                  StandingsList(rows: w.standings, cars: w.cars),
                  if (w.footnote != null) ...[
                    const SizedBox(height: 12),
                    Text(w.footnote!, textAlign: TextAlign.center, style: body(13, color: c.mist400)),
                  ],
                  ...w.extra,
                ],
              ),
            ),
            BottomActions(children: w.actions),
          ],
        ),
        Positioned.fill(child: ConfettiLayer(controller: _confetti)),
      ],
    );
  }
}

/// Доод товчны мөр (lesson_screen-ийн _BottomBar)
class BottomActions extends StatelessWidget {
  const BottomActions({super.key, required this.children});

  final List<Widget> children;

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    return Container(
      padding: const EdgeInsets.fromLTRB(20, 14, 20, 14),
      decoration: BoxDecoration(border: Border(top: BorderSide(color: c.ink700, width: 2))),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          for (var i = 0; i < children.length; i++) ...[if (i > 0) const SizedBox(height: 8), children[i]],
        ],
      ),
    );
  }
}

/// "Бичих уралдаан — шилдгүүд" (top 5)
class CompactLeaderboard extends ConsumerWidget {
  const CompactLeaderboard({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final c = context.colors;
    final data = ref.watch(typeRushLeaderboardProvider);
    final myId = ref.watch(authControllerProvider).user?.id;
    if (data.hasError && !data.hasValue) return const SizedBox.shrink();
    final lb = data.value;
    return Container(
      padding: const EdgeInsets.fromLTRB(16, 14, 16, 12),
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
              Icon(Icons.emoji_events_rounded, color: c.modifier, size: 20),
              const SizedBox(width: 6),
              Expanded(child: Text('Бичих уралдаан — шилдгүүд', style: display(15, color: c.mist50))),
            ],
          ),
          const SizedBox(height: 8),
          if (lb == null)
            Text('Ачаалж байна...', style: body(13, color: c.mist500))
          else if (lb.entries.isEmpty)
            Text('Оноо бүртгэгдээгүй байна — анхны тоглогч нь та болоорой!', style: body(13, color: c.mist500))
          else
            for (final e in lb.entries)
              Padding(
                padding: const EdgeInsets.symmetric(vertical: 4),
                child: Row(
                  children: [
                    SizedBox(width: 26, child: Text('${e.rank}', style: display(14, color: e.rank == 1 ? c.modifier : c.mist400))),
                    Expanded(
                      child: Text(
                        e.userId == myId ? '${e.name} (та)' : e.name,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: body(14, bold: e.userId == myId, color: e.userId == myId ? c.brand : c.mist200),
                      ),
                    ),
                    Text('${e.score} WPM', style: display(14, weight: FontWeight.w700, color: c.mist100)),
                  ],
                ),
              ),
          if (lb != null && lb.myRank != null && !lb.entries.any((e) => e.userId == myId)) ...[
            Divider(height: 14, color: c.ink700),
            Text('Таны байр: #${lb.myRank} · ${lb.myScore ?? 0} WPM', style: body(13, bold: true, color: c.mist300)),
          ],
        ],
      ),
    );
  }
}

/// "Уралдаанаас гарах уу?" — доороос гарч ирэх баталгаажуулалт
Future<bool> confirmLeaveRace(BuildContext context, {required String title, required String message, String leave = 'Гарах'}) async {
  final c = context.colors;
  final res = await showModalBottomSheet<bool>(
    context: context,
    builder: (ctx) => SafeArea(
      child: Padding(
        padding: const EdgeInsets.fromLTRB(24, 0, 24, 16),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            const Text('🏁', textAlign: TextAlign.center, style: TextStyle(fontSize: 48)),
            const SizedBox(height: 8),
            Text(title, textAlign: TextAlign.center, style: Theme.of(ctx).textTheme.headlineSmall),
            const SizedBox(height: 6),
            Text(message, textAlign: TextAlign.center, style: body(15, color: c.mist300)),
            const SizedBox(height: 20),
            ChunkyButton(label: 'Үргэлжлүүлэх', onPressed: () => Navigator.pop(ctx, false)),
            const SizedBox(height: 6),
            ChunkyButton(label: leave, variant: ChunkyVariant.ghost, onPressed: () => Navigator.pop(ctx, true)),
          ],
        ),
      ),
    ),
  );
  return res == true;
}

void showRaceSnack(BuildContext context, String message) {
  final m = ScaffoldMessenger.maybeOf(context);
  m?.hideCurrentSnackBar();
  m?.showSnackBar(SnackBar(content: Text(message), duration: const Duration(seconds: 3)));
}

/// Гар нээгдсэн эсэхээс хамаарч замын өндөр (5 зам)
/// Зурагт замд багтах замын өндөр (хотын зурвас, хашлагыг оруулаад)
double laneHeightFor(double available, int lanes) {
  var h = 34.0;
  while (h > 16 && RaceScene.heightFor(lanes, h) > available) {
    h -= 1;
  }
  return h;
}
