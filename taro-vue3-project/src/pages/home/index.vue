<template>
  <view class="home">
    <!-- 顶部标题 -->
    <view class="home-header">
      <text class="header-title">车保管家</text>
    </view>

    <!-- 车辆概览 -->
    <view class="overview-card">
      <view class="overview-header">
        <text class="overview-title">车辆概览：{{ currentVehicleName }}</text>
        <view class="switch-btn" @tap="switchVehicle">
          <text>切换车辆</text>
        </view>
      </view>
      <view class="overview-info">
        <text class="info-item">当前总里程：{{ totalMileage }} 公里</text>
        <text class="info-item">已行驶时间：{{ elapsedTime }} 天</text>
      </view>
    </view>

    <!-- 车辆状态 -->
    <view class="status-card">
      <view class="status-item">
        <view class="status-icon">
          <text class="icon-text">🔍</text>
        </view>
        <text class="status-label">保养项目数</text>
        <text class="status-value">{{ maintenanceItems }} 项</text>
      </view>
      <view class="status-item">
        <view class="status-icon">
          <text class="icon-text">{{ vehicleStatusIcon }}</text>
        </view>
        <text class="status-label">状态</text>
        <text class="status-value" :class="vehicleStatusClass">{{ vehicleState }}</text>
      </view>
    </view>

    <!-- 保养提醒 -->
    <view class="remind-card">
      <view class="remind-title">
        <text>保养提醒</text>
      </view>
      <view class="remind-content">
        <text v-if="!currentVehicle">请先选择车辆以查看保养提醒。</text>
        <view v-else-if="reminders.length > 0" class="reminder-list">
          <view v-for="(item, index) in reminders" :key="index" class="reminder-item">
            <text>{{ item.name }} - {{ item.info }}</text>
          </view>
        </view>
        <text v-else>当前车辆最近没有需要保养的组件。</text>
      </view>
    </view>

    <!-- 公告与提示 -->
    <view class="notice-card">
      <view class="notice-title">
        <text>公告与提示</text>
      </view>
      <view class="notice-list">
        <view class="notice-item">
          <text class="notice-icon">⭐</text>
          <text class="notice-text">定期更新车辆里程可以获得更准确的保养提醒</text>
        </view>
        <view class="notice-item">
          <text class="notice-icon">✍️</text>
          <text class="notice-text">作者微信: one_by_one_forever</text>
        </view>
        <view class="notice-item">
          <text class="notice-icon">ℹ️</text>
          <text class="notice-text">组件状态说明：</text>
        </view>
        
        <!-- 状态说明 -->
        <view class="status-explainer">
          <view class="status-explainer-item">
            <text class="status-dot good">🟢</text>
            <view class="status-text">
              <text class="status-title">状态良好:</text>
              <text class="status-desc">按里程: 剩余里程 ＞ 50 km</text>
              <text class="status-desc">按日期: 剩余天数 ＞ 10 天</text>
            </view>
          </view>
          
          <view class="status-explainer-item">
            <text class="status-dot warning">🟠</text>
            <view class="status-text">
              <text class="status-title">注意观察:</text>
              <text class="status-desc">按里程: 0 km ＜ 剩余里程 ≤ 50 km</text>
              <text class="status-desc">按日期: 0 天 ＜ 剩余天数 ≤ 10 天</text>
            </view>
          </view>
          
          <view class="status-explainer-item">
            <text class="status-dot danger">❗</text>
            <view class="status-text">
              <text class="status-title">已超出:</text>
              <text class="status-desc">按里程: 剩余里程 ≤ 0 km</text>
              <text class="status-desc">按日期: 剩余天数 ≤ 0 天</text>
            </view>
          </view>
        </view>
      </view>
    </view>
    <CustomTabBar />
  </view>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import Taro, { useDidShow } from '@tarojs/taro'
import { getVehicles, type Vehicle } from '@/utils/storage'
import { isAuthenticated } from '@/utils/auth'
import {
  MaintenanceComponentService,
  MaintenanceStatusHelper,
  type MaintenanceComponent,
} from '@/utils/maintenanceService'
import dayjs from 'dayjs'
import CustomTabBar from '@/components/CustomTabBar/index.vue'

// --- 响应式数据 ---
const currentVehicle = ref<Vehicle | null>(null)
const vehicles = ref<Vehicle[]>([])
const components = ref<MaintenanceComponent[]>([])
const reminders = ref<Array<{ name: string; info: string }>>([])

// 车辆名称显示
const currentVehicleName = computed(() =>
  currentVehicle.value ? currentVehicle.value.name : '未选择车辆',
)

// 里程
const totalMileage = computed(() =>
  currentVehicle.value ? currentVehicle.value.mileage.toLocaleString() : '0',
)

// 已行驶天数
const elapsedTime = computed(() => {
  if (!currentVehicle.value) return '0'
  const start = new Date(currentVehicle.value.manufacturingDate)
  const diffDays = Math.ceil((Date.now() - start.getTime()) / 86400000)
  return diffDays.toString()
})

// 保养项目数量
const maintenanceItems = computed(() => components.value.length)

// 整车状态
const vehicleState = ref('状态良好')

const vehicleStatusIcon = computed(() => {
  switch (vehicleState.value) {
    case '状态良好':
      return '✅'
    case '注意观察':
      return '⚠️'
    case '已超出':
      return '❗'
    default:
      return '🔘'
  }
})

const vehicleStatusClass = computed(() => {
  switch (vehicleState.value) {
    case '状态良好':
      return 'good'
    case '注意观察':
      return 'warning'
    case '已超出':
      return 'danger'
    default:
      return ''
  }
})

// --- 计算帮助函数 ---
function getRemainingInfo(component: MaintenanceComponent): string {
  if (component.maintenance_type === 'mileage') {
    const current = currentVehicle.value?.mileage ?? 0
    const target = component.target_maintenance_mileage

    if (!target) return '目标未设'

    const remain = target - current
    return remain <= 0 ? `已超出 ${Math.abs(remain)} 公里` : `剩余 ${remain} 公里`
  }
  // 日期类型
  if (!component.target_maintenance_date) return '目标未设'
  const remainDays = dayjs(component.target_maintenance_date).diff(dayjs(), 'day')
  if (remainDays < 0) return `已超期 ${Math.abs(remainDays)} 天`
  if (remainDays === 0) return '今日到期'
  return `剩余 ${remainDays} 天`
}

function calculateOverallStatus() {
  if (!components.value.length) {
    vehicleState.value = '状态良好'
    return
  }
  const priority: Record<string, number> = { 已超出: 3, 注意观察: 2, 状态良好: 1 }
  let highestStatus = '状态良好'
  let maxPriority = priority[highestStatus]

  components.value.forEach((c) => {
    const mileageForStatus = currentVehicle.value?.mileage ?? 0
    const { statusText } = MaintenanceStatusHelper.getComponentStatus(
      c,
      mileageForStatus,
    )
    
    const currentPriority = priority[statusText]
    if (currentPriority > maxPriority) {
      maxPriority = currentPriority
      highestStatus = statusText
    }
  })
  vehicleState.value = highestStatus
}

// --- 数据加载 ---
async function loadData() {
  if (!isAuthenticated()) return

  const allVehicles = await getVehicles()
  vehicles.value = allVehicles

  // 如果当前无车辆
  if (!allVehicles.length) {
    currentVehicle.value = null
    components.value = []
    reminders.value = []
    vehicleState.value = '状态良好'
    return
  }

  // 如果当前选中的车辆已被删除，则默认选中第一辆
  if (!currentVehicle.value || !allVehicles.some(v => v.id === currentVehicle.value!.id)) {
    currentVehicle.value = allVehicles[0]
  }

  // 加载当前车辆的保养组件
  components.value = await MaintenanceComponentService.getComponentsByVehicleId(
    currentVehicle.value.id.toString(),
  )

  reminders.value = components.value.map((c) => ({
    name: c.name,
    info: getRemainingInfo(c),
  }))

  calculateOverallStatus()
}

onMounted(loadData)
useDidShow(loadData)

// --- 切换车辆占位 ---
const switchVehicle = () => {
  if (!vehicles.value.length) {
    Taro.showToast({ title: '暂无车辆', icon: 'none' })
    return
  }

  const itemList = vehicles.value.map((v) => v.name)
  Taro.showActionSheet({
    itemList,
    success: async (res) => {
      const idx = res.tapIndex
      if (idx >= 0 && idx < vehicles.value.length) {
        currentVehicle.value = vehicles.value[idx]
        await refreshForCurrentVehicle()
      }
    },
  })
}

async function refreshForCurrentVehicle() {
  if (!currentVehicle.value) return

  components.value = await MaintenanceComponentService.getComponentsByVehicleId(
    currentVehicle.value.id.toString(),
  )

  reminders.value = components.value.map((c) => ({
    name: c.name,
    info: getRemainingInfo(c),
  }))

  calculateOverallStatus()
}
</script>

<style>
.home {
  padding: 32rpx;
  background-color: #f5f5f5;
  min-height: 100vh;
  box-sizing: border-box;
}

.home-header {
  text-align: center;
  margin-bottom: 40rpx;
}

.header-title {
  font-size: 48rpx;
  font-weight: bold;
  color: #333;
}

/* 车辆概览卡片 */
.overview-card {
  background: #ffffff;
  border-radius: 16rpx;
  padding: 32rpx;
  margin-bottom: 32rpx;
  box-shadow: 0 4rpx 8rpx rgba(0,0,0,0.1);
}

.overview-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 24rpx;
}

.overview-title {
  font-size: 32rpx;
  font-weight: bold;
  color: #333;
}

.switch-btn {
  padding: 12rpx 24rpx;
  background: #007aff;
  color: #ffffff;
  border-radius: 8rpx;
  font-size: 24rpx;
}

.overview-info {
  display: flex;
  flex-direction: column;
  gap: 12rpx;
}

.info-item {
  font-size: 28rpx;
  color: #666;
}

/* 状态卡片 */
.status-card {
  display: flex;
  gap: 32rpx;
  margin-bottom: 32rpx;
}

.status-item {
  flex: 1;
  background: #ffffff;
  border-radius: 16rpx;
  padding: 32rpx;
  text-align: center;
  box-shadow: 0 4rpx 8rpx rgba(0,0,0,0.1);
}

.status-icon {
  margin-bottom: 16rpx;
}

.icon-text {
  font-size: 48rpx;
}

.status-label {
  display: block;
  font-size: 24rpx;
  color: #666;
  margin-bottom: 8rpx;
}

.status-value {
  display: block;
  font-size: 32rpx;
  font-weight: bold;
  color: #333;
}

.status-value.good {
  color: #4CAF50;
}

.status-value.warning {
  color: #fd7e14;
}

.status-value.danger {
  color: #dc3545;
}

/* 保养提醒卡片 */
.remind-card {
  background: #ffffff;
  border-radius: 16rpx;
  padding: 32rpx;
  margin-bottom: 32rpx;
  box-shadow: 0 4rpx 8rpx rgba(0,0,0,0.1);
}

.remind-title {
  margin-bottom: 24rpx;
}

.remind-title text {
  font-size: 32rpx;
  font-weight: bold;
  color: #333;
}

.remind-content text {
  font-size: 28rpx;
  color: #666;
}

.reminder-list {
  display: flex;
  flex-direction: column;
  gap: 12rpx;
}

.reminder-item text {
  font-size: 28rpx;
  color: #666;
}

/* 公告卡片 */
.notice-card {
  background: #ffffff;
  border-radius: 16rpx;
  padding: 32rpx;
  box-shadow: 0 4rpx 8rpx rgba(0,0,0,0.1);
}

.notice-title {
  margin-bottom: 24rpx;
}

.notice-title text {
  font-size: 32rpx;
  font-weight: bold;
  color: #333;
}

.notice-list {
  display: flex;
  flex-direction: column;
  gap: 16rpx;
}

.notice-item {
  display: flex;
  align-items: flex-start;
}

.notice-icon {
  margin-right: 16rpx;
  font-size: 28rpx;
  line-height: 1.2;
}

.notice-text {
  flex: 1;
  font-size: 28rpx;
  color: #666;
  line-height: 1.4;
}

/* 状态说明 */
.status-explainer {
  margin-top: 16rpx;
  padding-left: 32rpx;
}

.status-explainer-item {
  display: flex;
  align-items: flex-start;
  margin-bottom: 16rpx;
}

.status-dot {
  margin-right: 16rpx;
  font-size: 24rpx;
  line-height: 1.2;
}

.status-text {
  flex: 1;
  display: flex;
  flex-direction: column;
}

.status-title {
  font-size: 28rpx;
  font-weight: bold;
  margin-bottom: 8rpx;
}

.status-title.good {
  color: #4CAF50;
}

.status-desc {
  font-size: 24rpx;
  color: #666;
  margin-bottom: 4rpx;
  margin-left: 16rpx;
}
</style> 