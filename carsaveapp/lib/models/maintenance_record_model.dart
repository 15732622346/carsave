import 'package:intl/intl.dart';
import 'package:isar/isar.dart';

part 'maintenance_record_model.g.dart'; // Isar code generation

@collection
class MaintenanceRecord {
  Id id = Isar.autoIncrement;

  // Keep original fields, ensure types match Isar needs
  String vehicleName;
  String componentId; // Might change to IsarLink later if needed
  String componentName;
  DateTime maintenanceDate;
  double? mileageAtMaintenance;
  String? notes;

  // Add indexes for potential queries
  @Index() // Update Index annotation for Isar v4
  String get vehicleIndex => vehicleName;

  @Index() // Update Index annotation for Isar v4
  String get componentIdIndex => componentId;

  // Constructor without ID
  MaintenanceRecord({
    // required this.id, // Removed
    required this.vehicleName,
    required this.componentId,
    required this.componentName,
    required this.maintenanceDate,
    this.mileageAtMaintenance,
    this.notes,
  });

  factory MaintenanceRecord.fromJson(Map<String, dynamic> json) {
    return MaintenanceRecord(
      vehicleName: json['vehicleName'] ?? '',
      componentId: json['componentId'] ?? '',
      componentName: json['componentName'] ?? '',
      maintenanceDate: json['maintenanceDate'] != null ? DateTime.parse(json['maintenanceDate']) : DateTime.now(),
      mileageAtMaintenance: (json['mileageAtMaintenance'] as num?)?.toDouble(),
      notes: json['notes'],
    )..id = json['id'] ?? Isar.autoIncrement;
  }

  Map<String, dynamic> toJson() {
    return {
      'id': id,
      'vehicleName': vehicleName,
      'componentId': componentId,
      'componentName': componentName,
      'maintenanceDate': maintenanceDate.toIso8601String(),
      'mileageAtMaintenance': mileageAtMaintenance,
      'notes': notes,
    };
  }

  // Keep formattedDate helper
  String get formattedDate {
    return DateFormat('yyyy-MM-dd').format(maintenanceDate);
  }
} 