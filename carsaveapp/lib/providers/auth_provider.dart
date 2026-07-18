import 'package:flutter/foundation.dart';
import 'package:shared_preferences/shared_preferences.dart';
import '../models/user.dart';
import '../services/auth_service.dart';
import '../config/app_config.dart';
import 'dart:convert';

class AuthProvider with ChangeNotifier {
  User? _user;
  String? _token;
  final AuthService _authService = AuthService();
  final SharedPreferences _prefs;

  AuthProvider(this._prefs) {
    _loadUserFromPrefs();
  }

  User? get user => _user;
  String? get token => _token;
  bool get isAuthenticated => _token != null;

  Future<void> _loadUserFromPrefs() async {
    final userJson = _prefs.getString(AppConfig.userKey);
    _token = _prefs.getString(AppConfig.tokenKey);
    if (userJson != null) {
      _user = User.fromJson(Map<String, dynamic>.from(
        Map<String, dynamic>.from(json.decode(userJson)),
      ));
    }
    notifyListeners();
  }

  Future<void> _saveUserToPrefs() async {
    if (_user != null) {
      await _prefs.setString(AppConfig.userKey, json.encode(_user!.toJson()));
    }
    if (_token != null) {
      await _prefs.setString(AppConfig.tokenKey, _token!);
    }
  }

  Future<bool> register(String email, String password) async {
    final result = await _authService.register(email, password);
    if (result['success']) {
      _user = result['user'];
      _token = result['token'];
      await _saveUserToPrefs();
      notifyListeners();
      return true;
    }
    return false;
  }

  Future<bool> login(String email, String password) async {
    final result = await _authService.login(email, password);
    if (result['success']) {
      _user = result['user'];
      _token = result['token'];
      await _saveUserToPrefs();
      notifyListeners();
      return true;
    }
    return false;
  }

  Future<bool> forgotPassword(String email) async {
    final result = await _authService.forgotPassword(email);
    return result['success'];
  }

  Future<bool> resetPassword(String email, String code, String newPassword) async {
    final result = await _authService.resetPassword(email, code, newPassword);
    return result['success'];
  }

  Future<bool> changePassword(String oldPassword, String newPassword) async {
    final result = await _authService.changePassword(oldPassword, newPassword, _token);
    return result['success'] == true;
  }

  Future<Map<String, dynamic>> changePasswordWithResult(String oldPassword, String newPassword) async {
    final result = await _authService.changePassword(oldPassword, newPassword, _token);
    return result;
  }

  Future<void> logout() async {
    _user = null;
    _token = null;
    await _prefs.remove(AppConfig.userKey);
    await _prefs.remove(AppConfig.tokenKey);
    notifyListeners();
  }

  Future<void> setUser(User user) async {
    _user = user;
    await _saveUserToPrefs();
    notifyListeners();
  }

  Future<void> setToken(String token) async {
    _token = token;
    await _saveUserToPrefs();
    notifyListeners();
  }
} 