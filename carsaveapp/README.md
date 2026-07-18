# myapp

A new Flutter project.

## Getting Started

This project is a starting point for a Flutter application.

A few resources to get you started if this is your first Flutter project:

- [Lab: Write your first Flutter app](https://docs.flutter.dev/get-started/codelab)
- [Cookbook: Useful Flutter samples](https://docs.flutter.dev/cookbook)

For help getting started with Flutter development, view the
[online documentation](https://docs.flutter.dev/), which offers tutorials,
samples, guidance on mobile development, and a full API reference.

## 本地数据同步/恢复功能实现说明

### 1. 本地数据同步到云端（上传）
- 从本地 Isar 数据库获取所有车辆、保养项目、保养记录。
- 组装为如下 JSON 结构：
  ```json
  {
    "vehicles": [ ... ],
    "maintenanceComponents": [ ... ],
    "maintenanceRecords": [ ... ]
  }
  ```
- 使用 `jsonEncode` 转为字符串，再转为字节流。
- 通过 `multipart/form-data`，字段名为 `file`，文件名如 `user_data.json`，POST 到 `/api/data-backup/upload`，需带 JWT token。

#### 伪代码
```dart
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
final response = await request.send();
```

### 2. 从云端恢复到本地（下载）
- GET `/api/data-backup/download`，需带 JWT token。
- 解析 JSON。
- 清空车辆、保养项目、保养记录表。
- 遍历 JSON，逐条插入本地数据库。

#### 伪代码
```dart
final response = await http.get(
  Uri.parse('${AppConfig.apiBaseUrl}/api/data-backup/download'),
  headers: {'Authorization': 'Bearer $token'},
);
if (response.statusCode == 200) {
  final data = jsonDecode(response.body);

  await vehicleRepo.clearAll();
  await componentRepo.clearAll();
  await recordRepo.clearAll();

  for (final v in data['vehicles']) {
    await vehicleRepo.addVehicle(Vehicle.fromJson(v));
  }
  for (final c in data['maintenanceComponents']) {
    await componentRepo.addComponent(MaintenanceComponent.fromJson(c));
  }
  for (final r in data['maintenanceRecords']) {
    await recordRepo.addMaintenanceRecord(MaintenanceRecord.fromJson(r));
  }
  showToast('数据恢复成功');
}
```

### 3. UI集成建议
- "我的"页面（profile_screen.dart）：
  - "本地数据同步到云端"按钮：调用上传逻辑
  - "从云端恢复数据到本地"按钮：调用下载+恢复逻辑
  - 操作前后有 loading/loading消失和结果提示

### 4. 其它注意事项
- API地址、token等统一通过配置文件管理，严禁写死。
- 上传/下载前建议弹窗确认，避免误操作。
- 恢复前务必清空本地所有相关表，防止数据冲突。
- 错误处理要友好，次数超限、未登录等情况要有明确提示。
