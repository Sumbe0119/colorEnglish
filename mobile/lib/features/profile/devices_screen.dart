import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:material_ui/material_ui.dart';

import '../../core/api/api_exception.dart';
import '../../core/theme/app_colors.dart';
import '../../core/theme/app_theme.dart';
import '../../core/widgets/chunky_button.dart';
import '../../core/widgets/common.dart';
import '../auth/auth_controller.dart';
import '../auth/auth_models.dart';
import '../auth/auth_repository.dart';
import '../auth/widgets/device_session_list.dart';

final sessionsProvider = FutureProvider.autoDispose<List<DeviceSession>>((ref) => ref.watch(authRepositoryProvider).sessions());

/// Нэвтэрсэн төхөөрөмжүүд — бусдаас гаргах (вэб: components/profile/device-sessions.tsx)
class DevicesScreen extends ConsumerStatefulWidget {
  const DevicesScreen({super.key});

  @override
  ConsumerState<DevicesScreen> createState() => _DevicesScreenState();
}

class _DevicesScreenState extends ConsumerState<DevicesScreen> {
  String? _busyId;

  void _toast(String m) => ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(m)));

  Future<void> _revoke(DeviceSession s) async {
    setState(() => _busyId = s.id);
    try {
      final wasCurrent = await ref.read(authRepositoryProvider).revokeSession(s.id);
      if (wasCurrent) {
        await ref.read(authControllerProvider.notifier).forgetLocalSession();
        return;
      }
      ref.invalidate(sessionsProvider);
      _toast('Төхөөрөмжөөс гаргалаа');
    } catch (e) {
      _toast(ApiException.from(e).message);
    } finally {
      if (mounted) setState(() => _busyId = null);
    }
  }

  Future<void> _revokeOthers() async {
    setState(() => _busyId = 'others');
    try {
      final n = await ref.read(authRepositoryProvider).revokeOtherSessions();
      ref.invalidate(sessionsProvider);
      _toast(n > 0 ? '$n төхөөрөмжөөс гаргалаа' : 'Өөр төхөөрөмж алга');
    } catch (e) {
      _toast(ApiException.from(e).message);
    } finally {
      if (mounted) setState(() => _busyId = null);
    }
  }

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    final sessions = ref.watch(sessionsProvider);
    return Scaffold(
      appBar: AppBar(title: const Text('Төхөөрөмжүүд')),
      body: sessions.when(
        loading: () => const LoadingView(),
        error: (e, _) => ErrorView(message: e.toString(), onRetry: () => ref.invalidate(sessionsProvider)),
        data: (list) => ListView(
          padding: const EdgeInsets.fromLTRB(16, 8, 16, 32),
          children: [
            Text('Таны бүртгэлээр нэвтэрсэн төхөөрөмжүүд. Танихгүй төхөөрөмж байвал гаргаарай.',
                style: body(14, color: c.mist400)),
            const SizedBox(height: 16),
            DeviceSessionList(
              sessions: list,
              trailing: (s) => _busyId == s.id
                  ? const SizedBox(width: 22, height: 22, child: CircularProgressIndicator(strokeWidth: 2.5))
                  : IconButton(
                      tooltip: 'Гаргах',
                      onPressed: _busyId == null ? () => _revoke(s) : null,
                      icon: Icon(Icons.logout_rounded, color: c.danger),
                    ),
            ),
            if (list.where((s) => !s.isCurrent).isNotEmpty) ...[
              const SizedBox(height: 12),
              ChunkyButton(
                label: 'Бусад бүх төхөөрөмжөөс гаргах',
                variant: ChunkyVariant.secondary,
                loading: _busyId == 'others',
                onPressed: _busyId == null ? _revokeOthers : null,
              ),
            ],
          ],
        ),
      ),
    );
  }
}
