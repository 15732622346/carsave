class ErrorHandler {
  static String getErrorMessage(dynamic error) {
    if (error is String) {
      return error;
    }
    
    // 处理常见的错误类型
    if (error.toString().contains('email-already-in-use')) {
      return '该邮箱已被注册';
    }
    if (error.toString().contains('user-not-found')) {
      return '用户不存在';
    }
    if (error.toString().contains('wrong-password')) {
      return '密码错误';
    }
    if (error.toString().contains('invalid-email')) {
      return '邮箱格式不正确';
    }
    if (error.toString().contains('weak-password')) {
      return '密码强度太弱';
    }
    if (error.toString().contains('network-request-failed')) {
      return '网络连接失败，请检查网络设置';
    }
    
    // 默认错误信息
    return '操作失败，请稍后重试';
  }
} 