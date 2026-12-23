/// Backend-ийн /auth/* хариуны загварууд (вэб: types/auth.ts).
class AppUser {
  const AppUser({
    required this.id,
    required this.email,
    required this.role,
    this.firstName,
    this.lastName,
    this.avatarUrl,
    this.onboardingCompleted = false,
    this.learningStyleCompletedAt,
  });

  final String id;
  final String email;
  final String role;
  final String? firstName;
  final String? lastName;
  final String? avatarUrl;
  final bool onboardingCompleted;
  final String? learningStyleCompletedAt;

  String get displayName {
    final name = [firstName, lastName].whereType<String>().where((s) => s.trim().isNotEmpty).join(' ');
    return name.isNotEmpty ? name : email.split('@').first;
  }

  String get initial => displayName.isEmpty ? '?' : String.fromCharCode(displayName.runes.first).toUpperCase();

  factory AppUser.fromJson(Map<String, dynamic> j) {
    final profile = j['profile'] is Map ? Map<String, dynamic>.from(j['profile'] as Map) : null;
    return AppUser(
      id: j['id'] as String,
      email: j['email'] as String,
      role: (j['role'] as String?) ?? 'STUDENT',
      firstName: j['firstName'] as String?,
      lastName: j['lastName'] as String?,
      avatarUrl: j['avatarUrl'] as String?,
      onboardingCompleted: profile?['onboardingCompleted'] == true,
      learningStyleCompletedAt: profile?['learningStyleCompletedAt'] as String?,
    );
  }
}

class DeviceSession {
  const DeviceSession({
    required this.id,
    required this.lastSeenAt,
    required this.isActiveNow,
    this.deviceName,
    this.deviceType,
    this.ipAddress,
    this.isCurrent = false,
  });

  final String id;
  final String? deviceName;
  final String? deviceType;
  final String? ipAddress;
  final DateTime lastSeenAt;
  final bool isActiveNow;
  final bool isCurrent;

  factory DeviceSession.fromJson(Map<String, dynamic> j) => DeviceSession(
        id: j['id'] as String,
        deviceName: j['deviceName'] as String?,
        deviceType: j['deviceType'] as String?,
        ipAddress: j['ipAddress'] as String?,
        lastSeenAt: DateTime.tryParse(j['lastSeenAt'] as String? ?? '')?.toLocal() ?? DateTime.now(),
        isActiveNow: j['isActiveNow'] == true,
        isCurrent: j['isCurrent'] == true,
      );
}

/// 409 SESSION_LIMIT_REACHED — хаах төхөөрөмжөө сонгоод /auth/login/replace дуудна.
class SessionLimit {
  const SessionLimit({required this.message, required this.maxDevices, required this.sessions, required this.ticket});

  final String message;
  final int maxDevices;
  final List<DeviceSession> sessions;
  final String ticket;

  /// Хамгийн багадаа хэдэн төхөөрөмжөөс гарах (backend эцсийн шалгалтыг хийнэ)
  int get needed => (sessions.length - maxDevices + 1).clamp(1, sessions.length);

  factory SessionLimit.fromJson(Map<String, dynamic> j) => SessionLimit(
        message: (j['message'] as String?) ?? 'Төхөөрөмжийн лимит дүүрсэн байна.',
        maxDevices: ((j['limits'] as Map?)?['maxDevices'] as num?)?.toInt() ?? 1,
        sessions: ((j['sessions'] as List?) ?? const [])
            .map((e) => DeviceSession.fromJson(Map<String, dynamic>.from(e as Map)))
            .toList(),
        ticket: j['ticket'] as String,
      );
}

const emailNotVerified = 'EMAIL_NOT_VERIFIED';
const sessionLimitReached = 'SESSION_LIMIT_REACHED';
