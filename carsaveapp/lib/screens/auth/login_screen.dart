import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'package:slider_captcha/slider_captcha.dart';
import '../../providers/auth_provider.dart';
import '../../config/app_config.dart';
import '../../main.dart';
import 'forgot_password_screen.dart';

class LoginScreen extends StatefulWidget {
  const LoginScreen({Key? key}) : super(key: key);

  @override
  _LoginScreenState createState() => _LoginScreenState();
}

class _LoginScreenState extends State<LoginScreen> {
  final _formKey = GlobalKey<FormState>();
  final _emailController = TextEditingController();
  final _passwordController = TextEditingController();
  bool _isLogin = true;
  bool _isLoading = false;
  bool _sliderPassed = false;
  final SliderController _sliderController = SliderController();

  @override
  void dispose() {
    _emailController.dispose();
    _passwordController.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    if (!_formKey.currentState!.validate()) return;
    if (!_sliderPassed && !_isLogin) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('请先通过滑块验证')),
      );
      return;
    }
    setState(() => _isLoading = true);
    bool success = false;
    String? errorMsg;
    try {
      final authProvider = Provider.of<AuthProvider>(context, listen: false);
      if (_isLogin) {
        success = await authProvider.login(
          _emailController.text,
          _passwordController.text,
        );
        if (!success) {
          errorMsg = '登录失败，邮箱或密码错误';
        }
      } else {
        success = await authProvider.register(
          _emailController.text,
          _passwordController.text,
        );
        if (!success) {
          errorMsg = '注册失败，可能原因：邮箱已被注册、邮箱格式错误、密码不符合要求或网络异常';
        }
      }
    } finally {
      if (mounted) {
        setState(() => _isLoading = false);
      }
    }
    if (success && mounted) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(_isLogin ? '登录成功，欢迎回来！' : '注册成功，欢迎使用！'),
          backgroundColor: Colors.green,
        ),
      );
      Navigator.of(context).pushAndRemoveUntil(
        MaterialPageRoute(builder: (_) => const MainScreen()),
        (route) => false,
      );
      return;
    } else if (!success && errorMsg != null && mounted) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(errorMsg!),
          backgroundColor: Colors.red,
        ),
      );
      return;
    }
    return;
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: Text(_isLogin ? '登录' : '注册'),
      ),
      body: Padding(
        padding: const EdgeInsets.all(16.0),
        child: Form(
          key: _formKey,
          child: Column(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              TextFormField(
                controller: _emailController,
                decoration: const InputDecoration(
                  labelText: '邮箱',
                  border: OutlineInputBorder(),
                ),
                keyboardType: TextInputType.emailAddress,
                validator: (value) {
                  if (value == null || value.isEmpty) {
                    return '请输入邮箱';
                  }
                  if (!value.contains('@')) {
                    return '请输入有效的邮箱地址';
                  }
                  return null;
                },
              ),
              const SizedBox(height: 16),
              TextFormField(
                controller: _passwordController,
                decoration: const InputDecoration(
                  labelText: '密码',
                  border: OutlineInputBorder(),
                ),
                obscureText: true,
                validator: (value) {
                  if (value == null || value.isEmpty) {
                    return '请输入密码';
                  }
                  if (value.length < 6) {
                    return '密码长度至少6位';
                  }
                  return null;
                },
              ),
              if (_isLogin) ...[
                const SizedBox(height: 8),
                Align(
                  alignment: Alignment.centerRight,
                  child: TextButton(
                    onPressed: () {
                      Navigator.of(context).push(
                        MaterialPageRoute(
                          builder: (_) => const ForgotPasswordScreen(),
                        ),
                      );
                    },
                    child: const Text('忘记密码？'),
                  ),
                ),
              ],
              if (!_isLogin) ...[
                const SizedBox(height: 24),
                SizedBox(
                  height: 120,
                  child: SliderCaptcha(
                    controller: _sliderController,
                    image: Image.network(
                      'https://picsum.photos/300/150',
                      fit: BoxFit.cover,
                    ),
                    colorBar: Colors.blue,
                    colorCaptChar: Colors.blue,
                    captchaSize: 300,
                    onConfirm: (value) async {
                      setState(() {
                        _sliderPassed = value;
                      });
                    },
                  ),
                ),
                const SizedBox(height: 16),
                if (!_sliderPassed)
                  const Padding(
                    padding: EdgeInsets.only(top: 8.0),
                    child: Text('请先通过滑块验证', style: TextStyle(color: Colors.red)),
                  ),
              ],
              const SizedBox(height: 24),
              if (_isLoading)
                const CircularProgressIndicator()
              else
                Column(
                  children: [
                    ElevatedButton(
                      onPressed: _isLogin || _sliderPassed ? _submit : null,
                      style: ElevatedButton.styleFrom(
                        minimumSize: const Size.fromHeight(50),
                      ),
                      child: Text(_isLogin ? '登录' : '注册'),
                    ),
                    TextButton(
                      onPressed: () {
                        setState(() {
                          _isLogin = !_isLogin;
                          _sliderPassed = false;
                        });
                      },
                      child: Text(_isLogin ? '没有账号？点击注册' : '已有账号？点击登录'),
                    ),
                  ],
                ),
            ],
          ),
        ),
      ),
    );
  }
} 