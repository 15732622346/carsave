import 'package:flutter/material.dart';
import 'package:http/http.dart' as http;
import 'dart:convert';
import 'package:myapp/config/app_config.dart';

class FeedbackScreen extends StatefulWidget {
  final String userEmail;
  const FeedbackScreen({Key? key, required this.userEmail}) : super(key: key);

  @override
  State<FeedbackScreen> createState() => _FeedbackScreenState();
}

class _FeedbackScreenState extends State<FeedbackScreen> {
  final _formKey = GlobalKey<FormState>();
  final TextEditingController _contentController = TextEditingController();
  bool _isLoading = false;

  Future<void> _submitFeedback() async {
    if (!_formKey.currentState!.validate()) return;
    final url = Uri.parse('${AppConfig.apiBaseUrl}/api/feedback');
    final params = {
      'user_id': widget.userEmail,
      'content': _contentController.text.trim(),
    };
    setState(() { _isLoading = true; });
    try {
      final response = await http.post(
        url,
        headers: {'Content-Type': 'application/json'},
        body: jsonEncode(params),
      );
      if (response.statusCode == 201) {
        showDialog(
          context: context,
          builder: (_) => AlertDialog(
            title: Text('提交成功'),
            content: Text('感谢您的反馈！'),
            actions: [TextButton(onPressed: () { Navigator.of(context).pop(); Navigator.of(context).pop(); }, child: Text('确定'))],
          ),
        );
        _contentController.clear();
      } else {
        final msg = jsonDecode(response.body)['message'] ?? '提交失败';
        _showError(msg);
      }
    } catch (e) {
      _showError('网络异常，请稍后重试');
    } finally {
      setState(() { _isLoading = false; });
    }
  }

  void _showError(String msg) {
    showDialog(
      context: context,
      builder: (_) => AlertDialog(
        title: Text('错误'),
        content: Text(msg),
        actions: [TextButton(onPressed: () => Navigator.of(context).pop(), child: Text('确定'))],
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: Text('意见反馈')),
      body: Padding(
        padding: const EdgeInsets.all(20.0),
        child: Form(
          key: _formKey,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text('请填写您的意见或建议（500字以内）', style: TextStyle(fontSize: 16)),
              SizedBox(height: 16),
              TextFormField(
                controller: _contentController,
                maxLines: 6,
                maxLength: 500,
                decoration: InputDecoration(
                  border: OutlineInputBorder(),
                  hintText: '请输入反馈内容',
                ),
                validator: (v) {
                  if (v == null || v.trim().isEmpty) return '内容不能为空';
                  if (v.trim().length > 500) return '内容不能超过500字';
                  return null;
                },
              ),
              SizedBox(height: 24),
              SizedBox(
                width: double.infinity,
                child: ElevatedButton(
                  onPressed: _isLoading ? null : _submitFeedback,
                  child: _isLoading ? CircularProgressIndicator(color: Colors.white) : Text('提交'),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
} 