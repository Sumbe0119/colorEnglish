import 'package:url_launcher/url_launcher.dart';

import 'library_screen.dart';
import 'esh_screen.dart';

import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:material_ui/material_ui.dart';

import '../../core/theme/app_colors.dart';
import '../../core/theme/app_theme.dart';
import '../../core/widgets/section_title.dart';
import '../games/core/games_api.dart';
import '../games/core/play_access.dart';

/// "Дасгал" таб — тоглоомууд болон бусад чадварын хэсгүүд.
class PracticeScreen extends ConsumerWidget {
  const PracticeScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final c = context.colors;
    final games = [
      (
        Icons.extension_rounded,
        GameKind.sentenceBuilder,
        'Үгсээс зөв өгүүлбэр угсар',
        c.subject,
        '/games/sentence-builder',
      ),
      (
        Icons.keyboard_rounded,
        GameKind.typeRush,
        'Үгийг хамгийн хурдан бич',
        c.verb,
        '/games/type-rush',
      ),
      (
        Icons.groups_rounded,
        GameKind.tugOfWar,
        'Хоёр баг үгээр өрсөлдөнө',
        c.modifier,
        '/games/tug-of-war',
      ),
      (
        Icons.palette_rounded,
        GameKind.drawGuess,
        'Найзуудтайгаа зурж, таа',
        c.object,
        '/games/draw-guess',
      ),
    ];
    final skills = [
      (
        Icons.headphones_rounded,
        'Сонсох',
        'Богино бичлэг сонсож хариул',
        c.subject,
      ),
      (
        Icons.track_changes_rounded,
        'Түвшин тогтоох тест',
        '40 асуулт, ~15 минут',
        c.brand,
      ),
    ];

    Widget tile(
      IconData icon,
      String title,
      String desc,
      Color tone, {
      Widget? trailing,
      VoidCallback? onTap,
    }) {
      return ListTile(
        contentPadding: const EdgeInsets.symmetric(vertical: 6, horizontal: 8),
        enabled: onTap != null,
        onTap: onTap,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
        leading: Container(
          width: 42,
          height: 42,
          decoration: BoxDecoration(
            color: tone.withValues(alpha: .12),
            borderRadius: BorderRadius.circular(14),
          ),
          child: Icon(icon, size: 23, color: tone),
        ),
        title: Text(title, style: Theme.of(context).textTheme.titleMedium),
        subtitle: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(desc, style: body(13.5, color: c.mist400)),
            if (trailing != null)
              Padding(padding: const EdgeInsets.only(top: 6), child: trailing),
          ],
        ),
        trailing: onTap == null
            ? null
            : Icon(Icons.chevron_right_rounded, color: c.mist400),
      );
    }

    return Scaffold(
      appBar: AppBar(title: const Text('Дасгал')),
      body: RefreshIndicator(
        onRefresh: () async {
          for (final g in games) {
            ref.invalidate(playAccessProvider(g.$2));
          }
        },
        child: SafeArea(
          top: false,
          child: ListView(
            physics: const AlwaysScrollableScrollPhysics(),
            padding: const EdgeInsets.fromLTRB(16, 8, 16, 32),
            children: [
              const SectionTitle('Чадварууд'),
              const SizedBox(height: 12),
              tile(
                Icons.menu_book_rounded,
                'Унших',
                'Өгүүллэг уншиж, шинэ үг хадгал',
                c.object,
                onTap: () => Navigator.of(context).push(
                  MaterialPageRoute<void>(
                    builder: (_) => const LibraryScreen(),
                  ),
                ),
              ),
              tile(
                Icons.layers_rounded,
                'Үгийн давтлага',
                'Хадгалсан үгээ зайтай давтах',
                c.brand,
                onTap: () => Navigator.of(context).push(
                  MaterialPageRoute<void>(builder: (_) => const WordReview()),
                ),
              ),
              tile(
                Icons.leaderboard_rounded,
                'Тэргүүлэгчид',
                'Тоглоомын оноо, байр',
                c.modifier,
                onTap: () => Navigator.of(context).push(
                  MaterialPageRoute<void>(
                    builder: (_) => const RankingsScreen(),
                  ),
                ),
              ),
              tile(
                Icons.assignment_turned_in_rounded,
                'ЭЕШ · 2026 А',
                'Дасгал болон хугацаатай сорил',
                c.verb,
                onTap: () => Navigator.of(context).push(
                  MaterialPageRoute<void>(builder: (_) => const EshScreen()),
                ),
              ),
              for (final paper in const [
                [
                  "B",
                  "https://www.eec.mn/api/files/cmuax544p003x6295dg3i52a2/download",
                ],
                [
                  "C",
                  "https://www.eec.mn/api/files/cmuax56vm003z62959105do7b/download",
                ],
                [
                  "D",
                  "https://www.eec.mn/api/files/cmuax59i4004162950uwj7j2v/download",
                ],
              ])
                tile(
                  Icons.picture_as_pdf_rounded,
                  'ЭЕШ · 2026 ${paper[0]}',
                  'БҮТ-ийн эх нээх · PDF',
                  c.verb,
                  onTap: () async {
                    try {
                      if (await launchUrl(
                        Uri.parse(paper[1]),
                        mode: LaunchMode.externalApplication,
                      )) {
                        return;
                      }
                    } catch (_) {}
                    if (context.mounted) {
                      ScaffoldMessenger.of(context).showSnackBar(
                        const SnackBar(content: Text('PDF нээж чадсангүй')),
                      );
                    }
                  },
                ),
              const SectionTitle('Тоглоомууд'),
              const SizedBox(height: 12),
              for (final g in games)
                tile(
                  g.$1,
                  g.$2.title,
                  g.$3,
                  g.$4,
                  trailing: PlaysLeftBadge(game: g.$2),
                  onTap: () => context.push(g.$5),
                ),
              const SizedBox(height: 12),
              const SectionTitle('Удахгүй'),
              for (final s in skills)
                tile(s.$1, s.$2, s.$3, s.$4, trailing: null),
            ],
          ),
        ),
      ),
    );
  }
}
