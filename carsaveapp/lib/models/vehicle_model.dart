import 'package:isar/isar.dart'; // Add Isar import

part 'vehicle_model.g.dart'; // Add part directive

@collection
class Vehicle {
  Id id = Isar.autoIncrement;

  // final String id; // Keep original ID for reference if needed, but not indexed by Isar
  String name;
  int year;
  int mileage;
  DateTime? manufacturingDate;
  String? image;
  String? plateNumber;  // 添加车牌号字段以兼容原版本

  Vehicle({
    // required this.id, // Remove original ID from constructor if not used
    required this.name,
    required this.year,
    required this.mileage,
    this.manufacturingDate,
    this.image,
    this.plateNumber,
  });

  factory Vehicle.fromJson(Map<String, dynamic> json) {
    DateTime? parsedDate;
    if (json['manufacturingDate'] != null) {
      parsedDate = DateTime.tryParse(json['manufacturingDate']);
    }
    int yearFromJson = json['year'] ?? (parsedDate?.year ?? 0);
    return Vehicle(
      name: json['name'] ?? 'Unknown Name',
      year: yearFromJson,
      mileage: (json['mileage'] as num?)?.toInt() ?? 0,
      manufacturingDate: parsedDate,
      image: json['image'],
      plateNumber: json['plateNumber'],
    )..id = json['id'] ?? Isar.autoIncrement;
  }

  Map<String, dynamic> toJson() {
    return {
      'id': id,
      'name': name,
      'year': year,
      'mileage': mileage,
      'manufacturingDate': manufacturingDate?.toIso8601String(),
      'image': image,
      'plateNumber': plateNumber,
    };
  }

  // 创建Vehicle对象的副本并更新属性
  Vehicle copyWith({
    // String? id, // Remove original ID
    String? name,
    int? year,
    int? mileage,
    DateTime? manufacturingDate,
    String? image,
    String? plateNumber,
  }) {
    final newManufacturingDate = manufacturingDate ?? this.manufacturingDate;
    final newYear = year ?? (newManufacturingDate?.year ?? this.year);

    final result = Vehicle(
      name: name ?? this.name,
      year: newYear,
      mileage: mileage ?? this.mileage,
      manufacturingDate: newManufacturingDate,
      image: image ?? this.image,
      plateNumber: plateNumber ?? this.plateNumber,
    );
    
    // 保留原始ID
    result.id = this.id;
    
    return result;
  }
} 