<template>
  <view class="maintenance-page">
    <!-- 头部标题栏 -->
    <view class="header-bar">
      <text class="header-title">保养管理</text>
    </view>

    <!-- 车辆筛选 -->
    <view class="filter-section">
      <view class="segmented-control">
        <view 
          class="segment-btn" 
          :class="{ active: currentVehicleFilterIndex === 0 }"
          @tap="() => onVehicleFilterChange(0, null)"
        >
          <text v-if="currentVehicleFilterIndex === 0" class="check-icon">✓</text>
          <text>全部车辆</text>
        </view>
        <view 
          v-for="(vehicle, index) in availableVehicles" 
          :key="vehicle.id"
          class="segment-btn"
          :class="{ active: currentVehicleFilterIndex === index + 1 }"
          @tap="() => onVehicleFilterChange(index + 1, vehicle.id.toString())"
        >
          <text v-if="currentVehicleFilterIndex === index + 1" class="check-icon">✓</text>
          <text>{{ vehicle.name }}</text>
        </view>
      </view>
    </view>

    <!-- 加载与错误提示 -->
    <view v-if="isLoading" class="loading-indicator">
      <text>加载保养信息中...</text>
    </view>
    <view v-else-if="maintenanceError" class="error-message">
      <text>加载失败: {{ maintenanceError }}</text>
      <view class="retry-btn" @tap="() => fetchMaintenanceData()">
        <text>重试</text>
      </view>
    </view>

    <!-- 保养组件列表 -->
    <template v-else>
      <view v-if="components.length === 0" class="empty-state">
        <text class="empty-icon">🔧</text>
        <text class="empty-text" v-if="selectedVehicleId !== null">
          当前选择的车辆暂无保养组件
        </text>
        <text class="empty-text" v-else>
          当前系统中暂无任何车辆的保养组件
        </text>
      </view>
      <view v-else class="component-list">
        <text class="section-title">保养组件</text>
        <view v-for="component in components" :key="component.id" class="component-card">
          <!-- 状态标签和名称 -->
          <view class="card-header">
            <text class="component-name">{{ component.name }}</text>
            <view class="status-chip" :class="`status-${component.statusColor}`">
              <text>{{ component.statusText }}</text>
            </view>
          </view>
          
          <text class="vehicle-name">车辆: {{ component.vehicleName }}</text>
          
          <!-- 进度条 -->
          <view class="progress-section">
            <view v-if="component.maintenance_type === 'mileage'">
              <MaintenanceProgressVisualizer
                v-if="!isModalVisible"
                :currentValue="getVehicleMileage(component.vehicle_id)"
                :cycleValue="component.maintenance_value"
                :overallTargetMileage="component.target_maintenance_mileage || (getVehicleMileage(component.vehicle_id) + component.maintenance_value)"
                :statusColor="component.statusColor"
                unit="km"
              />
            </view>
            <view v-else>
              <view class="progress-info">
                <text class="progress-label">{{ component.progressLabel }}</text>
                <text class="progress-value">{{ component.progressValue }}</text>
              </view>
              <view class="progress-bar">
                <view
                  class="progress-fill"
                  :class="`progress-${component.statusColor}`"
                  :style="{ width: component.progressPercent + '%' }"
                ></view>
              </view>
            </view>
          </view>

          <!-- 操作按钮 -->
          <view class="card-actions">
            <view class="action-btn primary" @tap="() => markAsMaintained(component)">
              <text>保养</text>
            </view>
            <view class="action-btn secondary" @tap="() => editComponent(component.id)">
              <text>编辑</text>
            </view>
            <view class="action-btn danger" @tap="() => confirmDeleteComponent(component.id)">
              <text>删除</text>
            </view>
          </view>
        </view>
      </view>
    </template>

    <!-- 保养记录 -->
    <view class="record-section">
      <view class="collapsible-header" @tap="toggleRecordsSection">
        <text>保养记录 ({{ records.length }})</text>
        <text class="collapse-icon">{{ isRecordsSectionCollapsed ? "►" : "▼" }}</text>
      </view>
      
      <view v-if="!isRecordsSectionCollapsed">
        <view v-if="records.length === 0" class="empty-state-records">
          <text v-if="selectedVehicleId">该车辆暂无保养记录。</text>
          <text v-else>暂无任何保养记录。</text>
        </view>
        <view v-else class="record-list">
          <view v-for="record in records" :key="record.id" class="record-card">
            <view class="record-header">
              <text class="component-name">组件: {{ record.componentName }}</text>
              <view class="delete-record-btn" @tap="() => promptDeleteRecord(record.id)">
                <text>×</text>
              </view>
            </view>
            <text class="record-info">保养日期: {{ record.maintenanceDate }}</text>
            <text class="record-info">保养时里程: {{ record.mileage_at_maintenance }} 公里</text>
            <text v-if="record.notes" class="record-info">备注: {{ record.notes }}</text>
          </view>
        </view>
      </view>
    </view>

    <!-- 悬浮添加按钮 -->
    <view class="fab-add-maintenance" @tap="handleFabClick">
      <text class="fab-icon">+</text>
    </view>

    <!-- 保养组件表单模态框 -->
    <MaintenanceComponentFormModal
      :isVisible="showAddComponentModal || showEditModal"
      :initialData="componentToEdit"
      @close="closeModal"
      @save="handleSaveComponent"
    />

    <CustomTabBar />
  </view>
</template>

<script setup lang="ts">
import { ref, onMounted, computed } from 'vue'
import Taro, { useDidShow } from '@tarojs/taro'
import { getVehicles, type Vehicle } from '@/utils/storage'
import { isAuthenticated } from '@/utils/auth'
import { 
  MaintenanceComponentService, 
  MaintenanceRecordService, 
  MaintenanceStatusHelper,
  type MaintenanceComponent,
  type MaintenanceRecord,
  type ComponentFormData
} from '@/utils/maintenanceService'
import CustomTabBar from '@/components/CustomTabBar/index.vue'
import MaintenanceComponentFormModal from '@/components/MaintenanceComponentFormModal/index.vue'
import MaintenanceProgressVisualizer from '@/components/MaintenanceProgressVisualizer.vue'
import dayjs from 'dayjs'

// 扩展保养组件类型
interface DisplayMaintenanceComponent extends MaintenanceComponent {
  vehicleName: string
  statusColor: string
  statusText: string
  progressLabel: string
  progressValue: string
  progressPercent: number
}

// 扩展保养记录类型
interface DisplayMaintenanceRecord extends MaintenanceRecord {
  componentName: string
  maintenanceDate: string
}

// 响应式数据
const isLoading = ref(false)
const maintenanceError = ref('')
const currentVehicleFilterIndex = ref(0)
const selectedVehicleId = ref<string | null>(null)
const isRecordsSectionCollapsed = ref(false)

// 模态框状态
const showAddComponentModal = ref(false)
const showEditModal = ref(false)
const componentToEdit = ref<MaintenanceComponent | null>(null)

// 可用车辆
const availableVehicles = ref<Vehicle[]>([])

// 保养组件
const components = ref<DisplayMaintenanceComponent[]>([])

// 保养记录
const records = ref<DisplayMaintenanceRecord[]>([])

// 用于下一目标更新确认
const pendingComponentForTargetUpdate = ref<DisplayMaintenanceComponent | null>(null)
const pendingRecordForTargetUpdate = ref<MaintenanceRecord | null>(null)

// 任一弹窗打开即为可见
const isModalVisible = computed(() => showAddComponentModal.value || showEditModal.value)

// 获取车辆数据
const fetchVehicleData = async () => {
  console.log('🚗 保养管理页面 - 获取车辆数据')
  
  if (!isAuthenticated()) {
    console.warn('用户未登录，无法获取车辆数据')
    return
  }

  try {
    const vehicles = await getVehicles()
    availableVehicles.value = vehicles
    console.log(`✅ 保养管理页面 - 成功获取 ${vehicles.length} 辆车辆`)
  } catch (error) {
    console.error('❌ 保养管理页面 - 获取车辆数据失败:', error)
    maintenanceError.value = '获取车辆数据失败'
  }
}

// 获取车辆名称
const getVehicleName = (vehicleId: string | number): string => {
  const vehicleIdStr = vehicleId != null ? vehicleId.toString() : ''
  const vehicle = availableVehicles.value.find(v => v.id.toString() === vehicleIdStr)
  return vehicle ? vehicle.name : '未知车辆'
}

// 获取车辆当前里程
const getVehicleMileage = (vehicleId: string | number): number => {
  const vehicleIdStr = vehicleId != null ? vehicleId.toString() : ''
  const vehicle = availableVehicles.value.find(v => v.id.toString() === vehicleIdStr)
  return vehicle ? vehicle.mileage : 0
}

// 格式化保养组件显示数据
const formatComponentForDisplay = (component: MaintenanceComponent): DisplayMaintenanceComponent => {
  const vehicleName = getVehicleName(component.vehicle_id)
  const currentMileage = getVehicleMileage(component.vehicle_id)
  const status = MaintenanceStatusHelper.getComponentStatus(component, currentMileage)
  
  let progressLabel = ''
  let progressValue = ''
  let progressPercent = 0
  
  if (component.maintenance_type === 'mileage') {
    const targetMileage = component.target_maintenance_mileage || 0
    progressLabel = '目标里程'
    progressValue = `${currentMileage}/${targetMileage} 公里`
    progressPercent = targetMileage > 0 ? Math.min((currentMileage / targetMileage) * 100, 100) : 0
  } else {
    const targetDate = component.target_maintenance_date
    if (targetDate) {
      const today = new Date()
      const target = new Date(targetDate)
      const diffDays = Math.ceil((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24))
      progressLabel = '目标日期'
      progressValue = `剩余 ${diffDays} 天`

      const MIN_VISUAL = 10  // 绿色最小 10%
      const MAX_VISUAL = 90  // 保留 10% 红色

      if (diffDays <= 0) {
        // 已到期 / 超期
        progressPercent = MAX_VISUAL
      } else {
        const raw = Math.max(0, 100 - (diffDays / component.maintenance_value) * 100)
        if (raw < MIN_VISUAL) progressPercent = MIN_VISUAL
        else if (raw > MAX_VISUAL) progressPercent = MAX_VISUAL
        else progressPercent = raw
      }
    } else {
      progressLabel = '目标日期'
      progressValue = '未设置'
      progressPercent = 0
    }
  }
  
  return {
    ...component,
    vehicleName,
    statusColor: status.statusColor,
    statusText: status.statusText,
    progressLabel,
    progressValue,
    progressPercent
  }
}

// 格式化保养记录显示数据
const formatRecordForDisplay = async (record: MaintenanceRecord): Promise<DisplayMaintenanceRecord> => {
  // 若记录已携带组件名称就直接使用，避免额外查询
  let componentName = record.component_name || ''
  if (!componentName) {
    const component = await MaintenanceComponentService.getComponentById(record.component_id)
    componentName = component ? component.name : '未知组件'
  }
  const maintenanceDate = new Date(record.maintenance_date).toLocaleDateString('zh-CN')
  return {
    ...record,
    componentName,
    maintenanceDate,
  }
}

// 获取保养数据
const fetchMaintenanceData = async (vehicleId: string | null = null) => {
  console.log(`🔧 获取保养数据: vehicleId=${vehicleId}`)
  isLoading.value = true
  maintenanceError.value = ''
  
  try {
    // 获取保养组件
    const rawComponents = vehicleId 
      ? await MaintenanceComponentService.getComponentsByVehicleId(vehicleId)
      : await MaintenanceComponentService.getComponents()
    
    components.value = rawComponents.map(formatComponentForDisplay)
    
    // 获取保养记录（直接从后端拉取）
    const rawRecords = await MaintenanceRecordService.fetchRecordsFromApi(vehicleId || undefined)
    
    // 异步格式化
    records.value = await Promise.all(rawRecords.map(formatRecordForDisplay))
    
    console.log(`✅ 保养数据获取完成: ${components.value.length} 个组件, ${records.value.length} 条记录`)
  } catch (error) {
    console.error('❌ 获取保养数据失败:', error)
    maintenanceError.value = '获取保养数据失败，请重试'
    components.value = []
    records.value = []
  } finally {
    isLoading.value = false
  }
}

// 页面加载时获取数据
onMounted(async () => {
  console.log('🔧 保养管理页面加载')
  await fetchVehicleData()
  fetchMaintenanceData()
})

// 页面显示时刷新数据
useDidShow(async () => {
  console.log('🔄 保养管理页面显示 - useDidShow 被调用')
  
  if (isAuthenticated()) {
    console.log('🔄 刷新数据')
    await fetchVehicleData()
    await fetchMaintenanceData(selectedVehicleId.value)
  }
})

// 车辆筛选切换
const onVehicleFilterChange = async (index: number, vehicleId: string | null) => {
  console.log(`🔧 车辆筛选切换: index=${index}, vehicleId=${vehicleId}`)
  
  currentVehicleFilterIndex.value = index
  selectedVehicleId.value = vehicleId
  
  // 重新获取对应车辆的保养数据
  await fetchMaintenanceData(vehicleId)
}

// 切换记录区域
const toggleRecordsSection = () => {
  isRecordsSectionCollapsed.value = !isRecordsSectionCollapsed.value
}

// 标记为已保养（立即创建记录）
const markAsMaintained = async (component: DisplayMaintenanceComponent) => {
  try {
    const recordData = {
      component_id: component.id,
      component_name: component.name,
      vehicle_id: component.vehicle_id,
      maintenance_date: dayjs().format('YYYY-MM-DD'),
      mileage_at_maintenance: getVehicleMileage(component.vehicle_id),
      notes: '',
    }
    const newRecord = await MaintenanceRecordService.addRecord(recordData)
    await fetchMaintenanceData(selectedVehicleId.value)

    // 记录待确认更新
    pendingComponentForTargetUpdate.value = component
    pendingRecordForTargetUpdate.value = newRecord

    // 弹出确认框
    Taro.showModal({
      title: '已保存保养记录',
      content: '是否自动更新下一次保养目标？',
      confirmText: '是',
      cancelText: '否',
      success: async (res) => {
        if (res.confirm) {
          await updateNextMaintenanceTarget()
        } else {
          // 用户选择不更新，则删除该组件（与 Vue 版行为保持一致）
          try {
            await MaintenanceComponentService.deleteComponent(component.id)
            await fetchMaintenanceData(selectedVehicleId.value)
            Taro.showToast({ title: '已删除该保养组件', icon: 'success' })
          } catch (delErr) {
            console.error('删除组件失败', delErr)
            Taro.showToast({ title: '删除组件失败', icon: 'error' })
          }
        }
      },
    })
  } catch (err) {
    console.error('自动保存保养记录失败', err)
    Taro.showToast({ title: '保存失败', icon: 'error' })
  }
}

// 根据记录自动计算并更新下一目标
const updateNextMaintenanceTarget = async () => {
  if (!pendingComponentForTargetUpdate.value || !pendingRecordForTargetUpdate.value) return

  const comp = pendingComponentForTargetUpdate.value
  const rec = pendingRecordForTargetUpdate.value

  let newTargetMileage: number | undefined = comp.target_maintenance_mileage
  let newTargetDate: string | undefined = comp.target_maintenance_date

  if (comp.maintenance_type === 'mileage') {
    newTargetMileage = rec.mileage_at_maintenance + comp.maintenance_value
  } else {
    newTargetDate = dayjs(rec.maintenance_date).add(comp.maintenance_value, 'day').format('YYYY-MM-DD')
  }

  try {
    await MaintenanceComponentService.updateComponent(comp.id, {
      name: comp.name,
      vehicleId: comp.vehicle_id.toString(),
      maintenanceType: comp.maintenance_type,
      maintenanceInterval: comp.maintenance_value,
      targetMileage: newTargetMileage,
      targetDate: newTargetDate,
    })
    await fetchMaintenanceData(selectedVehicleId.value)
    Taro.showToast({ title: '下一次保养目标已更新', icon: 'success' })
  } catch (error) {
    console.error('更新下一目标失败', error)
    Taro.showToast({ title: '更新目标失败', icon: 'error' })
  } finally {
    pendingComponentForTargetUpdate.value = null
    pendingRecordForTargetUpdate.value = null
  }
}

// 编辑组件
const editComponent = async (id: string) => {
  const component = await MaintenanceComponentService.getComponentById(id)
  if (component) {
    componentToEdit.value = component
    showEditModal.value = true
  } else {
    Taro.showToast({
      title: '组件不存在',
      icon: 'error'
    })
  }
}

// 确认删除组件
const confirmDeleteComponent = (id: string) => {
  Taro.showModal({
    title: '确认删除',
    content: '确定要删除这个保养组件吗？',
    success: async (res) => {
      if (res.confirm) {
        try {
          await MaintenanceComponentService.deleteComponent(id)
          await fetchMaintenanceData(selectedVehicleId.value)
          Taro.showToast({
            title: '删除成功',
            icon: 'success'
          })
        } catch (error) {
          console.error('删除组件失败:', error)
          Taro.showToast({
            title: '删除失败',
            icon: 'error'
          })
        }
      }
    }
  })
}

// 删除记录
const promptDeleteRecord = (id: string) => {
  Taro.showModal({
    title: '确认删除',
    content: '确定要删除这条保养记录吗？',
    success: async (res) => {
      if (res.confirm) {
        try {
          await MaintenanceRecordService.deleteRecord(id)
          await fetchMaintenanceData(selectedVehicleId.value)
          Taro.showToast({
            title: '删除成功',
            icon: 'success'
          })
        } catch (error) {
          console.error('删除记录失败:', error)
          Taro.showToast({
            title: '删除失败',
            icon: 'error'
          })
        }
      }
    }
  })
}

// 悬浮按钮点击
const handleFabClick = () => {
  console.log('🔧 悬浮按钮被点击 - 打开添加保养组件模态框')
  componentToEdit.value = null
  showAddComponentModal.value = true
}

// 关闭模态框
const closeModal = () => {
  showAddComponentModal.value = false
  showEditModal.value = false
  componentToEdit.value = null
}

// 保存保养组件
const handleSaveComponent = async (formData: ComponentFormData) => {
  try {
    if (componentToEdit.value) {
      // 更新模式
      const updatedComponent = await MaintenanceComponentService.updateComponent(
        componentToEdit.value.id,
        formData
      )
      Taro.showToast({
        title: `组件 [${updatedComponent.name}] 更新成功`,
        icon: 'success'
      })
    } else {
      // 新增模式
      const newComponent = await MaintenanceComponentService.addComponent(formData)
      Taro.showToast({
        title: `组件 [${newComponent.name}] 添加成功`,
        icon: 'success'
      })
    }
    
    closeModal()
    // 刷新数据
    await fetchMaintenanceData(selectedVehicleId.value)
  } catch (error) {
    console.error('保存保养组件失败:', error)
    Taro.showToast({
      title: '保存失败，请重试',
      icon: 'error'
    })
  }
}
</script>

<style>
.maintenance-page {
  padding: 32rpx;
  background-color: #f5f5f5;
  min-height: 100vh;
  position: relative;
  box-sizing: border-box;
}

/* 头部标题栏 */
.header-bar {
  margin-bottom: 32rpx;
}

.header-title {
  font-size: 48rpx;
  font-weight: bold;
  color: #333;
}

/* 车辆筛选 */
.filter-section {
  margin-bottom: 32rpx;
}

.segmented-control {
  display: flex;
  background: #ffffff;
  border-radius: 12rpx;
  padding: 8rpx;
  box-shadow: 0 2rpx 4rpx rgba(0,0,0,0.1);
}

.segment-btn {
  flex: 1;
  padding: 16rpx 12rpx;
  text-align: center;
  border-radius: 8rpx;
  font-size: 24rpx;
  color: #666;
  position: relative;
}

.segment-btn.active {
  background: #007aff;
  color: #ffffff;
}

.check-icon {
  position: absolute;
  left: 8rpx;
  top: 50%;
  transform: translateY(-50%);
  font-size: 20rpx;
}

/* 状态提示 */
.loading-indicator,
.error-message {
  text-align: center;
  margin: 60rpx 0;
  color: #666;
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
  text-align: center;
  margin: 60rpx 0;
  color: #666;
}

.empty-icon {
  font-size: 120rpx;
  margin-bottom: 16rpx;
  display: block;
}

.empty-text {
  font-size: 32rpx;
}

/* 组件列表 */
.component-list {
  margin-bottom: 32rpx;
}

.section-title {
  font-size: 36rpx;
  font-weight: bold;
  color: #333;
  margin-bottom: 24rpx;
}

.component-card {
  background: #ffffff;
  border-radius: 16rpx;
  padding: 32rpx;
  margin-bottom: 24rpx;
  box-shadow: 0 4rpx 8rpx rgba(0,0,0,0.1);
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16rpx;
}

.component-name {
  font-size: 32rpx;
  font-weight: bold;
  color: #333;
}

.status-chip {
  padding: 8rpx 16rpx;
  border-radius: 20rpx;
  font-size: 24rpx;
}

.status-good {
  background: #e8f5e8;
  color: #4CAF50;
}

.status-warning {
  background: #fff3cd;
  color: #FF9800;
}

.status-danger {
  background: #f8d7da;
  color: #dc3545;
}

.vehicle-name {
  font-size: 28rpx;
  color: #666;
  margin-bottom: 24rpx;
}

/* 进度条 */
.progress-section {
  margin-bottom: 24rpx;
}

.progress-info {
  display: flex;
  justify-content: space-between;
  margin-bottom: 12rpx;
}

.progress-label,
.progress-value {
  font-size: 28rpx;
  color: #666;
}

.progress-bar {
  height: 8rpx;
  background: #f0f0f0;
  border-radius: 4rpx;
  overflow: hidden;
}

.progress-fill {
  height: 100%;
  border-radius: 4rpx;
  transition: width 0.3s ease;
}

.progress-good {
  background: #4CAF50;
}

.progress-warning {
  background: #FF9800;
}

.progress-danger {
  background: #dc3545;
}

/* 操作按钮 */
.card-actions {
  display: flex;
  gap: 16rpx;
}

.action-btn {
  flex: 1;
  padding: 16rpx;
  text-align: center;
  border-radius: 8rpx;
  font-size: 28rpx;
}

.action-btn.primary {
  background: #007aff;
  color: #ffffff;
}

.action-btn.secondary {
  background: #f8f9fa;
  color: #007aff;
}

.action-btn.danger {
  background: #f8f9fa;
  color: #dc3545;
}

/* 保养记录 */
.record-section {
  background: #ffffff;
  border-radius: 16rpx;
  padding: 32rpx;
  margin-bottom: 120rpx;
  box-shadow: 0 4rpx 8rpx rgba(0,0,0,0.1);
}

.collapsible-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 36rpx;
  font-weight: bold;
  color: #333;
  margin-bottom: 24rpx;
}

.collapse-icon {
  font-size: 40rpx;
  color: #666;
}

.empty-state-records {
  text-align: center;
  color: #666;
  font-size: 28rpx;
}

.record-list {
  display: flex;
  flex-direction: column;
  gap: 16rpx;
}

.record-card {
  background: #f8f9fa;
  border-radius: 12rpx;
  padding: 24rpx;
}

.record-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12rpx;
}

.delete-record-btn {
  width: 48rpx;
  height: 48rpx;
  background: #dc3545;
  color: #ffffff;
  border-radius: 24rpx;
  display: flex;
  justify-content: center;
  align-items: center;
  font-size: 32rpx;
}

.record-info {
  font-size: 28rpx;
  color: #666;
  margin-bottom: 8rpx;
}

/* 悬浮添加按钮 */
.fab-add-maintenance {
  position: fixed;
  bottom: 200rpx;
  right: 32rpx;
  width: 112rpx;
  height: 112rpx;
  background-color: #007aff;
  border-radius: 56rpx;
  display: flex;
  justify-content: center;
  align-items: center;
  box-shadow: 0 8rpx 16rpx rgba(0,122,255,0.3);
  z-index: 1000;
}

.fab-icon {
  font-size: 48rpx;
  color: #ffffff;
  font-weight: bold;
}
</style> 