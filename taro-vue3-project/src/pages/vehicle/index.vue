<template>
  <scroll-view class="vehicle-list-page" scroll-y>
    <!-- 头部标题栏 -->
    <view class="header-bar">
      <text class="header-title">我的车辆</text>
    </view>

    <!-- 加载状态 -->
    <view v-if="isLoading" class="loading-indicator">
      <text>加载中...</text>
    </view>
    
    <!-- 错误状态 -->
    <view v-else-if="error" class="error-message">
      <text>{{ error }}</text>
      <view class="retry-btn" @tap="handleRetry">
        <text>重试</text>
      </view>
    </view>
    
    <!-- 空状态 -->
    <view v-else-if="vehicles.length === 0" class="empty-state">
      <text class="empty-icon">🚗</text>
      <text class="empty-text">您还没有添加任何车辆</text>
      <text class="empty-hint">点击右下角 + 号添加第一辆车</text>
    </view>
    
    <!-- 车辆列表 -->
    <view v-else class="vehicle-list-container">
      <view v-for="vehicle in vehicles" :key="vehicle.id" class="vehicle-card-item">
        <!-- 主要内容 -->
        <view class="card-content">
          <view class="card-top-section">
            <!-- 车辆图标 -->
            <view class="vehicle-icon-placeholder">
              <text class="icon-char">🚗</text>
            </view>
            
            <!-- 车辆详情 -->
            <view class="vehicle-details">
              <text class="vehicle-name">{{ vehicle.name }}</text>
              <text class="vehicle-date">出厂日期：{{ vehicle.manufacturingDate || "日期未知" }}</text>
              <text class="mileage-info">行驶里程：{{ vehicle.mileage || "未设置" }} 公里</text>
              <text class="plate-info">车牌号码：{{ vehicle.plateNumber || "无车牌" }}</text>
            </view>
          </view>
        </view>

        <!-- 操作按钮区域 -->
        <view class="card-actions-divider"></view>
        <view class="card-actions-section">
          <view 
            class="action-btn edit-btn" 
            @tap="() => handleEditVehicle(vehicle.id)"
          >
            <text class="icon-char">✏️</text>
            <text>更新里程</text>
          </view>
          <view 
            class="action-btn delete-btn" 
            @tap="() => handleDeleteVehicle(vehicle.id)"
          >
            <text class="icon-char">🗑️</text>
            <text>删除</text>
          </view>
        </view>
      </view>
    </view>

    <!-- 悬浮添加按钮 -->
    <view class="fab-add-vehicle" @tap="handleAddVehicle">
      <text class="fab-icon">+</text>
    </view>
    <CustomTabBar />
  </scroll-view>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'
import Taro, { useDidShow } from '@tarojs/taro'
import { getVehicles, deleteVehicle, initializeDefaultData, type Vehicle } from '@/utils/vehicleService'
import { isAuthenticated, getUser, getToken } from '@/utils/auth'
import CustomTabBar from '@/components/CustomTabBar/index.vue'

// 立即执行的日志
console.log('🚀🚀🚀 车辆页面开始加载')
console.log('🚀🚀🚀 当前时间:', new Date().toLocaleString())

// 响应式数据
const isLoading = ref(false)
const error = ref('')
const vehicles = ref<Vehicle[]>([])

// 页面加载
onMounted(() => {
  console.log('🚀🚀🚀 onMounted 被调用')
  console.log('🚀🚀🚀 检查用户登录状态:', isAuthenticated())
  
  // 检查用户登录状态并加载数据
  if (isAuthenticated()) {
    console.log('✅ 用户已登录，立即获取车辆数据')
    fetchVehicles()
  } else {
    console.log('⏳ 用户未登录，开始轮询检查登录状态')
    checkLoginStatus()
  }
})

// 页面显示时刷新数据（从其他页面返回时）
useDidShow(() => {
  console.log('🔄🔄🔄 页面显示 - useDidShow 被调用')
  
  // 用户已登录时始终刷新车辆数据
  if (isAuthenticated()) {
    console.log('🔄 页面显示，刷新车辆数据')
    fetchVehicles()
  } else {
    console.log('🔄 用户未登录，跳过刷新')
  }
})

// 轮询检查登录状态
const checkLoginStatus = () => {
  let retryCount = 0
  const maxRetries = 10 // 最多重试10次
  
  const checkInterval = setInterval(() => {
    retryCount++
    console.log(`🔄 第${retryCount}次检查用户登录状态:`, isAuthenticated())
    
    if (isAuthenticated()) {
      console.log('✅ 用户登录成功，获取车辆数据')
      clearInterval(checkInterval)
      fetchVehicles()
    } else if (retryCount >= maxRetries) {
      console.log('❌ 达到最大重试次数，用户仍未登录')
      clearInterval(checkInterval)
      error.value = '登录超时，请重新进入页面'
    } else {
      console.log(`⏳ 用户仍未登录，${2}秒后进行第${retryCount + 1}次检查`)
    }
  }, 2000) // 每2秒检查一次
}

// 获取车辆列表
const fetchVehicles = async () => {
  console.log('📋 fetchVehicles 函数被调用')
  console.log('📋 当前登录状态:', isAuthenticated())
  console.log('📋 当前用户信息:', getUser())
  console.log('📋 当前Token:', getToken())
  
  isLoading.value = true
  error.value = ''
  
  try {
    console.log('📋 开始初始化默认数据')
    await initializeDefaultData()
    console.log('✅ 默认数据初始化完成')
    
    console.log('📋 开始从API获取车辆数据')
    console.log('📋 API基础URL: https://carsave.lijiangtaobbd.online/api')
    console.log('📋 请求接口: GET /vehicles')
    
    vehicles.value = await getVehicles()
    
    console.log(`✅ 成功加载 ${vehicles.value.length} 辆车辆`)
    console.log('📋 车辆数据详情:', JSON.stringify(vehicles.value, null, 2))
  } catch (err) {
    error.value = '加载车辆数据失败，请检查网络连接'
    console.error('❌ 获取车辆列表失败:', err)
    console.error('❌ 错误详情:', JSON.stringify(err, null, 2))
  } finally {
    isLoading.value = false
    console.log('📋 fetchVehicles 函数执行完成')
  }
}

// 处理重试
const handleRetry = () => {
  console.log('🔄 用户点击重试按钮')
  error.value = ''
  
  if (isAuthenticated()) {
    console.log('✅ 用户已登录，直接获取车辆数据')
    fetchVehicles()
  } else {
    console.log('⏳ 用户未登录，重新开始登录检查')
    checkLoginStatus()
  }
}

// 添加车辆 - 简化版本
const handleAddVehicle = () => {
  console.log('🔵🔵🔵 添加车辆按钮被点击')
  
  Taro.navigateTo({
    url: '/pages/vehicle-form/index'
  }).then(() => {
    console.log('✅✅✅ 成功跳转到添加车辆页面')
  }).catch((err) => {
    console.error('❌❌❌ 跳转失败:', err)
    Taro.showToast({
      title: '跳转失败，请重试',
      icon: 'error'
    })
  })
}

// 编辑车辆 - 简化版本
const handleEditVehicle = (id: number) => {
  console.log('🟡🟡🟡 更新里程按钮被点击，车辆ID:', id)
  
  Taro.navigateTo({
    url: `/pages/vehicle-form/index?id=${id}`
  }).then(() => {
    console.log('✅✅✅ 成功跳转到编辑车辆页面')
  }).catch((err) => {
    console.error('❌❌❌ 跳转失败:', err)
    Taro.showToast({
      title: '跳转失败，请重试',
      icon: 'error'
    })
  })
}

// 删除车辆 - 简化版本
const handleDeleteVehicle = (id: number) => {
  console.log('🔴🔴🔴 删除按钮被点击，车辆ID:', id)
  
  Taro.showModal({
    title: '确认删除',
    content: '确定要删除这辆车吗？相关保养信息将一并删除。',
    success: (res) => {
      console.log('🔴 用户选择结果:', res)
      if (res.confirm) {
        console.log('🔴 用户确认删除，开始执行删除')
        executeDelete(id)
      } else {
        console.log('🔴 用户取消删除')
      }
    },
    fail: (err) => {
      console.error('❌ 显示删除确认对话框失败:', err)
    }
  })
}

// 执行删除操作
const executeDelete = async (id: number) => {
  console.log('🔴 开始删除车辆ID:', id)
  
  try {
    console.log('🔴 调用 deleteVehicle API')
    await deleteVehicle(id)
    console.log('✅ API删除成功，重新获取车辆列表')
    
    // 重新获取数据
    vehicles.value = await getVehicles()
    console.log('✅ 车辆列表已更新，当前车辆数量:', vehicles.value.length)
    
    Taro.showToast({
      title: '删除成功',
      icon: 'success'
    })
    console.log('✅ 显示删除成功提示')
  } catch (err) {
    console.error('❌ 删除车辆失败:', err)
    Taro.showToast({
      title: '删除失败，请稍后重试',
      icon: 'error'
    })
  }
}

// --- 车辆列表变更事件处理 ---
const handleVehicleListChanged = (newVehicle?: Vehicle) => {
  // Optimistic update: 若携带新车辆，先插入展示
  if (newVehicle) {
    const exists = vehicles.value.some((v) => v.id === newVehicle.id)
    if (!exists) {
      vehicles.value = [...vehicles.value, newVehicle]
    }
  }
  // 500ms 后再从后端拉一次，确保数据一致
  setTimeout(() => {
    fetchVehicles()
  }, 500)
}

Taro.eventCenter.on('vehicleListChanged', handleVehicleListChanged)

onUnmounted(() => {
  Taro.eventCenter.off('vehicleListChanged', handleVehicleListChanged)
})
</script>

<style>
.vehicle-list-page {
  padding: 32rpx;
  background-color: #f5f5f5;
  min-height: 100vh;
  position: relative;
  box-sizing: border-box;
}

/* 头部标题栏 */
.header-bar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 32rpx;
  padding-bottom: 16rpx;
  border-bottom: 2rpx solid #eee;
}

.header-title {
  font-size: 48rpx;
  font-weight: bold;
  color: #333;
}

/* 状态提示 */
.loading-indicator,
.error-message,
.empty-state {
  text-align: center;
  margin-top: 100rpx;
  color: #666;
}

.loading-indicator text,
.error-message text {
  font-size: 32rpx;
}

.retry-btn {
  margin-top: 20rpx;
  padding: 16rpx 32rpx;
  background: #007aff;
  color: #ffffff;
  border-radius: 8rpx;
  display: inline-block;
}

.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 16rpx;
}

.empty-icon {
  font-size: 120rpx;
  margin-bottom: 16rpx;
}

.empty-text {
  font-size: 32rpx;
  color: #333;
  font-weight: bold;
}

.empty-hint {
  font-size: 28rpx;
  color: #666;
}

/* 车辆列表 */
.vehicle-list-container {
  display: flex;
  flex-direction: column;
  gap: 24rpx;
}

.vehicle-card-item {
  background-color: #ffffff;
  border-radius: 16rpx;
  box-shadow: 0 4rpx 8rpx rgba(0,0,0,0.1);
  overflow: hidden;
}

.card-content {
  padding: 32rpx;
}

.card-top-section {
  display: flex;
  align-items: flex-start;
}

.vehicle-icon-placeholder {
  width: 120rpx;
  height: 120rpx;
  background-color: #e0e0e0;
  border-radius: 16rpx;
  display: flex;
  justify-content: center;
  align-items: center;
  margin-right: 32rpx;
}

.icon-char {
  font-size: 48rpx;
  color: #757575;
}

.vehicle-details {
  display: flex;
  flex-direction: column;
  justify-content: center;
  flex-grow: 1;
  gap: 8rpx;
}

.vehicle-name {
  font-size: 36rpx;
  font-weight: bold;
  color: #333;
  margin-bottom: 8rpx;
}

.vehicle-date,
.mileage-info,
.plate-info {
  font-size: 28rpx;
  color: #666;
}

/* 操作按钮 */
.card-actions-divider {
  height: 2rpx;
  background-color: #f0f0f0;
}

.card-actions-section {
  display: flex;
  padding: 24rpx 32rpx;
}

.action-btn {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8rpx;
  padding: 16rpx;
  border-radius: 8rpx;
  font-size: 28rpx;
  cursor: pointer;
  transition: all 0.2s ease;
}

.edit-btn {
  background-color: #e3f2fd;
  color: #007aff;
  margin-right: 16rpx;
  border: 2rpx solid #007aff;
}

.edit-btn:active {
  background-color: #bbdefb;
}

.delete-btn {
  background-color: #ffebee;
  color: #dc3545;
  border: 2rpx solid #dc3545;
}

.delete-btn:active {
  background-color: #ffcdd2;
}

.action-btn .icon-char {
  font-size: 32rpx;
}

/* 悬浮添加按钮 */
.fab-add-vehicle {
  position: fixed;
  bottom: 160rpx;
  right: 32rpx;
  width: 112rpx;
  height: 112rpx;
  background-color: #007aff;
  border-radius: 56rpx;
  display: flex;
  justify-content: center;
  align-items: center;
  box-shadow: 0 8rpx 16rpx rgba(0,122,255,0.3);
  z-index: 9998;
}

.fab-icon {
  font-size: 48rpx;
  color: #ffffff;
  font-weight: bold;
}
</style> 