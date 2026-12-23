import 'dart:math';

import 'package:flutter_secure_storage/flutter_secure_storage.dart';

/// Access token болон төхөөрөмжийн ID-г аюулгүй хадгална (Keychain / Keystore).
/// Refresh token нь backend-ийн httpOnly cookie тул cookie jar-д хадгалагдана (api_client.dart).
class TokenStore {
  TokenStore([FlutterSecureStorage? storage]) : _storage = storage ?? const FlutterSecureStorage();

  final FlutterSecureStorage _storage;
  static const _tokenKey = 'ce_access_token';
  static const _deviceKey = 'ce_device_id';

  String? _token;
  String? _deviceId;

  String? get token => _token;

  Future<String?> load() async {
    _token = await _storage.read(key: _tokenKey);
    return _token;
  }

  Future<void> save(String? token) async {
    _token = token;
    if (token == null) {
      await _storage.delete(key: _tokenKey);
    } else {
      await _storage.write(key: _tokenKey, value: token);
    }
  }

  /// Нэг суулгалт = нэг төхөөрөмж. Backend session-ийг үүгээр таньж, дахин нэвтрэхэд шинэ төхөөрөмж гэж тоолохгүй.
  Future<String> deviceId() async {
    if (_deviceId != null) return _deviceId!;
    var id = await _storage.read(key: _deviceKey);
    if (id == null) {
      final r = Random.secure();
      final bytes = List<int>.generate(16, (_) => r.nextInt(256));
      bytes[6] = (bytes[6] & 0x0f) | 0x40; // UUID v4
      bytes[8] = (bytes[8] & 0x3f) | 0x80;
      final hex = bytes.map((b) => b.toRadixString(16).padLeft(2, '0')).join();
      id = '${hex.substring(0, 8)}-${hex.substring(8, 12)}-${hex.substring(12, 16)}-'
          '${hex.substring(16, 20)}-${hex.substring(20)}';
      await _storage.write(key: _deviceKey, value: id);
    }
    return _deviceId = id;
  }
}
