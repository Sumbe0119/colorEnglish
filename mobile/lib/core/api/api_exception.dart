import 'package:dio/dio.dart';

/// Backend-ийн алдааг UI-д ойлгомжтой болгоно (вэб: lib/api-error.ts).
class ApiException implements Exception {
  ApiException({required this.message, this.status, this.code, this.data});

  final String message;
  final int? status;
  final String? code;
  final Map<String, dynamic>? data;

  bool get isNetwork => status == null;

  static ApiException from(Object error, {String fallback = 'Алдаа гарлаа. Дахин оролдоно уу.'}) {
    if (error is ApiException) return error;
    if (error is DioException) {
      final res = error.response;
      if (res == null) {
        return ApiException(message: 'Сервертэй холбогдож чадсангүй. Интернэт холболтоо шалгана уу.');
      }
      final body = res.data is Map ? Map<String, dynamic>.from(res.data as Map) : null;
      final raw = body?['message'];
      final message = raw is List ? raw.join(', ') : (raw is String && raw.isNotEmpty ? raw : fallback);
      return ApiException(message: message, status: res.statusCode, code: body?['code'] as String?, data: body);
    }
    return ApiException(message: fallback);
  }

  @override
  String toString() => message;
}
