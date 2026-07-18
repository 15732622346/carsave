import 'dart:convert';
import 'package:http/http.dart' as http;
import '../models/user.dart';
import '../config/app_config.dart';
import '../utils/error_handler.dart';

class AuthService {
  Future<Map<String, dynamic>> register(String email, String password) async {
    try {
      final response = await http.post(
        Uri.parse('${AppConfig.apiBaseUrl}${AppConfig.authRegisterPath}'),
        headers: {'Content-Type': 'application/json'},
        body: jsonEncode({
          'email': email,
          'password': password,
        }),
      );
      print('register status: \\${response.statusCode}');
      print('register body: \\${response.body}');
      if (response.statusCode == 200) {
        final data = jsonDecode(response.body);
        return {
          'success': true,
          'token': data['data']['token'],
          'user': User.fromJson(data['data']['user']),
          'raw': response.body,
        };
      } else {
        final error = jsonDecode(response.body);
        return {
          'success': false,
          'message': error['message'] ?? '注册失败',
          'raw': response.body,
        };
      }
    } catch (e) {
      print('register error: \\${e.toString()}');
      return {
        'success': false,
        'message': '网络错误，请稍后重试',
        'error': e.toString(),
      };
    }
  }

  Future<Map<String, dynamic>> login(String email, String password) async {
    try {
      final response = await http.post(
        Uri.parse('${AppConfig.apiBaseUrl}${AppConfig.authLoginPath}'),
        headers: {'Content-Type': 'application/json'},
        body: jsonEncode({
          'email': email,
          'password': password,
        }),
      );

      if (response.statusCode == 200) {
        final data = jsonDecode(response.body);
        return {
          'success': true,
          'token': data['data']['token'],
          'user': User.fromJson(data['data']['user']),
        };
      } else {
        final error = jsonDecode(response.body);
        return {
          'success': false,
          'message': error['message'] ?? '登录失败',
        };
      }
    } catch (e) {
      return {
        'success': false,
        'message': '网络错误，请稍后重试',
        'error': e.toString(),
      };
    }
  }

  Future<Map<String, dynamic>> forgotPassword(String email) async {
    try {
      final response = await http.post(
        Uri.parse('${AppConfig.apiBaseUrl}/api/auth/forgot-password'),
        headers: {'Content-Type': 'application/json'},
        body: jsonEncode({
          'email': email,
        }),
      );

      if (response.statusCode == 200) {
        return {
          'success': true,
          'message': '重置密码邮件已发送，请查收',
        };
      } else {
        final error = jsonDecode(response.body);
        return {
          'success': false,
          'message': error['message'] ?? '发送重置密码邮件失败',
        };
      }
    } catch (e) {
      return {
        'success': false,
        'message': '网络错误，请稍后重试',
        'error': e.toString(),
      };
    }
  }

  Future<Map<String, dynamic>> resetPassword(String email, String code, String newPassword) async {
    final url = Uri.parse('${AppConfig.apiBaseUrl}/api/auth/reset-password');
      final response = await http.post(
      url,
        headers: {'Content-Type': 'application/json'},
        body: jsonEncode({
          'email': email,
          'code': code,
          'newPassword': newPassword,
        }),
      );
      if (response.statusCode == 200) {
      return jsonDecode(response.body);
      } else {
        final error = jsonDecode(response.body);
      throw Exception(error['message'] ?? '重置密码失败');
    }
  }

  Future<Map<String, dynamic>> changePassword(String oldPassword, String newPassword, String? token) async {
    try {
      final response = await http.post(
        Uri.parse('${AppConfig.apiBaseUrl}/api/auth/change-password'),
        headers: {
          'Content-Type': 'application/json',
          if (token != null) 'Authorization': 'Bearer $token',
        },
        body: jsonEncode({
          'oldPassword': oldPassword,
          'newPassword': newPassword,
        }),
      );
      if (response.statusCode == 200) {
        return {
          'success': true,
          'message': '密码修改成功',
        };
      } else {
        final error = jsonDecode(response.body);
        return {
          'success': false,
          'message': error['message'] ?? '密码修改失败',
        };
      }
    } catch (e) {
      return {
        'success': false,
        'message': '网络错误，请稍后重试',
        'error': e.toString(),
      };
    }
  }
} 