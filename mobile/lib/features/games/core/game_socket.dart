import 'dart:async';

import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:socket_io_client/socket_io_client.dart' as io;

import '../../../core/api/api_client.dart';
import '../../../core/config.dart';
import '../../../core/providers.dart';
import 'games_api.dart';

/// Онлайн тоглоомын (type-rush, tug-of-war, draw-guess) Socket.IO холболт.
/// Вэб: lib/type-rush-socket.ts → createGameSocket / emitAck. Backend: game-sockets/game-socket-identity.ts
/// - Handshake `auth.token` = access token (дахин холбогдох бүрт шинээр уншина — setAuthFn)
/// - Холбогдсон даруйд сервер "session:me" {userId, name, guest} илгээнэ
/// - Token дууссан бол connect_error "UNAUTHORIZED" → refresh хийгээд дахин холбогдоно

/// Ack хариу: {ok: true, data} эсвэл {ok: false, code, message, allowance?}
class Ack {
  const Ack._(this.ok, this.data, this.code, this.message, this.allowance);

  final bool ok;
  final dynamic data;
  final String? code;
  final String? message;

  /// code == DAILY_PLAY_LIMIT үед
  final PlayAllowance? allowance;

  Map<String, dynamic> get map => data is Map ? Map<String, dynamic>.from(data as Map) : const {};

  factory Ack.fromRaw(dynamic raw) {
    final m = raw is Map ? raw : (raw is List && raw.isNotEmpty && raw.first is Map ? raw.first as Map : null);
    if (m == null) return const Ack._(false, null, 'NO_ACK', 'Сервер хариу өгсөнгүй', null);
    if (m['ok'] == true) return Ack._(true, m['data'], null, null, null);
    return Ack._(
      false,
      null,
      m['code'] as String? ?? 'ERROR',
      m['message'] as String? ?? 'Алдаа гарлаа',
      PlayAllowance.tryParse(m['allowance']),
    );
  }

  static const timeout = Ack._(false, null, 'TIMEOUT', 'Сервер хариу өгсөнгүй', null);
}

final gameSocketFactoryProvider = Provider<GameSocketFactory>((ref) => GameSocketFactory(ref.watch(apiClientProvider)));

class GameSocketFactory {
  GameSocketFactory(this._api);

  final ApiClient _api;

  /// `http://10.0.2.2:8080/api` → `http://10.0.2.2:8080`
  static String get baseUrl {
    final api = AppConfig.apiBaseUrl;
    return api.endsWith('/api') ? api.substring(0, api.length - 4) : api;
  }

  /// [namespace] — '/type-rush', '/tug-of-war', '/draw-guess'. autoConnect=false: listener-ээ бүртгээд `connect()` дууд.
  GameSocket create(String namespace) {
    final socket = io.io(
      '$baseUrl$namespace',
      io.OptionBuilder()
          .setPath('/api/socket.io')
          .setTransports(['websocket'])
          .setAuthFn((cb) => cb({if (_api.tokens.token != null) 'token': _api.tokens.token}))
          .setReconnectionAttempts(6)
          .setReconnectionDelay(800)
          .disableAutoConnect()
          // Dart client нь ижил URL-ын socket-ийг cache-лдэг — дэлгэц бүр шинэ холболттой байна
          .enableForceNew()
          .build(),
    );
    return GameSocket._(socket, _api);
  }
}

class GameSocket {
  GameSocket._(this.raw, this._api) {
    raw.on('session:me', (data) {
      if (data is Map) {
        me = (userId: data['userId'] as String? ?? '', name: data['name'] as String? ?? '');
      }
    });
    raw.onConnectError((err) async {
      // Access token дууссан — refresh хийгээд нэг удаа дахин оролдоно
      if ('$err'.contains('UNAUTHORIZED') && !_refreshTried) {
        _refreshTried = true;
        if (await _api.refresh() != null) raw.connect();
      }
    });
    raw.onConnect((_) => _refreshTried = false);
  }

  final io.Socket raw;
  final ApiClient _api;
  bool _refreshTried = false;

  /// Серверийн "session:me"-ээс
  ({String userId, String name})? me;

  bool get connected => raw.connected;

  void connect() => raw.connect();

  void on(String event, void Function(dynamic data) handler) => raw.on(event, handler);

  void off(String event) => raw.off(event);

  /// emit + ack (вэб: emitAck) — [timeout]-д хариу ирэхгүй бол Ack.timeout
  Future<Ack> emitAck(String event, [Map<String, dynamic>? payload, Duration timeout = const Duration(seconds: 8)]) {
    final completer = Completer<Ack>();
    final timer = Timer(timeout, () {
      if (!completer.isCompleted) completer.complete(Ack.timeout);
    });
    raw.emitWithAck(event, payload ?? const <String, dynamic>{}, ack: (dynamic data, [dynamic _]) {
      timer.cancel();
      if (!completer.isCompleted) completer.complete(Ack.fromRaw(data));
    });
    return completer.future;
  }

  void emit(String event, [Map<String, dynamic>? payload]) => raw.emit(event, payload ?? const <String, dynamic>{});

  /// Дэлгэцээс гарахад заавал дууд
  void dispose() {
    raw.clearListeners();
    raw.dispose();
  }
}

/// Серверийн цагтай тааруулах: room state-д ирдэг `serverNow` (ms) → локал цагийн зөрүү
class ServerClock {
  int _offsetMs = 0;

  void sync(num serverNowMs) => _offsetMs = serverNowMs.toInt() - DateTime.now().millisecondsSinceEpoch;

  int get nowMs => DateTime.now().millisecondsSinceEpoch + _offsetMs;
}
