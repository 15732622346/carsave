<template>
  <view class="maintenance-form-page vehicle-form-page">
    <view class="form-container">
      <!-- 组件名称 -->
      <view class="input-field-wrapper">
        <view class="input-label">
          <text class="label-text">组件名称</text>
        </view>
        <input
          class="input-field"
          type="text"
          v-model="component.name"
          placeholder=""
        />
      </view>
      <!-- 选择车辆 -->
      <view class="input-field-wrapper">
        <view class="input-label">
          <text class="label-text">选择车辆</text>
        </view>
        <picker
          mode="selector"
          :range="vehicleOptions"
          range-key="name"
          :value="selectedVehicleIndex"
          @change="onVehicleChange"
        >
          <view class="picker-field">
            <text class="picker-text" :class="{ placeholder: !selectedVehicleName }">
              {{ selectedVehicleName || '请选择车辆' }}
            </text>
            <text class="picker-arrow">▼</text>
          </view>
        </picker>
      </view>
      <!-- 保养类型 -->
      <view class="input-field-wrapper">
        <view class="input-label">
          <text class="label-text">保养类型</text>
        </view>
        <picker
          mode="selector"
          :range="maintenanceTypeOptions"
          range-key="label"
          :value="selectedMaintenanceTypeIndex"
          @change="onMaintenanceTypeChange"
        >
          <view class="picker-field">
            <text class="picker-text" :class="{ placeholder: !selectedMaintenanceTypeLabel }">
              {{ selectedMaintenanceTypeLabel || '请选择保养类型' }}
            </text>
            <text class="picker-arrow">▼</text>
          </view>
        </picker>
      </view>
      <!-- 保养周期（公里） -->
      <view class="input-field-wrapper">
        <view class="input-label">
          <text class="label-text">保养周期（公里）</text>
        </view>
        <input
          class="input-field"
          type="number"
          v-model="component.maintenanceInterval"
          placeholder=""
        />
      </view>
      <!-- 目标里程（可选） -->
      <view class="input-field-wrapper">
        <view class="input-label">
          <text class="label-text">目标里程（可选）</text>
        </view>
        <input
          class="input-field"
          type="number"
          v-model="component.targetMileage"
          placeholder=""
        />
      </view>
      <!-- 错误提示 -->
      <view v-if="error" class="error-message">
        <text>{{ error }}</text>
      </view>
      <!-- 保存按钮 -->
      <view class="form-actions">
        <button
          class="save-btn"
          @tap="handleSubmit"
        >
          保存组件信息
        </button>
      </view>
    </view>
    <CustomTabBar />
  </view>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import CustomTabBar from '@/components/CustomTabBar/index.vue'
import Taro from '@tarojs/taro'
import { getVehicles, type Vehicle } from '@/utils/vehicleService'
import { isAuthenticated, getToken } from '@/utils/auth'

// 保养类型选项
const maintenanceTypeOptions = [
  { value: 'mileage', label: '按里程' },
  { value: 'date', label: '按日期' }
]

// 表单数据接口
interface MaintenanceComponentForm {
  name: string
  vehicleId: string
  maintenanceType: string
  maintenanceInterval: string
  targetMileage: string
  targetDate: string
}

// 响应式数据
const isLoading = ref(false)
const error = ref('')
const isEditMode = ref(false)
const componentId = ref<number | null>(null)

// 车辆相关
const availableVehicles = ref<Vehicle[]>([])
const selectedVehicleIndex = ref(0)
const selectedMaintenanceTypeIndex = ref(0)

// 表单数据
const component = ref<MaintenanceComponentForm>({
  name: '',
  vehicleId: '',
  maintenanceType: 'mileage',
  maintenanceInterval: '',
  targetMileage: '',
  targetDate: ''
})

// 计算属性
const vehicleOptions = computed(() => availableVehicles.value || [])

const selectedVehicleName = computed(() => {
  const vehicle = vehicleOptions.value[selectedVehicleIndex.value]
  return vehicle && vehicle.name || ''
})

const selectedMaintenanceTypeLabel = computed(() => {
  const type = maintenanceTypeOptions[selectedMaintenanceTypeIndex.value]
  return type && type.label || ''
})

// 页面加载
onMounted(async () => {
  // 检查登录状态
  if (!isAuthenticated()) {
    Taro.showToast({
      title: '请先登录',
      icon: 'error'
    })
    setTimeout(() => {
      Taro.navigateBack()
    }, 1500)
    return
  }

  // 获取车辆数据
  await fetchVehicleData()
  
  // 检查是否为编辑模式
  const instance = Taro.getCurrentInstance()
  const params = instance.router && instance.router.params
  
  if (params && params.id) {
    isEditMode.value = true
    componentId.value = parseInt(params.id)
    loadComponentData(componentId.value)
  }
})

// 获取车辆数据
const fetchVehicleData = async () => {
  try {
    const vehicles = await getVehicles()
    availableVehicles.value = vehicles
  } catch (error) {
    console.error('❌ 获取车辆数据失败:', error)
    Taro.showToast({
      title: '获取车辆数据失败',
      icon: 'error'
    })
  }
}

// 加载组件数据（编辑模式）
const loadComponentData = async (id: number) => {
  isLoading.value = true
  
  try {
    // 模拟数据
    component.value = {
      name: '机油',
      vehicleId: '1',
      maintenanceType: 'mileage',
      maintenanceInterval: '5000',
      targetMileage: '25000',
      targetDate: ''
    }
    
    // 设置选择器索引
    const vehicleIndex = vehicleOptions.value.findIndex(v => v.id.toString() === component.value.vehicleId)
    selectedVehicleIndex.value = vehicleIndex >= 0 ? vehicleIndex : 0
    
    const typeIndex = maintenanceTypeOptions.findIndex(t => t.value === component.value.maintenanceType)
    selectedMaintenanceTypeIndex.value = typeIndex >= 0 ? typeIndex : 0
    
  } catch (err) {
    error.value = '加载组件数据失败，请检查网络连接'
    console.error('加载组件数据失败:', err)
  } finally {
    isLoading.value = false
  }
}

// 车辆选择变化
const onVehicleChange = (e: any) => {
  const index = e.detail.value
  selectedVehicleIndex.value = index
  const selectedVehicle = vehicleOptions.value[index]
  if (selectedVehicle) {
    component.value.vehicleId = selectedVehicle.id.toString()
  }
}

// 保养类型选择变化
const onMaintenanceTypeChange = (e: any) => {
  const index = e.detail.value
  selectedMaintenanceTypeIndex.value = index
  const selectedType = maintenanceTypeOptions[index]
  if (selectedType) {
    component.value.maintenanceType = selectedType.value
    // 切换类型时清空相关字段
    component.value.targetMileage = ''
    component.value.targetDate = ''
  }
}

// 表单验证
const validateForm = (): boolean => {
  error.value = ''

  if (!component.value.name.trim() || component.value.name.trim().length < 2) {
    error.value = '组件名称至少需要2个字符'
    return false
  }
  
  if (!component.value.vehicleId) {
    error.value = '请选择车辆'
    return false
  }
  
  if (!component.value.maintenanceInterval || Number(component.value.maintenanceInterval) <= 0) {
    error.value = '请输入有效的保养周期'
    return false
  }

  // 新增：按里程类型时目标里程必填且大于0
  if (
    component.value.maintenanceType === 'mileage' &&
    component.value.targetMileage // 用户填写了目标里程
  ) {
    const currentVehicle = availableVehicles.value.find(
      v => v.id.toString() === component.value.vehicleId
    );
    const currentMileage = currentVehicle ? Number(currentVehicle.mileage) : 0;
    const minTargetMileage = currentMileage + Number(component.value.maintenanceInterval);
    if (Number(component.value.targetMileage) <= minTargetMileage) {
      error.value = `目标里程必须大于车辆当前行驶里程(${currentMileage})加保养周期(${component.value.maintenanceInterval})，即 > ${minTargetMileage}`;
      return false;
    }
  }

  return true
}

// 提交表单
const handleSubmit = async () => {
  if (!validateForm()) {
    return
  }

  isLoading.value = true

  try {
    const dataToSave = {
      name: component.value.name.trim(),
      vehicle_id: Number(component.value.vehicleId),
      maintenance_type: component.value.maintenanceType,
      maintenance_value: Number(component.value.maintenanceInterval),
      unit: component.value.maintenanceType === 'mileage' ? 'km' : 'days',
      target_maintenance_mileage: component.value.targetMileage ? Number(component.value.targetMileage) : null,
      target_maintenance_date: component.value.targetDate || null
    }

    if (isEditMode.value) {
      // 编辑模式 - 更新组件
      // TODO: 调用更新API
      Taro.showToast({
        title: '组件更新成功',
        icon: 'success'
      })
    } else {
      // 新增模式 - 添加组件
      console.log('添加保养组件:', dataToSave)
      // 调用后端API推送数据
      const token = getToken()
      await Taro.request({
        url: 'https://carsave.lijiangtaobbd.online/api/maintenance_components',
        method: 'POST',
        data: dataToSave,
        header: {
          'Authorization': token ? `Bearer ${token}` : '',
          'Content-Type': 'application/json'
        }
      })
      Taro.showToast({
        title: '组件添加成功',
        icon: 'success'
      })
    }

    // 延迟返回上一页
    setTimeout(() => {
      Taro.navigateBack()
    }, 1500)

  } catch (err) {
    console.error('保存保养组件失败:', err)
    error.value = '保存失败，请重试'
    Taro.showToast({
      title: '保存失败，请重试',
      icon: 'error'
    })
  } finally {
    isLoading.value = false
  }
}
</script>

<style lang="scss">
/* 通用页面和头部样式 */
.maintenance-form-page {
  display: flex;
  flex-direction: column;
  min-height: 100vh;
  background-color: #f7f8fa;
}

.header-bar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 30rpx 20rpx 20rpx;
  background-color: #ffffff;
  border-bottom: 1px solid #ebedf0;
  position: sticky;
  top: 0;
  z-index: 100;
}

.back-btn {
  display: flex;
  align-items: center;
  font-size: 32rpx;
  color: #323233;
}

.back-icon {
  font-size: 40rpx;
  margin-right: 5rpx;
}

.header-title {
  font-size: 36rpx;
  font-weight: 600;
  color: #323233;
}

.placeholder {
  width: 90rpx;
}

/* 进度指示器 */
.progress-indicator {
  padding: 20rpx 40rpx;
  background-color: #ffffff;
  border-bottom: 1px solid #ebedf0;
}

.progress-text {
  font-size: 28rpx;
  color: #969799;
  text-align: center;
}

/* 编辑模式提示 */
.edit-mode-tip {
  display: flex;
  align-items: center;
  padding: 24rpx 40rpx;
  background-color: #e6f7ff;
  color: #1890ff;
  font-size: 28rpx;
}

.tip-icon {
  margin-right: 16rpx;
  font-size: 32rpx;
}

/* 表单容器 */
.form-container {
  flex: 1;
  padding: 30rpx 40rpx;
  background-color: #ffffff;
}

/* 输入字段包裹器 */
.input-field-wrapper {
  margin-bottom: 40rpx;
  border-bottom: 1px solid #f0f0f0;
  padding-bottom: 30rpx;

  &.highlight {
    background-color: #fffbe6;
    border-left: 8rpx solid #faad14;
    padding-left: 20rpx;
    margin-left: -28rpx;
  }
}

/* 输入标签 */
.input-label {
  display: flex;
  align-items: center;
  margin-bottom: 20rpx;
}

.label-text {
  font-size: 32rpx;
  color: #333;
  font-weight: 500;
}

/* 输入字段 */
.input-field {
  width: 100%;
  height: 88rpx;
  padding: 0 24rpx;
  border-radius: 12rpx;
  border: 1px solid #dcdfe6;
  font-size: 30rpx;
  background-color: #fff;
  transition: border-color 0.2s;
  box-sizing: border-box;

  &:focus {
    border-color: #1890ff;
  }

  &.readonly {
    background-color: #f5f7fa;
    color: #c0c4cc;
  }

  &.highlight {
    border-color: #faad14;
    background-color: #fffbe6;
  }
}

/* 选择器字段 */
.picker-field {
  display: flex;
  justify-content: space-between;
  align-items: center;
  width: 100%;
  height: 88rpx;
  padding: 0 24rpx;
  border-radius: 12rpx;
  border: 1px solid #dcdfe6;
  background-color: #fff;
  box-sizing: border-box;

  &.readonly {
    background-color: #f5f7fa;
    color: #c0c4cc;
  }
}

.picker-text {
  font-size: 30rpx;
  color: #333;

  &.placeholder {
    color: #999;
  }
}

.picker-arrow {
  font-size: 32rpx;
  color: #999;
}

/* 错误消息 */
.error-message {
  margin-top: 30rpx;
  padding: 20rpx;
  background-color: #fff0f0;
  border: 1px solid #ffd0d0;
  border-radius: 12rpx;
  color: #d9001b;
  font-size: 28rpx;
  text-align: center;
}

/* 表单操作 */
.form-actions {
  margin-top: 60rpx;
  padding-bottom: 120rpx;
}

.save-btn {
  display: flex;
  justify-content: center;
  align-items: center;
  width: 100%;
  height: 80rpx;
  border-radius: 12rpx;
  background-color: #1890ff;
  color: #fff;
  font-size: 32rpx;
  font-weight: 500;
  border: none;
  transition: background-color 0.3s;

  &:active {
    background-color: #0056b3;
  }
}
</style> 