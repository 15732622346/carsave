class AppConfig {
  // API 配置
   // static const String apiBaseUrl = 'http://127.0.0.1:3005'; // Android模拟器访问本机

  static const String apiBaseUrl = 'https://carsave.lijiangtaobbd.online'; // Android模拟器访问本机
  // static const String apiBaseUrl = 'https://api.carsave.com'; // 生产环境

  // API 路径
  static const String authRegisterPath = '/api/auth/register';
  static const String authLoginPath = '/api/auth/login';
  static const String authWxLoginPath = '/api/auth/wx-login';

  // 超时设置
  static const int connectTimeout = 5000; // 连接超时时间（毫秒）
  static const int receiveTimeout = 3000; // 接收超时时间（毫秒）

  // Token 相关
  static const String tokenKey = 'auth_token';
  static const String userKey = 'user_info';

  // 其他配置
  static const bool enableLogging = true; // 是否启用日志
  static const String appName = '车保管家';
  static const String appVersion = '1.0.0';
} 