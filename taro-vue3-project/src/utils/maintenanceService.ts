import Taro from '@tarojs/taro'
import { apiRequest } from './storage'
import { isAuthenticated } from '@/utils/auth'

// 保养组件接口
export interface MaintenanceComponent {
  id: string
  name: string
  vehicle_id: string
  maintenance_type: 'mileage' | 'date'
  maintenance_value: number // 保养周期
  target_maintenance_mileage?: number
  target_maintenance_date?: string
  last_maintenance_date?: string
  created_at: string
  updated_at: string
}

// 保养记录接口
export interface MaintenanceRecord {
  id: string
  component_id: string
  vehicle_id: string
  maintenance_date: string
  mileage_at_maintenance: number
  notes?: string
  component_name: string
  created_at: string
}

// 保养组件表单数据接口
export interface ComponentFormData {
  name: string
  vehicleId: string
  maintenanceType: 'mileage' | 'date'
  maintenanceInterval: number
  targetMileage?: number
  targetDate?: string
}

// 内存缓存（会在页面刷新或小程序重启后失效）
const memoryComponents: MaintenanceComponent[] = []
const memoryRecords: MaintenanceRecord[] = []

// 以前使用 Storage 的 key 已废弃
const MAINTENANCE_COMPONENTS_KEY = ''
const MAINTENANCE_RECORDS_KEY = ''

// 生成唯一ID
const generateId = (): string => {
  return Date.now().toString(36) + Math.random().toString(36).substr(2)
}

// 获取当前时间戳
const getCurrentTimestamp = (): string => {
  return new Date().toISOString()
}

/**
 * 保养组件管理
 */
export class MaintenanceComponentService {
  // 获取所有保养组件（优先 API，失败回退本地缓存）
  static async getComponents(): Promise<MaintenanceComponent[]> {
    if (!isAuthenticated()) return []

    try {
      const apiComponents = await apiRequest('/maintenance_components')
      // 覆盖内存缓存
      memoryComponents.length = 0
      memoryComponents.push(...apiComponents)
      return apiComponents
    } catch (error) {
      console.error('API 获取组件失败:', error)
      return memoryComponents
    }
  }

  // 根据车辆ID获取保养组件
  static async getComponentsByVehicleId(vehicleId: string): Promise<MaintenanceComponent[]> {
    const all = await this.getComponents()
    const vid = vehicleId != null ? vehicleId.toString() : ''
    return all.filter((c) => c.vehicle_id != null && c.vehicle_id.toString() === vid)
  }

  // 根据ID获取单个保养组件
  static async getComponentById(id: string): Promise<MaintenanceComponent | null> {
    const components = await this.getComponents()
    return components.find((c) => c.id === id) || null
  }

  // 添加保养组件
  static async addComponent(formData: ComponentFormData): Promise<MaintenanceComponent> {
    try {
      const payload = {
        name: formData.name.trim(),
        vehicle_id: formData.vehicleId,
        maintenance_type: formData.maintenanceType,
        maintenance_value: Number(formData.maintenanceInterval),
        unit: formData.maintenanceType === 'mileage' ? 'km' : 'days',
        target_maintenance_mileage: formData.targetMileage || undefined,
        target_maintenance_date: formData.targetDate || undefined,
        overall_target_mileage: formData.targetMileage ? undefined : undefined,
      }

      const apiComponent = await apiRequest('/maintenance_components', {
        method: 'POST',
        data: payload,
      })

      // 同步到内存缓存
      memoryComponents.push(apiComponent)

      return apiComponent
    } catch (error) {
      console.error('添加保养组件失败:', error)
      throw new Error('添加保养组件失败')
    }
  }

  // 更新保养组件
  static async updateComponent(id: string, formData: ComponentFormData): Promise<MaintenanceComponent> {
    try {
      const payload = {
        name: formData.name.trim(),
        vehicle_id: formData.vehicleId,
        maintenance_type: formData.maintenanceType,
        maintenance_value: Number(formData.maintenanceInterval),
        unit: formData.maintenanceType === 'mileage' ? 'km' : 'days',
        target_maintenance_mileage: formData.targetMileage || undefined,
        target_maintenance_date: formData.targetDate || undefined,
      }

      const updatedComponent = await apiRequest(`/maintenance_components/${id}`, {
        method: 'PUT',
        data: payload,
      })

      // 内存同步
      const idx = memoryComponents.findIndex((c) => c.id === id)
      if (idx !== -1) {
        memoryComponents[idx] = updatedComponent
      }

      return updatedComponent
    } catch (error) {
      console.error('更新保养组件失败:', error)
      throw new Error('更新保养组件失败')
    }
  }

  // 删除保养组件
  static async deleteComponent(id: string): Promise<boolean> {
    try {
      await apiRequest(`/maintenance_components/${id}`, {
        method: 'DELETE',
      })

      // 内存同步，仅删除组件
      const idx = memoryComponents.findIndex(c => c.id === id)
      if (idx !== -1) {
        memoryComponents.splice(idx, 1)
      }

      return true
    } catch (error) {
      console.error('删除保养组件失败:', error)
      throw new Error('删除保养组件失败')
    }
  }

  // 根据车辆ID删除所有相关组件
  static async deleteComponentsByVehicleId(vehicleId: string): Promise<number> {
    try {
      const all = await this.getComponents()
      const componentsToDelete = all.filter((c) => c.vehicle_id === vehicleId)

      // 逐个调用删除接口，忽略失败
      await Promise.all(
        componentsToDelete.map((c) =>
          apiRequest(`/maintenance_components/${c.id}`, { method: 'DELETE' }).catch(() => {}),
        ),
      )

      // 内存同步
      for (const c of componentsToDelete) {
        const i = memoryComponents.findIndex(mc => mc.id === c.id)
        if (i !== -1) {
          memoryComponents.splice(i, 1)
        }
      }

      // 删除内存记录
      componentsToDelete.forEach((c) => MaintenanceRecordService.deleteRecordsByComponentId(c.id))

      return componentsToDelete.length
    } catch (error) {
      console.error('删除车辆保养组件失败:', error)
      return 0
    }
  }
}

/**
 * 保养记录管理
 */
export class MaintenanceRecordService {
  // 获取所有保养记录
  static getRecords(): MaintenanceRecord[] {
    return memoryRecords
  }

  // 从后端拉取记录并写入内存缓存
  static async fetchRecordsFromApi(vehicleId?: string): Promise<MaintenanceRecord[]> {
    try {
      const url = vehicleId ? `/maintenance_records?vehicleId=${vehicleId}` : '/maintenance_records'
      const apiRecords = await apiRequest(url)
      // 写入内存缓存
      if (!vehicleId) {
        memoryRecords.length = 0
        memoryRecords.push(...apiRecords)
      }
      return apiRecords as MaintenanceRecord[]
    } catch (err) {
      console.error('获取保养记录失败:', err)
      return []
    }
  }

  // 根据车辆ID获取保养记录
  static async getRecordsByVehicleId(vehicleId: string): Promise<MaintenanceRecord[]> {
    const vid = vehicleId != null ? vehicleId.toString() : ''
    let records = this.getRecords()
    if (records.length === 0) {
      // 同步调用 fetchRecordsFromApi 的结果写入 memory，但这里不能 await；调用方应使用 async 方法
    }
    return records.filter(record => record.vehicle_id != null && record.vehicle_id.toString() === vid)
      .sort((a, b) => new Date(b.maintenance_date).getTime() - new Date(a.maintenance_date).getTime())
  }

  // 根据组件ID获取保养记录
  static getRecordsByComponentId(componentId: string): MaintenanceRecord[] {
    const records = this.getRecords()
    return records.filter(record => record.component_id === componentId)
      .sort((a, b) => new Date(b.maintenance_date).getTime() - new Date(a.maintenance_date).getTime())
  }

  // 添加保养记录
  static async addRecord(recordData: {
    component_id: string
    component_name: string
    vehicle_id: string
    maintenance_date: string
    mileage_at_maintenance: number
    notes?: string
  }): Promise<MaintenanceRecord> {
    // 优先调用后台 API
    let newRecord: MaintenanceRecord | null = null
    try {
      newRecord = await apiRequest('/maintenance_records', {
        method: 'POST',
        data: recordData,
      })
    } catch (apiErr) {
      console.warn('API 添加保养记录失败，写入本地缓存:', apiErr)
    }

    if (!newRecord) {
      // 后端失败，生成本地记录
      const now = getCurrentTimestamp()
      newRecord = {
        id: generateId(),
        component_id: recordData.component_id,
        vehicle_id: recordData.vehicle_id,
        maintenance_date: recordData.maintenance_date,
        mileage_at_maintenance: recordData.mileage_at_maintenance,
        component_name: recordData.component_name,
        notes: recordData.notes || '',
        created_at: now,
      }
    }

    // 同步到内存缓存
    memoryRecords.unshift(newRecord as MaintenanceRecord)

    return newRecord
  }

  // 删除保养记录
  static async deleteRecord(id: string): Promise<boolean> {
    try {
      // 先请求后端删除
      await apiRequest(`/maintenance_records/${id}`, { method: 'DELETE' })
    } catch (apiErr) {
      console.warn('API 删除保养记录失败，尝试本地删除:', apiErr)
    }

    // 无论 API 是否成功，尝试本地缓存删除
    const idx = memoryRecords.findIndex((r) => r.id === id)
    if (idx !== -1) {
      memoryRecords.splice(idx, 1)
    }
    return true
  }

  // 根据组件ID删除所有相关记录
  static deleteRecordsByComponentId(componentId: string): number {
    try {
      const idx = memoryRecords.findIndex(r => r.component_id === componentId)
      if (idx < 0) throw new Error('保养记录不存在')
      memoryRecords.splice(idx, 1)
      
      console.log(`删除组件 ${componentId} 的 1 条保养记录`)
      return 1
    } catch (error) {
      console.error('删除组件保养记录失败:', error)
      return 0
    }
  }

  // 根据车辆ID删除所有相关记录
  static deleteRecordsByVehicleId(vehicleId: string): number {
    try {
      const idx = memoryRecords.findIndex(r => r.vehicle_id === vehicleId)
      if (idx < 0) throw new Error('保养记录不存在')
      memoryRecords.splice(idx, 1)
      
      console.log(`删除车辆 ${vehicleId} 的 1 条保养记录`)
      return 1
    } catch (error) {
      console.error('删除车辆保养记录失败:', error)
      return 0
    }
  }
}

/**
 * 保养状态计算工具
 */
export class MaintenanceStatusHelper {
  // 计算保养组件状态
  static getComponentStatus(component: MaintenanceComponent, currentMileage: number = 0): {
    statusColor: 'good' | 'warning' | 'danger'
    statusText: string
    remainingValue: number
    isOverdue: boolean
  } {
    if (component.maintenance_type === 'mileage') {
      // 计算总目标：若显式设置 target_maintenance_mileage，则使用；
      // 否则使用 "当前里程 + 保养周期" 规则
      const totalTargetMileage = component.target_maintenance_mileage && component.target_maintenance_mileage > 0
        ? component.target_maintenance_mileage
        : currentMileage + component.maintenance_value

      const remaining = totalTargetMileage - currentMileage
      
      if (remaining > 50) {
        return {
          statusColor: 'good',
          statusText: '状态良好',
          remainingValue: remaining,
          isOverdue: false
        }
      } else if (remaining > 0) {
        return {
          statusColor: 'warning',
          statusText: '注意观察',
          remainingValue: remaining,
          isOverdue: false
        }
      } else {
        return {
          statusColor: 'danger',
          statusText: '已超出',
          remainingValue: remaining,
          isOverdue: true
        }
      }
    } else {
      // 按日期类型
      const targetDate = component.target_maintenance_date
      if (!targetDate) {
        return {
          statusColor: 'good',
          statusText: '未设置目标',
          remainingValue: 0,
          isOverdue: false
        }
      }
      
      const today = new Date()
      const target = new Date(targetDate)
      const diffTime = target.getTime() - today.getTime()
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))
      
      if (diffDays > 10) {
        return {
          statusColor: 'good',
          statusText: '状态良好',
          remainingValue: diffDays,
          isOverdue: false
        }
      } else if (diffDays > 0) {
        return {
          statusColor: 'warning',
          statusText: '注意观察',
          remainingValue: diffDays,
          isOverdue: false
        }
      } else {
        return {
          statusColor: 'danger',
          statusText: '已超出',
          remainingValue: diffDays,
          isOverdue: true
        }
      }
    }
  }

  // 获取需要保养的组件提醒
  static async getMaintenanceReminders(vehicleId?: string, currentMileage: number = 0): Promise<Array<{
    name: string
    info: string
    component: MaintenanceComponent
  }>> {
    const components = vehicleId 
      ? await MaintenanceComponentService.getComponentsByVehicleId(vehicleId)
      : await MaintenanceComponentService.getComponents()
    
    return components
      .map(component => {
        const status = this.getComponentStatus(component, currentMileage)
        let info = ''
        
        if (component.maintenance_type === 'mileage') {
          if (status.isOverdue) {
            info = `超出 ${Math.abs(status.remainingValue)} 公里`
          } else {
            info = `剩余 ${status.remainingValue} 公里`
          }
        } else {
          if (status.isOverdue) {
            info = `超出 ${Math.abs(status.remainingValue)} 天`
          } else {
            info = `剩余 ${status.remainingValue} 天`
          }
        }
        
        return {
          name: component.name,
          info,
          component
        }
      })
      .filter(item => {
        const status = this.getComponentStatus(item.component, currentMileage)
        return status.statusColor === 'warning' || status.statusColor === 'danger'
      })
      .sort((a, b) => {
        const statusA = this.getComponentStatus(a.component, currentMileage)
        const statusB = this.getComponentStatus(b.component, currentMileage)
        
        // 优先显示已超出的，然后是剩余值最小的
        if (statusA.isOverdue && !statusB.isOverdue) return -1
        if (!statusA.isOverdue && statusB.isOverdue) return 1
        
        return statusA.remainingValue - statusB.remainingValue
      })
  }
}

// 默认导出
export default {
  MaintenanceComponentService,
  MaintenanceRecordService,
  MaintenanceStatusHelper
} 