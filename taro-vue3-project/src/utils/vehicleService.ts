import Taro from '@tarojs/taro'
import { VehicleApiService, type VehicleData } from './api'
import { isAuthenticated, getUser } from './auth'

// 车辆接口（保持向后兼容）
export interface Vehicle {
  id: number
  name: string
  mileage: number
  manufacturingDate: string
  plateNumber: string
  createdAt: string
  updatedAt?: string
}

// 车辆服务类
export class VehicleService {
  // 获取所有车辆
  static async getVehicles(): Promise<Vehicle[]> {
    if (!isAuthenticated()) {
      console.warn('用户未登录，返回空车辆列表')
      return []
    }

    try {
      console.log('🚗 从API获取车辆列表...')
      const vehicles = await VehicleApiService.getVehicles()
      
      // 转换为本地格式
      const localVehicles: Vehicle[] = vehicles.map(vehicle => ({
        id: vehicle.id!,
        name: vehicle.name,
        mileage: vehicle.mileage,
        manufacturingDate: vehicle.manufacturingDate,
        plateNumber: vehicle.plateNumber,
        createdAt: new Date().toISOString(), // API可能不返回这个字段
        updatedAt: new Date().toISOString()
      }))

      console.log(`✅ 成功获取 ${localVehicles.length} 辆车辆`)
      return localVehicles
    } catch (error) {
      console.error('❌ 从API获取车辆失败，尝试使用本地数据:', error)
      
      // API失败时，尝试使用本地缓存
      return this.getLocalVehicles()
    }
  }

  // 获取单个车辆
  static async getVehicleById(id: number): Promise<Vehicle | null> {
    if (!isAuthenticated()) {
      console.warn('用户未登录')
      return null
    }

    try {
      console.log(`🚗 从API获取车辆 ${id}...`)
      const vehicle = await VehicleApiService.getVehicleById(id)
      
      if (!vehicle) {
        return null
      }

      return {
        id: vehicle.id!,
        name: vehicle.name,
        mileage: vehicle.mileage,
        manufacturingDate: vehicle.manufacturingDate,
        plateNumber: vehicle.plateNumber,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      }
    } catch (error) {
      console.error(`❌ 从API获取车辆 ${id} 失败:`, error)
      return null
    }
  }

  // 添加车辆
  static async addVehicle(vehicleData: Omit<Vehicle, 'id' | 'createdAt' | 'updatedAt'>): Promise<Vehicle> {
    if (!isAuthenticated()) {
      throw new Error('用户未登录，无法添加车辆')
    }

    try {
      console.log('🚗 向API添加车辆...', vehicleData)
      
      const apiVehicleData: Omit<VehicleData, 'id'> = {
        name: vehicleData.name,
        mileage: vehicleData.mileage,
        manufacturingDate: vehicleData.manufacturingDate,
        plateNumber: vehicleData.plateNumber
      }

      const newVehicle = await VehicleApiService.addVehicle(apiVehicleData)
      
      const localVehicle: Vehicle = {
        id: newVehicle.id!,
        name: newVehicle.name,
        mileage: newVehicle.mileage,
        manufacturingDate: newVehicle.manufacturingDate,
        plateNumber: newVehicle.plateNumber,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      }

      console.log('✅ 成功添加车辆:', localVehicle)
      return localVehicle
    } catch (error) {
      console.error('❌ 添加车辆失败:', error)
      throw error
    }
  }

  // 更新车辆
  static async updateVehicle(id: number, vehicleData: Partial<Omit<Vehicle, 'id' | 'createdAt'>>): Promise<Vehicle | null> {
    if (!isAuthenticated()) {
      throw new Error('用户未登录，无法更新车辆')
    }

    try {
      console.log(`🚗 向API更新车辆 ${id}...`, vehicleData)
      
      const apiVehicleData: Partial<Omit<VehicleData, 'id'>> = {}
      if (vehicleData.name !== undefined) apiVehicleData.name = vehicleData.name
      if (vehicleData.mileage !== undefined) apiVehicleData.mileage = vehicleData.mileage
      if (vehicleData.manufacturingDate !== undefined) apiVehicleData.manufacturingDate = vehicleData.manufacturingDate
      if (vehicleData.plateNumber !== undefined) apiVehicleData.plateNumber = vehicleData.plateNumber

      const updatedVehicle = await VehicleApiService.updateVehicle(id, apiVehicleData)
      
      const localVehicle: Vehicle = {
        id: updatedVehicle.id!,
        name: updatedVehicle.name,
        mileage: updatedVehicle.mileage,
        manufacturingDate: updatedVehicle.manufacturingDate,
        plateNumber: updatedVehicle.plateNumber,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      }

      console.log('✅ 成功更新车辆:', localVehicle)
      return localVehicle
    } catch (error) {
      console.error(`❌ 更新车辆 ${id} 失败:`, error)
      throw error
    }
  }

  // 删除车辆
  static async deleteVehicle(id: number): Promise<boolean> {
    if (!isAuthenticated()) {
      throw new Error('用户未登录，无法删除车辆')
    }

    try {
      console.log(`🚗 从API删除车辆 ${id}...`)
      await VehicleApiService.deleteVehicle(id)
      console.log(`✅ 成功删除车辆 ${id}`)
      return true
    } catch (error) {
      console.error(`❌ 删除车辆 ${id} 失败:`, error)
      throw error
    }
  }

  // 获取本地缓存的车辆（备用方案）
  private static getLocalVehicles(): Vehicle[] {
    try {
      const user = getUser()
      if (!user) {
        return []
      }

      const storageKey = `vehicles_${user.id}`
      const vehiclesStr = Taro.getStorageSync(storageKey)
      return vehiclesStr ? JSON.parse(vehiclesStr) : []
    } catch (error) {
      console.error('获取本地车辆数据失败:', error)
      return []
    }
  }

  // 初始化默认数据（仅用于演示，实际使用API）
  static async initializeDefaultData(): Promise<void> {
    if (!isAuthenticated()) {
      console.warn('用户未登录，跳过初始化默认数据')
      return
    }

    try {
      const existingVehicles = await this.getVehicles()
      
      if (existingVehicles.length === 0) {
        console.log('🚗 检测到无车辆数据，但使用真实API，不初始化默认数据')
        // 在真实API模式下，不需要初始化默认数据
        // 用户需要手动添加车辆
      }
    } catch (error) {
      console.error('检查车辆数据失败:', error)
    }
  }
}

// 导出兼容的函数（保持向后兼容）
export const getVehicles = () => VehicleService.getVehicles()
export const getVehicleById = (id: number) => VehicleService.getVehicleById(id)
export const addVehicle = (vehicleData: Omit<Vehicle, 'id' | 'createdAt' | 'updatedAt'>) => 
  VehicleService.addVehicle(vehicleData)
export const updateVehicle = (id: number, vehicleData: Partial<Omit<Vehicle, 'id' | 'createdAt'>>) => 
  VehicleService.updateVehicle(id, vehicleData)
export const deleteVehicle = (id: number) => VehicleService.deleteVehicle(id)
export const initializeDefaultData = () => VehicleService.initializeDefaultData() 