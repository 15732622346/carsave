<template>
  <view v-if="isVisible" class="modal-overlay" @tap="onOverlayTap">
    <view class="modal-content">
      <view class="modal-header">
        <text class="modal-title">{{ isEditMode ? '编辑保养组件' : '添加保养组件' }}</text>
        <view class="close-btn" @tap="closeModal">
          <text class="close-icon">✕</text>
        </view>
      </view>
      
      <view class="form-container">
        <view class="form-group">
          <text class="form-label">组件名称</text>
          <view class="input-wrapper">
            <input
              class="form-input"
              type="text"
              v-model="formData.name"
              placeholder="请输入组件名称，如：机油、空气滤芯"
              maxlength="50"
            />
          </view>
        </view>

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
            <view class="picker-wrapper" :class="{ disabled: isEditMode }">
              <text class="picker-text" :class="{ placeholder: !selectedVehicle }">
                {{ selectedVehicle ? selectedVehicle.name : '请选择车辆' }}
              </text>
              <text class="picker-arrow">›</text>
            </view>
          </picker>
        </view>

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
            <view class="picker-wrapper" :class="{ disabled: isEditMode }">
              <text class="picker-text">
                {{ selectedMaintenanceType ? selectedMaintenanceType.label : '请选择保养类型' }}
              </text>
              <text class="picker-arrow">›</text>
            </view>
          </picker>
        </view>

        <view class="form-group">
          <text class="form-label">{{ intervalLabel }}</text>
          <view class="input-wrapper">
            <input
              class="form-input"
              type="number"
              v-model="formData.maintenanceInterval"
              :placeholder="intervalPlaceholder"
            />
            <text class="input-unit">{{ formData.maintenanceType === 'mileage' ? '公里' : '天' }}</text>
          </view>
        </view>

        <view v-if="formData.maintenanceType === 'mileage'" class="form-group">
          <text class="form-label">目标里程 <text class="optional">(可选)</text></text>
          <view class="input-wrapper">
            <input
              class="form-input"
              type="number"
              v-model="formData.targetMileage"
              placeholder="请输入目标里程"
            />
            <text class="input-unit">公里</text>
          </view>
        </view>

        <view v-if="formData.maintenanceType === 'date'" class="form-group">
          <text class="form-label">目标日期 <text class="optional">(可选)</text></text>
          <picker
            mode="date"
            :value="formData.targetDate"
            @change="onTargetDateChange"
          >
            <view class="picker-wrapper">
              <text class="picker-text" :class="{ placeholder: !formData.targetDate }">
                {{ formData.targetDate || '请选择目标日期' }}
              </text>
              <text class="picker-arrow">›</text>
            </view>
          </picker>
        </view>

        <view v-if="error" class="error-message">
          <text class="error-icon">⚠</text>
          <text class="error-text">{{ error }}</text>
        </view>

        <view class="modal-actions">
          <button class="btn btn-cancel" @tap="closeModal">取消</button>
          <button class="btn btn-submit" @tap="submitForm">
            {{ isEditMode ? '更新' : '添加' }}
          </button>
        </view>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref, reactive, computed, watch } from 'vue'
import { getVehicles, type Vehicle } from '@/utils/storage'

interface Props {
  isVisible: boolean
  initialData?: any
}

interface Emits {
  (e: 'close'): void
  (e: 'save', data: any): void
}

const props = withDefaults(defineProps<Props>(), {
  isVisible: false,
  initialData: null
})

const emit = defineEmits<Emits>()

const vehicleOptions = ref<Vehicle[]>([])
const selectedVehicleIndex = ref(-1)
const selectedVehicle = ref<Vehicle | null>(null)

const maintenanceTypeOptions = [
  { value: 'mileage', label: '按里程' },
  { value: 'date', label: '按日期' }
]
const selectedMaintenanceTypeIndex = ref(0)
const selectedMaintenanceType = ref(maintenanceTypeOptions[0])

const formData = reactive({
  name: '',
  vehicleId: '',
  maintenanceType: 'mileage',
  maintenanceInterval: null,
  targetMileage: null,
  targetDate: null
})

const error = ref('')

const isEditMode = computed(() => !!props.initialData)

const intervalLabel = computed(() => {
  return formData.maintenanceType === 'mileage'   
    ? '保养周期 (公里)'
    : '保养周期 (天)'
})

const intervalPlaceholder = computed(() => {
  return formData.maintenanceType === 'mileage'
    ? '请输入保养周期公里数'
    : '请输入保养周期天数'
})

// 加载车辆数据
const loadVehicles = async () => {
  try {
    const vehicles = await getVehicles()
    vehicleOptions.value = vehicles
  } catch (e) {
    console.error('加载车辆数据失败:', e)
    vehicleOptions.value = []
  }
}

// 车辆选择器变化
const onVehicleChange = (e: any) => {
  const index = e.detail.value
  selectedVehicleIndex.value = index
  selectedVehicle.value = vehicleOptions.value[index]
  formData.vehicleId = selectedVehicle.value && selectedVehicle.value.id ? selectedVehicle.value.id.toString() : ''
}

// 保养类型选择器变化
const onMaintenanceTypeChange = (e: any) => {
  const index = e.detail.value
  selectedMaintenanceTypeIndex.value = index
  selectedMaintenanceType.value = maintenanceTypeOptions[index]
  formData.maintenanceType = selectedMaintenanceType.value.value
}

// 目标日期选择器变化
const onTargetDateChange = (e: any) => {
  formData.targetDate = e.detail.value
}

// 监听初始数据变化
watch(
  () => props.initialData,
  (newData) => {
    if (newData) {
      // 编辑模式：填充表单数据
      formData.name = newData.name || ''
      formData.vehicleId = newData.vehicle_id || ''
      formData.maintenanceType = newData.maintenance_type || 'mileage'
      formData.maintenanceInterval = newData.maintenance_value ? newData.maintenance_value.toString() : ''
      formData.targetMileage = newData.target_maintenance_mileage ? newData.target_maintenance_mileage.toString() : ''
      formData.targetDate = newData.target_maintenance_date 
        ? newData.target_maintenance_date.split('T')[0] 
        : null
      
      // 设置车辆选择器
      const vehicleIndex = vehicleOptions.value.findIndex(v => v.id.toString() === formData.vehicleId.toString())
      if (vehicleIndex >= 0) {
        selectedVehicleIndex.value = vehicleIndex
        selectedVehicle.value = vehicleOptions.value[vehicleIndex]
      }
      
      // 设置保养类型选择器
      const typeIndex = maintenanceTypeOptions.findIndex(t => t.value === formData.maintenanceType)
      if (typeIndex >= 0) {
        selectedMaintenanceTypeIndex.value = typeIndex
        selectedMaintenanceType.value = maintenanceTypeOptions[typeIndex]
      }
      
      error.value = ''
    } else {
      // 新增模式：重置表单
      Object.assign(formData, {
        name: '',
        vehicleId: '',
        maintenanceType: 'mileage',
        maintenanceInterval: null,
        targetMileage: null,
        targetDate: null
      })
      selectedVehicleIndex.value = -1
      selectedVehicle.value = null
      selectedMaintenanceTypeIndex.value = 0
      selectedMaintenanceType.value = maintenanceTypeOptions[0]
      error.value = ''
    }
  },
  { immediate: true }
)

// 监听模态框显示状态
watch(
  () => props.isVisible,
  (visible) => {
    if (visible) {
      loadVehicles()
    }
  }
)

const onOverlayTap = (e: any) => {
  // 只有点击遮罩层时才关闭
  if (e.target === e.currentTarget) {
    closeModal()
  }
}

const closeModal = () => {
  emit('close')
}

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
  
  if (!formData.maintenanceInterval || formData.maintenanceInterval <= 0) {
    error.value = '请输入有效的保养周期'
    return
  }
  
  // 准备提交数据
  const dataToSave = {
    ...formData,
    maintenanceInterval: Number(formData.maintenanceInterval),
    targetMileage: formData.targetMileage ? Number(formData.targetMileage) : null
  }
  
  console.log('提交保养组件数据:', dataToSave)
  emit('save', dataToSave)
}
</script>

<style>
.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background-color: rgba(0, 0, 0, 0.6);
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 1000;
  backdrop-filter: blur(4rpx);
}

.modal-content {
  background-color: white;
  border-radius: 28rpx;
  width: 92%;
  max-width: 760rpx;
  max-height: 85%;
  overflow: hidden;
  box-shadow: 0 12rpx 48rpx rgba(0,0,0,0.12);
}

.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 48rpx 48rpx 32rpx;
  border-bottom: 1rpx solid #f0f0f0;
}

.modal-title {
  font-size: 36rpx;
  font-weight: 600;
  color: #1a1a1a;
}

.close-btn {
  width: 64rpx;
  height: 64rpx;
  display: flex;
  justify-content: center;
  align-items: center;
  background-color: #f8f8f8;
  border-radius: 50%;
  transition: all 0.2s ease;
}

.close-btn:active {
  background-color: #e8e8e8;
  transform: scale(0.95);
}

.close-icon {
  font-size: 28rpx;
  color: #666;
  font-weight: 500;
}

.form-container {
  padding: 32rpx 48rpx 48rpx;
  max-height: 70vh;
  overflow-y: auto;
}

.form-group {
  margin-bottom: 32rpx;
}

.form-label {
  display: block;
  margin-bottom: 20rpx;
  font-size: 30rpx;
  color: #333;
  font-weight: 500;
}

.optional {
  font-size: 24rpx;
  color: #999;
  font-weight: 400;
}

.input-wrapper {
  position: relative;
  display: flex;
  align-items: center;
}

.form-input {
  flex: 1;
  height: 80rpx;
  line-height: 80rpx;
  padding: 0 24rpx;
  border: 2rpx solid #e8e8e8;
  border-radius: 12rpx;
  font-size: 28rpx;
  background-color: #fafafa;
  color: #333;
  transition: all 0.3s ease;
  box-sizing: border-box;
  outline: none;
  vertical-align: middle;
  display: block;
}

.form-input:focus {
  border-color: #007aff;
  background-color: #fff;
  box-shadow: 0 0 8rpx #007aff33;
}

.input-unit {
  position: absolute;
  right: 18rpx;
  top: 50%;
  transform: translateY(-50%);
  font-size: 24rpx;
  color: #bbb;
  pointer-events: none;
}

.picker-wrapper {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 28rpx 32rpx;
  border: 2rpx solid #e8e8e8;
  border-radius: 16rpx;
  background-color: #fafafa;
  transition: all 0.3s ease;
}

.picker-wrapper:active {
  background-color: #f0f0f0;
  transform: scale(0.998);
}

.picker-wrapper.disabled {
  background-color: #f5f5f5;
  border-color: #ddd;
}

.picker-text {
  font-size: 30rpx;
  color: #333;
}

.picker-text.placeholder {
  color: #999;
  font-size: 28rpx;
}

.picker-arrow {
  position: absolute;
  right: 18rpx;
  top: 50%;
  transform: translateY(-50%);
  font-size: 28rpx;
  color: #ccc;
  pointer-events: none;
}

.picker-disabled .picker-arrow {
  color: #eee;
}

.error-message {
  display: flex;
  align-items: center;
  padding: 24rpx 32rpx;
  background-color: #fff5f5;
  border: 1rpx solid #fecaca;
  border-radius: 16rpx;
  margin-bottom: 32rpx;
}

.error-icon {
  font-size: 28rpx;
  color: #ef4444;
  margin-right: 16rpx;
}

.error-text {
  font-size: 26rpx;
  color: #dc2626;
  flex: 1;
}

.modal-actions {
  display: flex;
  gap: 24rpx;
  margin-top: 40rpx;
}

.btn-row {
  display: flex;
  gap: 20rpx;
  margin-top: 12rpx;
}

.btn {
  flex: 1;
  padding: 0;
  border-radius: 10rpx;
  border: none;
  font-size: 28rpx;
  font-weight: 500;
  text-align: center;
  transition: all 0.2s cubic-bezier(.4,0,.2,1);
  cursor: pointer;
  height: 72rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 4rpx 12rpx #007aff22;
  will-change: transform;
}

.btn:active {
  transform: scale(0.97);
}

.btn-cancel {
  background: #f6f6f6;
  color: #666;
  box-shadow: none;
}

.btn-primary {
  background: linear-gradient(90deg, #2196f3 0%, #007aff 100%);
  color: #fff;
}

.error-tip {
  margin-top: 8rpx;
  color: #e74c3c;
  font-size: 24rpx;
  display: flex;
  align-items: center;
  gap: 8rpx;
}
</style> 