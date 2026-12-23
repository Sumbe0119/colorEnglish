// Зураг таах — "студи" график: модон зургийн самбар (easel), студийн хана, робот тоглогчид,
// нүүрний дүр зураг, lobby-ийн тайз, дууссаны тавцан (podium).
// Вэб: frontend/src/components/draw-guess/studio-scene.tsx (drawBot, easel). Нийтлэг дүрс: games/core/art.
import 'dart:math' as math;

import 'package:material_ui/material_ui.dart';

import '../../../core/theme/app_colors.dart';
import '../../../core/theme/app_theme.dart';
import '../core/art/art.dart';
import 'draw_guess_models.dart';

// Модны өнгө — theme-ээс хамаарахгүй (цайвар/бараан аль алинд модон самбар)
const _woodHi = Color(0xFFE0A86A);
const _wood = Color(0xFFC4843F);
const _woodLo = Color(0xFF9A6230);
const _woodEdge = Color(0xFF6E4220);

/// Тоглогчийн робот — [animate] = false бол хөдөлгөөнгүй (ticker-гүй, олон робот хямд)
class MiniRobot extends StatelessWidget {
  const MiniRobot({
    super.key,
    required this.size,
    required this.color,
    this.mood = RobotMood.idle,
    this.antenna = RobotPalette.success,
    this.facing = 1,
    this.animate = true,
  });

  final double size;
  final Color color;
  final RobotMood mood;
  final Color antenna;
  final double facing;
  final bool animate;

  @override
  Widget build(BuildContext context) {
    if (animate) return Robot(size: size, mood: mood, body: color, antenna: antenna, facing: facing);
    return RepaintBoundary(
      child: CustomPaint(
        size: Size(size * 0.62, size),
        painter: RobotPainter(t: 0, mood: mood, body: color, antenna: antenna, facing: facing),
      ),
    );
  }
}

/// [trigger] өөрчлөгдөх бүрт дээш үсэрч буцна (зөв таалт, ялагч)
class Hop extends StatefulWidget {
  const Hop({super.key, required this.trigger, required this.child, this.height = 16});

  final Object? trigger;
  final Widget child;
  final double height;

  @override
  State<Hop> createState() => _HopState();
}

class _HopState extends State<Hop> with SingleTickerProviderStateMixin {
  late final AnimationController _c = AnimationController(vsync: this, duration: const Duration(milliseconds: 620));

  @override
  void didUpdateWidget(Hop old) {
    super.didUpdateWidget(old);
    if (old.trigger != widget.trigger) _c.forward(from: 0);
  }

  @override
  void dispose() {
    _c.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return AnimatedBuilder(
      animation: _c,
      builder: (_, child) {
        final v = _c.value;
        final dy = -math.sin(v * math.pi) * widget.height * (v < 1 ? 1 : 0);
        return Transform.translate(offset: Offset(0, dy), child: child);
      },
      child: widget.child,
    );
  }
}

/// Студийн хана — зөөлөн гэрэл, будгийн толбо (хөдөлгөөнгүй, нэг удаа зурна)
class StudioWall extends StatelessWidget {
  const StudioWall({super.key, required this.child});

  final Widget child;

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    final dark = Theme.of(context).brightness == Brightness.dark;
    return Stack(
      fit: StackFit.expand,
      children: [
        RepaintBoundary(
          child: CustomPaint(
            painter: _StudioWallPainter(
              wall: c.ink900,
              light: dark ? c.brand.withValues(alpha: 0.16) : c.modifier.withValues(alpha: 0.22),
              splats: [c.subject, c.verb, c.object, c.modifier],
              splatAlpha: dark ? 0.10 : 0.13,
            ),
          ),
        ),
        child,
      ],
    );
  }
}

class _StudioWallPainter extends CustomPainter {
  _StudioWallPainter({required this.wall, required this.light, required this.splats, required this.splatAlpha});

  final Color wall;
  final Color light;
  final List<Color> splats;
  final double splatAlpha;

  @override
  void paint(Canvas canvas, Size size) {
    final rect = Offset.zero & size;
    canvas.drawRect(rect, Paint()..color = wall);
    // Дээрээс тусах гэрэл (spotlight)
    canvas.drawRect(
      rect,
      Paint()
        ..shader = RadialGradient(
          center: const Alignment(0, -1.1),
          radius: 1.1,
          colors: [light, light.withValues(alpha: 0)],
        ).createShader(rect),
    );
    // Будгийн толбо
    final rnd = math.Random(7);
    for (var i = 0; i < 9; i++) {
      final color = splats[i % splats.length].withValues(alpha: splatAlpha);
      final center = Offset(rnd.nextDouble() * size.width, rnd.nextDouble() * size.height);
      final r = 10 + rnd.nextDouble() * 26;
      final p = Paint()..color = color;
      canvas.drawCircle(center, r, p);
      for (var k = 0; k < 4; k++) {
        final a = rnd.nextDouble() * math.pi * 2;
        canvas.drawCircle(center + Offset(math.cos(a), math.sin(a)) * (r + 6 + rnd.nextDouble() * 10), 2 + rnd.nextDouble() * 3, p);
      }
    }
  }

  @override
  bool shouldRepaint(_StudioWallPainter old) => old.wall != wall || old.light != light || old.splatAlpha != splatAlpha;
}

/// Модон зургийн самбар (easel): [boardW]×[boardH] цагаан цаасыг хүрээлнэ — цаасыг жижигрүүлэхгүй,
/// хүрээ нь гадна талд. Доор нь өнгийн харандаатай тавиур.
class EaselFrame extends StatelessWidget {
  const EaselFrame({super.key, required this.boardW, required this.boardH, required this.active, required this.glow, required this.child});

  /// Хүрээний зузаан
  static const side = 10.0;
  static const top = 9.0;
  static const bottom = 20.0;

  final double boardW;
  final double boardH;

  /// Зурагч зурж байна — хүрээ гэрэлтэнэ
  final bool active;
  final Color glow;
  final Widget child;

  @override
  Widget build(BuildContext context) {
    return SizedBox(
      width: boardW + side * 2,
      height: boardH + top + bottom,
      child: Stack(
        clipBehavior: Clip.none,
        children: [
          Positioned.fill(
            child: RepaintBoundary(child: CustomPaint(painter: _EaselPainter(active: active, glow: glow))),
          ),
          Positioned(
            left: side,
            top: top,
            width: boardW,
            height: boardH,
            child: ClipRRect(borderRadius: BorderRadius.circular(5), child: child),
          ),
        ],
      ),
    );
  }
}

class _EaselPainter extends CustomPainter {
  _EaselPainter({required this.active, required this.glow});

  final bool active;
  final Color glow;

  @override
  void paint(Canvas canvas, Size size) {
    const inset = 3.0;
    const ledgeH = 12.0;
    final frame = RRect.fromRectAndRadius(
      Rect.fromLTRB(inset, 0, size.width - inset, size.height - ledgeH + 4),
      const Radius.circular(12),
    );
    // Сүүдэр / гэрэлтэлт
    canvas.drawRRect(
      frame.shift(const Offset(0, 6)),
      Paint()
        ..color = Colors.black.withValues(alpha: 0.28)
        ..maskFilter = const MaskFilter.blur(BlurStyle.normal, 9),
    );
    if (active) {
      canvas.drawRRect(
        frame.inflate(2),
        Paint()
          ..color = glow.withValues(alpha: 0.7)
          ..maskFilter = const MaskFilter.blur(BlurStyle.normal, 10),
      );
    }
    // Модон хүрээ
    canvas.drawRRect(
      frame,
      Paint()
        ..shader = const LinearGradient(
          begin: Alignment.topCenter,
          end: Alignment.bottomCenter,
          colors: [_woodHi, _wood, _woodLo],
        ).createShader(frame.outerRect),
    );
    // Модны судал
    final grain = Paint()
      ..color = _woodEdge.withValues(alpha: 0.22)
      ..strokeWidth = 1
      ..style = PaintingStyle.stroke;
    for (var i = 0; i < 3; i++) {
      final y = 2.5 + i * 2.2;
      canvas.drawLine(Offset(inset + 14 + i * 20, y), Offset(size.width * 0.45 + i * 30, y + 0.4), grain);
      canvas.drawLine(Offset(size.width * 0.55 - i * 16, y), Offset(size.width - inset - 16, y + 0.3), grain);
    }
    canvas.drawRRect(
      frame,
      Paint()
        ..color = _woodEdge
        ..style = PaintingStyle.stroke
        ..strokeWidth = 1.5,
    );
    // Дотор ирмэг (цаас суух хонхор)
    final inner = RRect.fromRectAndRadius(
      Rect.fromLTRB(EaselFrame.side - 1.5, EaselFrame.top - 1.5, size.width - EaselFrame.side + 1.5, size.height - EaselFrame.bottom + 1.5),
      const Radius.circular(6),
    );
    canvas.drawRRect(inner, Paint()..color = _woodEdge);

    // Тавиур
    final ledge = RRect.fromRectAndRadius(Rect.fromLTRB(0, size.height - ledgeH, size.width, size.height), const Radius.circular(5));
    canvas.drawRRect(
      ledge,
      Paint()
        ..shader = const LinearGradient(
          begin: Alignment.topCenter,
          end: Alignment.bottomCenter,
          colors: [_woodHi, _woodLo],
        ).createShader(ledge.outerRect),
    );
    canvas.drawRRect(
      ledge,
      Paint()
        ..color = _woodEdge
        ..style = PaintingStyle.stroke
        ..strokeWidth = 1.2,
    );
    // Өнгийн харандаанууд
    const crayons = [Color(0xFFED1C24), Color(0xFF00A2E8), Color(0xFFFFC90E), Color(0xFF22B14C)];
    final y = size.height - ledgeH - 1;
    for (var i = 0; i < crayons.length; i++) {
      final x = size.width * 0.62 + i * 19.0;
      if (x + 18 > size.width - 6) break;
      final body = RRect.fromRectAndRadius(Rect.fromLTWH(x, y - 4.5, 14, 5), const Radius.circular(2));
      canvas.drawRRect(body, Paint()..color = crayons[i]);
      final tip = Path()
        ..moveTo(x + 14, y - 4.5)
        ..lineTo(x + 18, y - 2)
        ..lineTo(x + 14, y + 0.5)
        ..close();
      canvas.drawPath(tip, Paint()..color = Color.lerp(crayons[i], Colors.black, 0.25)!);
    }
    // Баллуур
    final eraser = RRect.fromRectAndRadius(Rect.fromLTWH(size.width * 0.2, y - 6, 16, 7), const Radius.circular(2));
    canvas.drawRRect(eraser, Paint()..color = const Color(0xFFFFAEC9));
    canvas.drawRect(Rect.fromLTWH(size.width * 0.2 + 10, y - 6, 6, 7), Paint()..color = const Color(0xFF7092BE));
  }

  @override
  bool shouldRepaint(_EaselPainter old) => old.active != active || old.glow != glow;
}

/// Жижиг easel + доодлсон зураг (нүүрний дүр зурагт)
class _MiniEaselPainter extends CustomPainter {
  @override
  void paint(Canvas canvas, Size size) {
    final w = size.width, h = size.height;
    final leg = Paint()
      ..color = _woodLo
      ..strokeWidth = 4
      ..strokeCap = StrokeCap.round;
    canvas.drawLine(Offset(w * 0.5, h * 0.08), Offset(w * 0.18, h), leg);
    canvas.drawLine(Offset(w * 0.5, h * 0.08), Offset(w * 0.82, h), leg);
    canvas.drawLine(Offset(w * 0.5, h * 0.3), Offset(w * 0.5, h * 0.98), leg..color = _woodEdge);
    final board = RRect.fromRectAndRadius(Rect.fromLTWH(w * 0.06, h * 0.12, w * 0.88, h * 0.56), const Radius.circular(4));
    canvas.drawRRect(board.inflate(3), Paint()..color = _wood);
    canvas.drawRRect(board, Paint()..color = Colors.white);
    final r = board.outerRect;
    // Нар
    canvas.drawCircle(Offset(r.left + r.width * 0.78, r.top + r.height * 0.28), r.height * 0.14, Paint()..color = const Color(0xFFFFC90E));
    // Байшин
    final hx = r.left + r.width * 0.22, hy = r.top + r.height * 0.5, hw = r.width * 0.34, hh = r.height * 0.36;
    canvas.drawRect(Rect.fromLTWH(hx, hy, hw, hh), Paint()..color = const Color(0xFFED1C24));
    canvas.drawPath(
      Path()
        ..moveTo(hx - 4, hy)
        ..lineTo(hx + hw / 2, hy - hh * 0.7)
        ..lineTo(hx + hw + 4, hy)
        ..close(),
      Paint()..color = const Color(0xFF3F48CC),
    );
    canvas.drawRect(Rect.fromLTWH(hx + hw * 0.4, hy + hh * 0.45, hw * 0.22, hh * 0.55), Paint()..color = const Color(0xFFB97A57));
    // Өвс
    canvas.drawLine(
      Offset(r.left + 4, r.bottom - 3),
      Offset(r.right - 4, r.bottom - 3),
      Paint()
        ..color = const Color(0xFF22B14C)
        ..strokeWidth = 3
        ..strokeCap = StrokeCap.round,
    );
  }

  @override
  bool shouldRepaint(_MiniEaselPainter old) => false;
}

/// Нүүрний толгой: хотын дэвсгэр дээр easel-ийн дэргэд гурван робот
class HomeHeroScene extends StatelessWidget {
  const HomeHeroScene({super.key});

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    const h = 190.0, ground = 0.8;
    return ClipRRect(
      borderRadius: BorderRadius.circular(24),
      child: SizedBox(
        height: h,
        child: SceneBackdrop(
          groundFraction: ground,
          drift: 10,
          child: LayoutBuilder(
            builder: (context, box) {
              final w = box.maxWidth;
              final feet = h * (1 - ground) - 2;
              return Stack(
                children: [
                  Positioned(
                    left: w * 0.52,
                    bottom: feet,
                    width: 74,
                    height: 92,
                    child: CustomPaint(painter: _MiniEaselPainter()),
                  ),
                  Positioned(
                    left: w * 0.52 - 52,
                    bottom: feet,
                    child: Robot(size: 82, body: c.brand, antenna: RobotPalette.modifier),
                  ),
                  Positioned(
                    left: w * 0.1,
                    bottom: feet,
                    child: const _HopLoop(child: Robot(size: 70, mood: RobotMood.jump, body: RobotPalette.verb)),
                  ),
                  Positioned(
                    right: w * 0.07,
                    bottom: feet,
                    child: const Robot(size: 76, mood: RobotMood.happy, body: RobotPalette.success, facing: -1, antenna: RobotPalette.brandHi),
                  ),
                ],
              );
            },
          ),
        ),
      ),
    );
  }
}

/// Тасралтгүй үсрэх (нүүрний робот)
class _HopLoop extends StatefulWidget {
  const _HopLoop({required this.child});

  final Widget child;

  @override
  State<_HopLoop> createState() => _HopLoopState();
}

class _HopLoopState extends State<_HopLoop> with SingleTickerProviderStateMixin {
  late final AnimationController _c = AnimationController(vsync: this, duration: const Duration(milliseconds: 1300))..repeat();

  @override
  void dispose() {
    _c.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return AnimatedBuilder(
      animation: _c,
      builder: (_, child) {
        final v = _c.value;
        final dy = v < 0.45 ? -math.sin(v / 0.45 * math.pi) * 18 : 0.0;
        return Transform.translate(offset: Offset(0, dy), child: child);
      },
      child: widget.child,
    );
  }
}

/// Нэрийн шошго (тайз, тавцан дээр)
class _NameTag extends StatelessWidget {
  const _NameTag({required this.text, required this.color, this.maxWidth = 80});

  final String text;
  final Color color;
  final double maxWidth;

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    return Container(
      constraints: BoxConstraints(maxWidth: maxWidth),
      padding: const EdgeInsets.symmetric(horizontal: 7, vertical: 2),
      decoration: BoxDecoration(
        color: c.ink900.withValues(alpha: 0.88),
        borderRadius: BorderRadius.circular(8),
        border: Border.all(color: color, width: 1.5),
      ),
      child: Text(text, maxLines: 1, overflow: TextOverflow.ellipsis, style: body(11.5, bold: true, color: c.mist50)),
    );
  }
}

/// Өрөөний lobby — нэгдсэн тоглогчид хотын дэвсгэр дээр эгнэн зогсоно; хоосон суудал нь сүүдэр робот
class LobbyStage extends StatelessWidget {
  const LobbyStage({super.key, required this.players, required this.userId, required this.colorOf});

  final List<RoomPlayer> players;
  final String userId;
  final Color Function(int index) colorOf;

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    const h = 190.0, ground = 0.76;
    final ghosts = math.max(0, minPlayers - players.length);
    final n = players.length + ghosts;
    return ClipRRect(
      borderRadius: BorderRadius.circular(24),
      child: SizedBox(
        height: h,
        child: SceneBackdrop(
          groundFraction: ground,
          drift: 6,
          child: LayoutBuilder(
            builder: (context, box) {
              final slot = (box.maxWidth - 16) / math.max(n, 1);
              final size = math.min(78.0, math.min(slot * 0.82 / 0.62, h * ground - 34));
              final below = h * (1 - ground);
              Widget column(int i) {
                final ghost = i >= players.length;
                final p = ghost ? null : players[i];
                final color = ghost ? c.ink500 : colorOf(i);
                final mine = p?.userId == userId;
                return SizedBox(
                  width: slot,
                  child: Column(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      SizedBox(
                        height: 18,
                        child: p?.isHost ?? false ? Icon(Icons.workspace_premium_rounded, size: 18, color: c.modifier) : null,
                      ),
                      Opacity(
                        opacity: ghost ? 0.28 : (p!.connected ? 1 : 0.5),
                        child: MiniRobot(
                          size: size,
                          color: color,
                          animate: !ghost,
                          mood: ghost ? RobotMood.idle : (mine ? RobotMood.happy : RobotMood.idle),
                          facing: i < n / 2 ? 1 : -1,
                          antenna: ghost ? c.ink500 : RobotPalette.success,
                        ),
                      ),
                      SizedBox(
                        height: below,
                        child: Center(
                          child: _NameTag(
                            text: ghost ? '…' : (mine ? 'Та' : p!.name),
                            color: color,
                            maxWidth: slot - 4,
                          ),
                        ),
                      ),
                    ],
                  ),
                );
              }

              return Align(
                alignment: Alignment.bottomCenter,
                child: Row(
                  mainAxisAlignment: MainAxisAlignment.center,
                  crossAxisAlignment: CrossAxisAlignment.end,
                  children: [
                    for (var i = 0; i < n; i++)
                      i < players.length
                          ? PopIn(key: ValueKey(players[i].userId), child: column(i))
                          : KeyedSubtree(key: ValueKey('ghost-$i'), child: column(i)),
                  ],
                ),
              );
            },
          ),
        ),
      ),
    );
  }
}

/// Дууссан — тавцан (2-р · 1-р · 3-р), дээр нь роботууд
class PodiumScene extends StatelessWidget {
  const PodiumScene({super.key, required this.players, required this.userId, required this.colorOf});

  /// Өрөөний дараалал (өнгө нь индексээр)
  final List<RoomPlayer> players;
  final String userId;
  final Color Function(int index) colorOf;

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    const h = 260.0, ground = 0.9;
    final ranked = [for (var i = 0; i < players.length; i++) (players[i], colorOf(i))]
      ..sort((a, b) => b.$1.score != a.$1.score ? b.$1.score - a.$1.score : a.$1.name.compareTo(b.$1.name));
    final top = ranked.take(3).toList();
    // Дэлгэцийн дараалал: 2, 1, 3
    final order = [if (top.length > 1) 1, 0, if (top.length > 2) 2];
    const heights = [112.0, 82.0, 60.0];
    final medal = [c.modifier, c.mist300, c.verb];
    return ClipRRect(
      borderRadius: BorderRadius.circular(24),
      child: SizedBox(
        height: h,
        child: SceneBackdrop(
          groundFraction: ground,
          drift: 8,
          child: Align(
            alignment: Alignment.bottomCenter,
            child: Padding(
              padding: EdgeInsets.only(bottom: h * (1 - ground) - 2),
              child: Row(
                mainAxisAlignment: MainAxisAlignment.center,
                crossAxisAlignment: CrossAxisAlignment.end,
                children: [
                  for (final rank in order)
                    if (rank < top.length)
                      _PodiumColumn(
                        player: top[rank].$1,
                        color: top[rank].$2,
                        rank: rank,
                        height: heights[rank],
                        medal: medal[rank],
                        mine: top[rank].$1.userId == userId,
                      ),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }
}

class _PodiumColumn extends StatelessWidget {
  const _PodiumColumn({
    required this.player,
    required this.color,
    required this.rank,
    required this.height,
    required this.medal,
    required this.mine,
  });

  final RoomPlayer player;
  final Color color;
  final int rank;
  final double height;
  final Color medal;
  final bool mine;

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    final robot = MiniRobot(
      size: rank == 0 ? 74 : 62,
      color: color,
      mood: rank == 0 ? RobotMood.happy : (rank == 1 ? RobotMood.idle : RobotMood.idle),
      antenna: medal,
      facing: rank == 1 ? 1 : (rank == 2 ? -1 : 1),
    );
    return SizedBox(
      width: 100,
      child: TweenAnimationBuilder<double>(
        tween: Tween(begin: 0, end: 1),
        duration: Duration(milliseconds: 700 + (2 - rank) * 150),
        curve: Curves.easeOutBack,
        builder: (context, v, _) => Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Opacity(
              opacity: v.clamp(0.0, 1.0),
              child: rank == 0 ? _HopLoop(child: robot) : robot,
            ),
            Container(
              width: 92,
              height: math.max(0, height * v),
              margin: const EdgeInsets.symmetric(horizontal: 4),
              decoration: BoxDecoration(
                color: Color.alphaBlend(medal.withValues(alpha: 0.28), c.ink800),
                borderRadius: const BorderRadius.vertical(top: Radius.circular(12)),
                border: Border(top: BorderSide(color: medal, width: 4)),
              ),
              child: ClipRect(
                child: OverflowBox(
                  maxHeight: double.infinity,
                  alignment: Alignment.topCenter,
                  child: Padding(
                    padding: const EdgeInsets.only(top: 4),
                    child: Column(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        Text('${rank + 1}', style: display(rank == 0 ? 28 : 22, color: medal)),
                        _NameTag(text: mine ? 'Та' : player.name, color: color, maxWidth: 86),
                        const SizedBox(height: 2),
                        Text('${player.score}', style: display(13, color: c.mist100)),
                      ],
                    ),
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
