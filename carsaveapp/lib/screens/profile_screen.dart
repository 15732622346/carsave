import 'package:flutter/material.dart';
import 'package:package_info_plus/package_info_plus.dart';
import 'donate_screen.dart';
import 'package:provider/provider.dart';
import '../providers/auth_provider.dart';
import 'auth/login_screen.dart';
import 'auth/forgot_password_screen.dart';
import 'auth/change_password_screen.dart';
import 'feedback_screen.dart';
import 'dart:convert';
import 'package:http/http.dart' as http;
import '../repositories/local_vehicle_repository.dart';
import '../repositories/local_component_repository.dart';
import '../repositories/local_record_repository.dart';
import '../models/vehicle_model.dart';
import '../models/maintenance_component_model.dart';
import '../models/maintenance_record_model.dart';
import '../config/app_config.dart';
import 'package:isar/isar.dart';
import 'package:http_parser/http_parser.dart';

class ProfileScreen extends StatefulWidget {
  const ProfileScreen({Key? key}) : super(key: key);

  @override
  State<ProfileScreen> createState() => _ProfileScreenState();
}

class _ProfileScreenState extends State<ProfileScreen> {
  String appVersion = '';

  @override
  void initState() {
    super.initState();
    _getAppVersion();
  }

  Future<void> _getAppVersion() async {
    final packageInfo = await PackageInfo.fromPlatform();
    setState(() {
      appVersion = packageInfo.version;
    });
  }

  @override
  Widget build(BuildContext context) {
    final auth = Provider.of<AuthProvider>(context);

    return Scaffold(
      appBar: AppBar(
        title: const Text('我的'),
      ),
      body: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          // 顶部邮箱
          Padding(
            padding: const EdgeInsets.all(20),
            child: Text(
              auth.isAuthenticated ? auth.user?.email ?? '' : '',
              style: const TextStyle(fontSize: 18, fontWeight: FontWeight.bold),
            ),
          ),
          const Divider(),
          // 支持我们
          ListTile(
            leading: const Icon(Icons.favorite, color: Colors.red),
            title: const Text('支持我们'),
            onTap: () {
              Navigator.of(context).push(
                MaterialPageRoute(builder: (_) => const DonateScreen()),
              );
            },
          ),
          // 修改密码（仅登录后显示）
          if (auth.isAuthenticated)
            ListTile(
              leading: const Icon(Icons.lock),
              title: const Text('修改密码'),
              onTap: () {
                Navigator.of(context).push(
                  MaterialPageRoute(builder: (_) => const ChangePasswordScreen()),
                );
              },
            ),
          // 意见反馈
          ListTile(
            leading: const Icon(Icons.feedback),
            title: const Text('意见反馈'),
            onTap: () {
              if (auth.isAuthenticated && auth.user?.email != null) {
                Navigator.of(context).push(
                  MaterialPageRoute(
                    builder: (_) => FeedbackScreen(userEmail: auth.user!.email!),
                  ),
                );
              }
            },
          ),
          // 同步数据到云端（仅登录后显示）
          if (auth.isAuthenticated)
            ListTile(
              leading: const Icon(Icons.cloud_upload, color: Colors.blue),
              title: const Text('本地数据同步到云端'),
              onTap: () {
                showDialog(
                  context: context,
                  builder: (context) => AlertDialog(
                    title: const Text('确认同步'),
                    content: const Text('确定要将本地所有数据同步到云端吗？（会覆盖云端历史备份）'),
                    actions: [
                      TextButton(
                        onPressed: () => Navigator.of(context).pop(),
                        child: const Text('取消'),
                      ),
                      TextButton(
                        onPressed: () {
                          Navigator.of(context).pop();
                          _uploadDataToCloud(context);
                        },
                        child: const Text('确定'),
                      ),
                    ],
                  ),
                );
              },
            ),
          // 新增：从云端恢复数据到本地（仅登录后显示）
          if (auth.isAuthenticated)
            ListTile(
              leading: const Icon(Icons.cloud_download, color: Colors.blue),
              title: const Text('从云端恢复数据到本地'),
              onTap: () {
                showDialog(
                  context: context,
                  builder: (context) => AlertDialog(
                    title: const Text('确认恢复'),
                    content: const Text('确定要用云端数据覆盖本地所有数据吗？（本地数据将被清空）'),
                    actions: [
                      TextButton(
                        onPressed: () => Navigator.of(context).pop(),
                        child: const Text('取消'),
                      ),
                      TextButton(
                        onPressed: () {
                          Navigator.of(context).pop();
                          _downloadDataFromCloud(context);
                        },
                        child: const Text('确定'),
                      ),
                    ],
                  ),
                );
              },
            ),
          // 登录/退出登录
          ListTile(
            leading: Icon(auth.isAuthenticated ? Icons.logout : Icons.login),
            title: Text(auth.isAuthenticated ? '退出登录' : '去登录'),
            onTap: () async {
              if (auth.isAuthenticated) {
                await auth.logout();
                if (context.mounted) {
                  Navigator.of(context).pushReplacement(
                    MaterialPageRoute(builder: (_) => const LoginScreen()),
                  );
                }
              } else {
                Navigator.of(context).push(
                  MaterialPageRoute(builder: (_) => const LoginScreen()),
                );
              }
            },
          ),
          const Spacer(),
          Center(child: Text('版本号：', style: TextStyle(color: Colors.grey))),
          Center(child: Text(appVersion, style: const TextStyle(color: Colors.grey))),
          const SizedBox(height: 16),
        ],
      ),
    );
  }

  Widget _buildProfileItem(IconData icon, String title, String value) {
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 10),
      child: Row(
        children: [
          Icon(icon, color: Colors.blue),
          const SizedBox(width: 20),
          Text(title, style: const TextStyle(fontSize: 16)),
          const Spacer(),
          Text(value, style: const TextStyle(fontSize: 16, color: Colors.grey)),
          const Icon(Icons.chevron_right, color: Colors.grey),
        ],
      ),
    );
  }

  // 新增：上传本地数据到云端
  Future<void> _uploadDataToCloud(BuildContext context) async {
    try {
      final isar = Provider.of<Isar>(context, listen: false);
      final vehicleRepo = LocalVehicleRepository(isar);
      final componentRepo = LocalComponentRepository(isar);
      final recordRepo = LocalRecordRepository(isar);
      final vehicles = await vehicleRepo.getAllVehicles();
      final components = await componentRepo.getAllComponents();
      final records = await recordRepo.getMaintenanceRecords();
      final backupData = {
        'vehicles': vehicles.map((v) => v.toJson()).toList(),
        'maintenanceComponents': components.map((c) => c.toJson()).toList(),
        'maintenanceRecords': records.map((r) => r.toJson()).toList(),
      };
      final jsonString = jsonEncode(backupData);
      final jsonBytes = utf8.encode(jsonString);
      final token = Provider.of<AuthProvider>(context, listen: false).token;
      debugPrint('追龙追龙 上传参数:');
      debugPrint('追龙追龙 token: $token');
      debugPrint('追龙追龙 api: \'${AppConfig.apiBaseUrl}/api/data-backup/upload\'');
      debugPrint('追龙追龙 backupData: $backupData');
      final request = http.MultipartRequest(
        'POST',
        Uri.parse('${AppConfig.apiBaseUrl}/api/data-backup/upload'),
      );
      request.headers['Authorization'] = 'Bearer $token';
      request.files.add(
        http.MultipartFile.fromBytes(
          'file',
          jsonBytes,
          filename: 'user_data.json',
          contentType: MediaType('application', 'json'),
        ),
      );
      debugPrint('追龙追龙 request.headers: ${request.headers}');
      debugPrint('追龙追龙 request.files: ${request.files}');
      final response = await request.send();
      debugPrint('追龙追龙 上传响应 status: ${response.statusCode}');
      if (response.statusCode == 200 || response.statusCode == 201) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('数据同步到云端成功')),
        );
      } else if (response.statusCode == 401 || response.statusCode == 403) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('登录已失效，请重新登录')),
        );
        Future.delayed(const Duration(milliseconds: 500), () {
          Navigator.of(context).pushReplacement(
            MaterialPageRoute(builder: (_) => const LoginScreen()),
          );
        });
      } else {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('同步失败：${response.statusCode}')),
        );
      }
    } catch (e) {
      debugPrint('追龙追龙 上传异常: $e');
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('同步异常：$e')),
      );
    }
  }

  // 新增：从云端恢复数据到本地
  Future<void> _downloadDataFromCloud(BuildContext context) async {
    try {
      final token = Provider.of<AuthProvider>(context, listen: false).token;
      debugPrint('追龙追龙 下载参数:');
      debugPrint('追龙追龙 token: $token');
      debugPrint('追龙追龙 api: \'${AppConfig.apiBaseUrl}/api/data-backup/download\'');
      final response = await http.get(
        Uri.parse('${AppConfig.apiBaseUrl}/api/data-backup/download'),
        headers: {'Authorization': 'Bearer $token'},
      );
      debugPrint('追龙追龙 下载响应 status: ${response.statusCode}');
      if (response.statusCode == 200 || response.statusCode == 201) {
        final data = jsonDecode(response.body);
        debugPrint('追龙追龙 下载数据: $data');
        final isar = Provider.of<Isar>(context, listen: false);
        final vehicleRepo = LocalVehicleRepository(isar);
        final componentRepo = LocalComponentRepository(isar);
        final recordRepo = LocalRecordRepository(isar);
        await vehicleRepo.clearAll();
        await componentRepo.clearAll();
        await recordRepo.clearAll();
        for (final v in data['vehicles']) {
          await vehicleRepo.addVehicle(Vehicle.fromJson(v as Map<String, dynamic>));
        }
        for (final c in data['maintenanceComponents']) {
          await componentRepo.addComponent(MaintenanceComponent.fromJson(c as Map<String, dynamic>));
        }
        for (final r in data['maintenanceRecords']) {
          await recordRepo.addMaintenanceRecord(MaintenanceRecord.fromJson(r as Map<String, dynamic>));
        }
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('数据恢复成功')),
        );
      } else if (response.statusCode == 401 || response.statusCode == 403) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('登录已失效，请重新登录')),
        );
        Future.delayed(const Duration(milliseconds: 500), () {
          Navigator.of(context).pushReplacement(
            MaterialPageRoute(builder: (_) => const LoginScreen()),
          );
        });
      } else {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('恢复失败：${response.statusCode}')),
        );
      }
    } catch (e) {
      debugPrint('追龙追龙 下载异常: $e');
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('恢复异常：$e')),
      );
    }
  }
} 