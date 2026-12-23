import 'package:material_ui/material_ui.dart';

import '../../../core/theme/app_colors.dart';
import '../../../core/theme/app_theme.dart';
import '../../../core/widgets/select_tile.dart';
import '../auth_models.dart';

IconData deviceIcon(String? type) => switch (type) {
      'phone' => Icons.smartphone_rounded,
      'tablet' => Icons.tablet_mac_rounded,
      'desktop' => Icons.laptop_mac_rounded,
      _ => Icons.devices_other_rounded,
    };

String lastSeenLabel(DeviceSession s) {
  if (s.isActiveNow) return 'Одоо идэвхтэй';
  final d = DateTime.now().difference(s.lastSeenAt);
  if (d.inMinutes < 1) return 'Саяхан';
  if (d.inHours < 1) return '${d.inMinutes} минутын өмнө';
  if (d.inDays < 1) return '${d.inHours} цагийн өмнө';
  if (d.inDays < 30) return '${d.inDays} өдрийн өмнө';
  final t = s.lastSeenAt;
  return '${t.year}.${t.month.toString().padLeft(2, '0')}.${t.day.toString().padLeft(2, '0')}';
}

/// Төхөөрөмжүүдийн жагсаалт. `selected` + `onToggle` өгвөл сонгогдох (лимит дүүрсэн үед).
class DeviceSessionList extends StatelessWidget {
  const DeviceSessionList({super.key, required this.sessions, this.selected, this.onToggle, this.trailing});

  final List<DeviceSession> sessions;
  final Set<String>? selected;
  final ValueChanged<String>? onToggle;
  final Widget Function(DeviceSession s)? trailing;

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    return Column(
      children: [
        for (final s in sessions)
          Padding(
            padding: const EdgeInsets.only(bottom: 10),
            child: SelectTile(
              leading: Icon(deviceIcon(s.deviceType)),
              title: s.deviceName ?? 'Үл мэдэгдэх төхөөрөмж',
              subtitle: [
                if (s.isCurrent) 'Энэ төхөөрөмж',
                lastSeenLabel(s),
                if (s.ipAddress != null) s.ipAddress!,
              ].join(' · '),
              tone: selected?.contains(s.id) == true ? TileTone.selected : TileTone.normal,
              onTap: onToggle == null ? null : () => onToggle!(s.id),
              trailing: trailing?.call(s) ??
                  (selected == null
                      ? null
                      : Icon(
                          selected!.contains(s.id) ? Icons.check_circle_rounded : Icons.circle_outlined,
                          color: selected!.contains(s.id) ? c.brand : c.ink500,
                        )),
            ),
          ),
        if (sessions.isEmpty) Text('Төхөөрөмж алга', style: body(14, color: c.mist400)),
      ],
    );
  }
}
