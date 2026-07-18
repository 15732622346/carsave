<template>
  <view class="vehicle-form-page">
    <!-- 头部导航 -->
    <view class="header-bar">
      <view 
        class="back-btn" 
        @tap="goBack"
      >
        <text class="back-icon">‹</text>
        <text class="back-text">返回</text>
      </view>
      <text class="header-title">{{ isEditMode ? '更新里程' : '添加车辆' }}</text>
      <view class="placeholder"></view>
    </view>

    <!-- 编辑模式提示 -->
    <view v-if="isEditMode" class="edit-mode-tip">
      <text class="tip-icon">📟</text>
      <text class="tip-text">您正在更新车辆里程信息</text>
    </view>

    <!-- 表单内容 -->
    <view class="form-container">
      <!-- 车辆名称 -->
      <view class="input-field-wrapper">
        <view class="input-label">
          <text class="input-icon">🚗</text>
          <text class="label-text">车辆名称</text>
          <text v-if="isEditMode" class="readonly-hint">（不可修改）</text>
        </view>
        <input
          class="input-field"
          :class="{ readonly: isEditMode }"
          type="text"
          v-model="vehicle.name"
          placeholder="请输入车辆名称"
          maxlength="50"
          :disabled="isLoading"
          :readonly="isEditMode"
        />
        <view class="char-counter" v-if="vehicle.name && !isEditMode">
          {{ vehicle.name.length }}/50
        </view>
      </view>

      <!-- 当前里程 -->
      <view class="input-field-wrapper" :class="{ highlight: isEditMode }">
        <view class="input-label">
          <text class="input-icon">📟</text>
          <text class="label-text">当前里程</text>
          <text v-if="isEditMode" class="edit-hint">（重点更新）</text>
        </view>
        <input
          class="input-field"
          :class="{ highlight: isEditMode }"
          type="number"
          v-model="vehicle.mileage"
          placeholder="请输入当前里程（公里）"
          :disabled="isLoading"
        />
        <view v-if="isEditMode" class="mileage-tip">
          <text>💡 请输入车辆当前的实际行驶里程</text>
        </view>
      </view>

      <!-- 出厂日期 -->
      <view class="input-field-wrapper" v-if="!isEditMode">
        <view class="input-label">
          <text class="input-icon">🗓️</text>
          <text class="label-text">出厂日期</text>
        </view>
        <picker
          mode="date"
          :value="vehicle.manufacturingDate"
          @change="onDateChange"
          :disabled="isLoading"
        >
          <view class="picker-field">
            <text class="picker-text" :class="{ placeholder: !vehicle.manufacturingDate }">
              {{ vehicle.manufacturingDate || '请选择出厂日期' }}
            </text>
          </view>
        </picker>
      </view>

      <!-- 车牌号 -->
      <view class="input-field-wrapper" v-if="!isEditMode">
        <view class="input-label">
          <text class="input-icon">🆔</text>
          <text class="label-text">车牌号码</text>
        </view>
        <input
          class="input-field"
          type="text"
          v-model="vehicle.plateNumber"
          placeholder="请输入车牌号（可选）"
          maxlength="20"
          :disabled="isLoading"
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
          :class="{ loading: isLoading }"
          @tap="handleSubmit"
          :disabled="isLoading"
        >
          <text v-if="isLoading">{{ isEditMode ? '更新中...' : '添加中...' }}</text>
          <text v-else>
            <text class="save-icon">{{ isEditMode ? '📟' : '💾' }}</text>
            {{ isEditMode ? '更新里程信息' : '保存车辆信息' }}
          </text>
        </button>
      </view>
    </view>
    
    <!-- 自定义底部导航栏 -->
    <CustomTabBar />
  </view>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import CustomTabBar from '@/components/CustomTabBar/index.vue'
import Taro from '@tarojs/taro'
import { getVehicleById, addVehicle, updateVehicle } from '@/utils/storage'

// 表单数据接口
interface VehicleForm {
  name: string
  mileage: number | null
  manufacturingDate: string
  plateNumber: string
}

// 响应式数据
const isLoading = ref(false)
const error = ref('')
const isEditMode = ref(false)
const vehicleId = ref<number | null>(null)

const vehicle = ref<VehicleForm>({
  name: '',
  mileage: null,
  manufacturingDate: '',
  plateNumber: ''
})

// 页面加载
onMounted(() => {
  // 检查是否为编辑模式
  const instance = Taro.getCurrentInstance()
  const params = instance.router && instance.router.params
  
  if (params && params.id) {
    isEditMode.value = true
    vehicleId.value = parseInt(params.id)
    loadVehicleData(vehicleId.value)
  }
})

// 加载车辆数据（编辑模式）
const loadVehicleData = async (id: number) => {
  isLoading.value = true
  
  try {
    const existingVehicle = await getVehicleById(id)
    
    if (existingVehicle) {
      vehicle.value = {
        name: existingVehicle.name,
        mileage: existingVehicle.mileage,
        manufacturingDate: existingVehicle.manufacturingDate,
        plateNumber: existingVehicle.plateNumber
      }
    } else {
      error.value = `无法找到ID为 ${id} 的车辆`
    }
  } catch (err) {
    error.value = '加载车辆数据失败，请检查网络连接'
  } finally {
    isLoading.value = false
  }
}

// 日期选择
const onDateChange = (e: any) => {
  vehicle.value.manufacturingDate = e.detail.value
}

// 表单验证
const validateForm = (): boolean => {
  error.value = ''

  if (!vehicle.value.name || vehicle.value.name.trim().length < 2) {
    error.value = '车辆名称不能为空且至少需要2个字符'
    return false
  }

  if (vehicle.value.mileage === null || vehicle.value.mileage < 0) {
    error.value = '当前里程不能为空且必须为非负数'
    return false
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
    const vehicleData = {
      name: vehicle.value.name,
      mileage: vehicle.value.mileage || 0,
      manufacturingDate: vehicle.value.manufacturingDate,
      plateNumber: vehicle.value.plateNumber
    }

    if (isEditMode.value && vehicleId.value) {
      // 更新车辆
      await updateVehicle(vehicleId.value, vehicleData)
      Taro.showToast({
        title: '里程信息更新成功',
        icon: 'success'
      })

      // 更新后也通知列表重新拉取
      Taro.eventCenter.trigger('vehicleListChanged')
    } else {
      // 添加车辆
      const newVehicle = await addVehicle(vehicleData)
      Taro.showToast({
        title: '车辆添加成功',
        icon: 'success'
      })

      // 把新车辆作为参数发送，方便列表页乐观更新
      Taro.eventCenter.trigger('vehicleListChanged', newVehicle)
    }

    // 直接返回车辆列表页面
    Taro.navigateBack()

  } catch (err) {
    error.value = '保存失败，请检查网络连接或重试'
  } finally {
    isLoading.value = false
  }
}

// 事件处理函数已简化，只保留@tap事件

// 返回上一页
const goBack = () => {
  Taro.switchTab({
    url: '/pages/vehicle/index'
  }).then(() => {
  }).catch(() => {
    // 备用方案: 使用 navigateBack
    tryNavigateBack()
  })
}

// 尝试使用navigateBack返回
const tryNavigateBack = () => {
  const pages = Taro.getCurrentPages()
  
  if (pages.length > 1) {
    Taro.navigateBack({
      delta: 1
    }).then(() => {
    }).catch(() => {
      // 备用方案2: 使用reLaunch
      tryReLaunch()
    })
  } else {
    tryReLaunch()
  }
}

// 尝试使用reLaunch跳转
const tryReLaunch = () => {
  Taro.reLaunch({
    url: '/pages/vehicle/index'
  }).then(() => {
  }).catch(() => {
    // 所有方法都失败，显示错误提示
    Taro.showModal({
      title: '跳转失败',
      content: '无法返回车辆列表页面，请手动点击底部导航栏的"车辆"按钮',
      showCancel: false
    })
  })
}
</script>

<style>
.vehicle-form-page {
  min-height: 100vh;
  background-color: #f5f5f5;
  padding-bottom: 120rpx; /* 为自定义TabBar预留空间 */
  box-sizing: border-box;
}

/* 头部导航 */
.header-bar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 32rpx;
  background-color: #fff;
  border-bottom: 2rpx solid #eee;
}

.back-btn {
  display: flex;
  align-items: center;
  padding: 16rpx 24rpx;
  cursor: pointer;
  background-color: transparent;
  border-radius: 8rpx;
  position: relative;
  z-index: 9999;
  pointer-events: auto;
  transition: background-color 0.2s ease;
}

.back-btn:hover {
  background-color: #f5f5f5;
}

.back-icon {
  font-size: 32rpx;
  color: #007aff;
  font-weight: bold;
  margin-right: 8rpx;
}

.back-text {
  font-size: 32rpx;
  color: #007aff;
}

.header-title {
  font-size: 36rpx;
  font-weight: bold;
  color: #333;
}

.placeholder {
  width: 80rpx;
}

/* 编辑模式提示 */
.edit-mode-tip {
  padding: 24rpx;
  background-color: #fff;
  border-bottom: 2rpx solid #eee;
  text-align: center;
}

.tip-icon {
  font-size: 32rpx;
  margin-right: 8rpx;
}

.tip-text {
  font-size: 28rpx;
  color: #333;
}

/* 表单容器 */
.form-container {
  padding: 32rpx;
}

/* 输入字段包装器 */
.input-field-wrapper {
  margin-bottom: 48rpx;
  background-color: #fff;
  border-radius: 16rpx;
  padding: 32rpx;
  box-shadow: 0 4rpx 12rpx rgba(0, 0, 0, 0.05);
}

.input-field-wrapper.highlight {
  border: 3rpx solid #007aff;
  box-shadow: 0 4rpx 16rpx rgba(0, 122, 255, 0.2);
}

/* 输入标签 */
.input-label {
  display: flex;
  align-items: center;
  margin-bottom: 16rpx;
}

.input-icon {
  font-size: 32rpx;
  margin-right: 16rpx;
}

.label-text {
  font-size: 28rpx;
  color: #333;
  font-weight: 500;
}

.readonly-hint {
  font-size: 24rpx;
  color: #999;
  margin-left: 8rpx;
}

.edit-hint {
  font-size: 24rpx;
  color: #007aff;
  margin-left: 8rpx;
  font-weight: bold;
}

/* 输入框 */
.input-field {
  width: 100%;
  height: 88rpx;
  border: 2rpx solid #e0e0e0;
  border-radius: 12rpx;
  padding: 0 24rpx;
  font-size: 28rpx;
  color: #333;
  background-color: #fff;
  box-sizing: border-box;
}

.input-field:focus {
  border-color: #007aff;
}

.input-field:disabled {
  background-color: #f5f5f5;
  color: #999;
}

.input-field.readonly {
  background-color: #f8f9fa;
  color: #666;
}

.input-field.highlight {
  border-color: #007aff;
  box-shadow: 0 0 0 4rpx rgba(0, 122, 255, 0.1);
}

/* 字符计数器 */
.char-counter {
  text-align: right;
  margin-top: 8rpx;
  font-size: 24rpx;
  color: #999;
}

/* 里程提示 */
.mileage-tip {
  margin-top: 16rpx;
  padding: 16rpx;
  background-color: #f0f8ff;
  border-radius: 8rpx;
  border-left: 6rpx solid #007aff;
}

.mileage-tip text {
  font-size: 24rpx;
  color: #007aff;
}

/* 选择器字段 */
.picker-field {
  width: 100%;
  height: 88rpx;
  border: 2rpx solid #e0e0e0;
  border-radius: 12rpx;
  padding: 0 24rpx;
  display: flex;
  align-items: center;
  background-color: #fff;
  box-sizing: border-box;
  position: relative;
  overflow: hidden;
}

.picker-text {
  font-size: 28rpx;
  color: #333;
  line-height: 1.2;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  width: 100%;
}

.picker-text.placeholder {
  color: #999;
}

/* 错误提示 */
.error-message {
  margin-bottom: 32rpx;
  padding: 24rpx;
  background-color: #fff2f0;
  border: 2rpx solid #ffccc7;
  border-radius: 12rpx;
  text-align: center;
}

.error-message text {
  color: #ff4d4f;
  font-size: 28rpx;
}

/* 表单操作 */
.form-actions {
  margin-top: 64rpx;
}

.save-btn {
  width: 100%;
  height: 96rpx;
  background: linear-gradient(135deg, #007aff, #0056d3);
  color: #fff;
  border: none;
  border-radius: 48rpx;
  font-size: 32rpx;
  font-weight: 500;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 8rpx 24rpx rgba(0, 122, 255, 0.3);
}

.save-btn:disabled,
.save-btn.loading {
  background: #ccc;
  box-shadow: none;
}

.save-icon {
  margin-right: 12rpx;
}
</style> 