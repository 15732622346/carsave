<template>
  <view v-if="isVisible" class="modal-mask">
    <view class="modal-overlay" @tap.self="closeModal">
      <view class="modal-content" @tap.stop>
        <view class="modal-header">
          <text class="modal-title">{{ isEditMode ? '编辑保养组件' : '添加保养组件' }}</text>
          <view class="close-btn" @tap="closeModal">
            <text>×</text>
          </view>
        </view>
      
      <view class="modal-body">
        <!-- 组件名称 -->
        <view class="form-group">
          <text class="form-label">组件名称</text>
          <input 
            class="form-input"
            v-model="formData.name"
            placeholder="请输入组件名称"
            maxlength="50"
          />
        </view>

        <!-- 选择车辆 -->
        <view class="form-group">
          <text class="form-label">选择车辆</text>
          <picker 
            mode="selector" 
            :range="vehicleOptions" 
            range-key="name"
            :value="selectedVehicleIndex"
            @change="onVehicleChange"
            :disabled="isEditMode"
          >
            <view class="picker-display" :class="{ disabled: isEditMode }">
              <text>{{ selectedVehicleName || '请选择车辆' }}</text>
              <text class="picker-arrow">▼</text>
            </view>
          </picker>
        </view>

        <!-- 保养类型 -->
        <view class="form-group">
          <text class="form-label">保养类型</text>
          <picker 
            mode="selector" 
            :range="maintenanceTypeOptions" 
            range-key="label"
            :value="selectedMaintenanceTypeIndex"
            @change="onMaintenanceTypeChange"
            :disabled="isEditMode"
          >
            <view class="picker-display" :class="{ disabled: isEditMode }">
              <text>{{ selectedMaintenanceTypeLabel || '请选择保养类型' }}</text>
              <text class="picker-arrow">▼</text>
            </view>
          </picker>
        </view>

        <!-- 保养周期 -->
        <view class="form-group">
          <text class="form-label">{{ intervalLabel }}</text>
          <input 
            class="form-input"
            type="number"
            v-model="formData.maintenanceInterval"
            :placeholder="`请输入${intervalLabel}`"
          />
        </view>

        <!-- 目标里程（按里程保养时显示） -->
        <view v-if="formData.maintenanceType === 'mileage'" class="form-group">
          <text class="form-label">目标里程（可选）</text>
          <input 
            class="form-input"
            type="number"
            v-model="formData.targetMileage"
            placeholder="请输入目标里程"
          />
        </view>

        <!-- 目标日期（按日期保养时显示） -->
        <view v-if="formData.maintenanceType === 'date'" class="form-group">
          <text class="form-label">目标日期（可选）</text>
          <picker 
            mode="date" 
            :value="formData.targetDate"
            @change="onTargetDateChange"
          >
            <view class="picker-display">
              <text>{{ formData.targetDate || '请选择目标日期' }}</text>
              <text class="picker-arrow">▼</text>
            </view>
          </picker>
        </view>

        <!-- 错误提示 -->
        <view v-if="error" class="error-message">
          <text>{{ error }}</text>
        </view>
      </view>

      <view class="modal-footer">
        <view class="btn-cancel" @tap="closeModal">
          <text>取消</text>
        </view>
        <view class="btn-submit" @tap="submitForm">
          <text>{{ isEditMode ? '更新' : '添加' }}</text>
        </view>
      </view>
    </view>
  </view>
</view>
</template>

<script setup lang="ts">
import { ref, reactive, computed, watch, defineProps, defineEmits } from 'vue'
import type { Vehicle } from '@/utils/vehicleService'

// 保养类型选项
const maintenanceTypeOptions = [
  { value: 'mileage', label: '按里程' },
  { value: 'date', label: '按日期' }
]

// Props
const props = defineProps<{
  isVisible: boolean
  initialData?: any
  vehicles: Vehicle[]
}>()

// Emits
const emit = defineEmits<{
  close: []
  save: [data: any]
}>()

// 表单数据
const formData = reactive({
  name: '',
  vehicleId: '',
  maintenanceType: 'mileage',
  maintenanceInterval: '',
  targetMileage: '',
  targetDate: ''
})

// 错误信息
const error = ref('')

// 选择器相关状态
const selectedVehicleIndex = ref(0)
const selectedMaintenanceTypeIndex = ref(0)

// 计算属性
const isEditMode = computed(() => !!props.initialData)

const vehicleOptions = computed(() => props.vehicles || [])

const selectedVehicleName = computed(() => {
  const vehicle = vehicleOptions.value[selectedVehicleIndex.value]
  return vehicle?.name || ''
})

const selectedMaintenanceTypeLabel = computed(() => {
  const type = maintenanceTypeOptions[selectedMaintenanceTypeIndex.value]
  return type?.label || ''
})

const intervalLabel = computed(() => {
  return formData.maintenanceType === 'mileage' ? '保养周期（公里）' : '保养周期（天）'
})

// 监听初始数据变化
watch(() => props.initialData, (newData) => {
  if (newData) {
    // 编辑模式，填充表单数据
    formData.name = newData.name || ''
    formData.vehicleId = newData.vehicle_id || ''
    formData.maintenanceType = newData.maintenance_type || 'mileage'
    formData.maintenanceInterval = newData.maintenance_value?.toString() || ''
    formData.targetMileage = newData.target_maintenance_mileage?.toString() || ''
    formData.targetDate = newData.target_maintenance_date ? 
      newData.target_maintenance_date.split('T')[0] : ''
    
    // 设置选择器索引
    const vehicleIndex = vehicleOptions.value.findIndex(v => v.id === newData.vehicle_id)
    selectedVehicleIndex.value = vehicleIndex >= 0 ? vehicleIndex : 0
    
    const typeIndex = maintenanceTypeOptions.findIndex(t => t.value === newData.maintenance_type)
    selectedMaintenanceTypeIndex.value = typeIndex >= 0 ? typeIndex : 0
    
    error.value = ''
  } else {
    // 新增模式，重置表单
    Object.assign(formData, {
      name: '',
      vehicleId: '',
      maintenanceType: 'mileage',
      maintenanceInterval: '',
      targetMileage: '',
      targetDate: ''
    })
    selectedVehicleIndex.value = 0
    selectedMaintenanceTypeIndex.value = 0
    error.value = ''
  }
}, { immediate: true })

// 车辆选择变化
const onVehicleChange = (e: any) => {
  const index = e.detail.value
  selectedVehicleIndex.value = index
  const selectedVehicle = vehicleOptions.value[index]
  if (selectedVehicle) {
    formData.vehicleId = selectedVehicle.id.toString()
  }
}

// 保养类型选择变化
const onMaintenanceTypeChange = (e: any) => {
  const index = e.detail.value
  selectedMaintenanceTypeIndex.value = index
  const selectedType = maintenanceTypeOptions[index]
  if (selectedType) {
    formData.maintenanceType = selectedType.value
    // 切换类型时清空相关字段
    formData.targetMileage = ''
    formData.targetDate = ''
  }
}

// 目标日期选择变化
const onTargetDateChange = (e: any) => {
  formData.targetDate = e.detail.value
}

// 关闭模态框
const closeModal = () => {
  emit('close')
}

// 提交表单
const submitForm = () => {
  error.value = ''

  // 表单验证
  if (!formData.name.trim() || formData.name.trim().length < 2) {
    error.value = '组件名称至少需要2个字符'
    return
  }
  
  if (!formData.vehicleId) {
    error.value = '请选择车辆'
    return
  }
  
  if (!formData.maintenanceInterval || Number(formData.maintenanceInterval) <= 0) {
    error.value = '请输入有效的保养周期'
    return
  }

  // 构建提交数据
  const dataToSave = {
    name: formData.name.trim(),
    vehicleId: Number(formData.vehicleId),
    maintenanceType: formData.maintenanceType,
    maintenanceInterval: Number(formData.maintenanceInterval),
    targetMileage: formData.targetMileage ? Number(formData.targetMileage) : null,
    targetDate: formData.targetDate || null
  }

  console.log('提交保养组件数据:', dataToSave)
  emit('save', dataToSave)
}
</script>

<style scoped>
.modal-mask {
  position: fixed;
  top: 0;
  left: 0;
  width: 100vw;
  height: 100vh;
  z-index: 9999;
}

.modal-overlay {
  width: 100%;
  height: 100%;
  background-color: rgba(0, 0, 0, 0.6);
  display: flex;
  justify-content: center;
  align-items: center;
}

.modal-content {
  background-color: #ffffff;
  border-radius: 24rpx;
  width: 90%;
  max-width: 600rpx;
  max-height: 80vh;
  display: flex;
  flex-direction: column;
  box-shadow: 0 8rpx 32rpx rgba(0, 0, 0, 0.3);
  margin: auto;
}

.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 32rpx 32rpx 0 32rpx;
  border-bottom: 1rpx solid #f0f0f0;
  padding-bottom: 24rpx;
  margin-bottom: 32rpx;
}

.modal-title {
  font-size: 36rpx;
  font-weight: bold;
  color: #333;
}

.close-btn {
  width: 48rpx;
  height: 48rpx;
  display: flex;
  justify-content: center;
  align-items: center;
  border-radius: 24rpx;
  background-color: #f5f5f5;
  color: #666;
  font-size: 32rpx;
}

.modal-body {
  flex: 1;
  padding: 0 32rpx;
  overflow-y: auto;
}

.form-group {
  margin-bottom: 32rpx;
}

.form-label {
  display: block;
  font-size: 28rpx;
  color: #333;
  margin-bottom: 16rpx;
  font-weight: 500;
}

.form-input {
  width: 100%;
  padding: 24rpx;
  border: 2rpx solid #e0e0e0;
  border-radius: 12rpx;
  font-size: 28rpx;
  background-color: #fafafa;
  box-sizing: border-box;
}

.form-input:focus {
  border-color: #007aff;
  background-color: #ffffff;
}

.picker-display {
  width: 100%;
  padding: 24rpx;
  border: 2rpx solid #e0e0e0;
  border-radius: 12rpx;
  font-size: 28rpx;
  background-color: #fafafa;
  display: flex;
  justify-content: space-between;
  align-items: center;
  box-sizing: border-box;
}

.picker-display.disabled {
  background-color: #f0f0f0;
  color: #999;
}

.picker-arrow {
  color: #666;
  font-size: 24rpx;
}

.error-message {
  background-color: #fee;
  border: 1rpx solid #fcc;
  border-radius: 8rpx;
  padding: 16rpx;
  margin-top: 16rpx;
}

.error-message text {
  color: #c33;
  font-size: 24rpx;
}

.modal-footer {
  display: flex;
  padding: 32rpx;
  gap: 24rpx;
  border-top: 1rpx solid #f0f0f0;
}

.btn-cancel,
.btn-submit {
  flex: 1;
  padding: 24rpx;
  border-radius: 12rpx;
  text-align: center;
  font-size: 28rpx;
}

.btn-cancel {
  background-color: #f5f5f5;
  color: #666;
}

.btn-submit {
  background-color: #007aff;
  color: #ffffff;
}
</style> 