import Taro from '@tarojs/taro'
import { getUser, isAuthenticated, getToken } from './auth'

// API基础配置
const API_BASE_URL = 'https://carsave.lijiangtaobbd.online/api'

// 车辆接口
export interface Vehicle {
  id: number
  name: string
  mileage: number
  manufacturingDate: string
  plateNumber: string
  createdAt: string
  updatedAt?: string
}

// 后端车辆数据接口
interface ApiVehicle {
  id: number
  name: string
  mileage: number
  manufacturing_date: string
  plate_number: string
  image?: string
  created_at: string
  updated_at: string
}

// API请求封装
export const apiRequest = async (url: string, options: any = {}) => {
  const token = getToken()
  
  const requestOptions = {
    url: `${API_BASE_URL}${url}`,
    method: options.method || 'GET',
    header: {
      'Content-Type': 'application/json',
      ...(token ? { 'Authorization': `Bearer ${token}` } : {})
    },
    ...options
  }

  try {
    const response = await Taro.request(requestOptions)
    
    if (response.statusCode >= 200 && response.statusCode < 300) {
      return response.data
    } else {
      throw new Error(`API请求失败: ${response.statusCode}`)
    }
  } catch (error) {
    throw error
  }
}

// 数据格式转换：API -> 本地
const convertApiToLocal = (apiVehicle: ApiVehicle): Vehicle => ({
  id: apiVehicle.id,
  name: apiVehicle.name,
  mileage: apiVehicle.mileage,
  manufacturingDate: apiVehicle.manufacturing_date,
  plateNumber: apiVehicle.plate_number,
  createdAt: apiVehicle.created_at,
  updatedAt: apiVehicle.updated_at
})

// 数据格式转换：本地 -> API
const convertLocalToApi = (vehicle: Partial<Vehicle>) => {
  const apiData: any = {}
  if (vehicle.name !== undefined) apiData.name = vehicle.name
  if (vehicle.mileage !== undefined) apiData.mileage = vehicle.mileage
  if (vehicle.manufacturingDate !== undefined) apiData.manufacturing_date = vehicle.manufacturingDate
  if (vehicle.plateNumber !== undefined) apiData.plate_number = vehicle.plateNumber
  return apiData
}

// 获取本地缓存的车辆（备用方案）
const getLocalVehicles = (): Vehicle[] => {
  try {
    const user = getUser()
    if (!user) return []

    const storageKey = `vehicles_${user.id}`
    const vehiclesStr = Taro.getStorageSync(storageKey)
    return vehiclesStr ? JSON.parse(vehiclesStr) : []
  } catch (error) {
    return []
  }
}

// 获取所有车辆（优先使用API）
export const getVehicles = async (): Promise<Vehicle[]> => {
  if (!isAuthenticated()) {
    return []
  }

  try {
    const apiVehicles: ApiVehicle[] = await apiRequest('/vehicles')
    
    const vehicles = apiVehicles.map(convertApiToLocal)
    return vehicles
  } catch (error) {
    return getLocalVehicles()
  }
}

// 根据ID获取车辆
export const getVehicleById = async (id: number): Promise<Vehicle | null> => {
  if (!isAuthenticated()) {
    return null
  }

  try {
    const apiVehicle: ApiVehicle = await apiRequest(`/vehicles/${id}`)
    return convertApiToLocal(apiVehicle)
  } catch (error) {
    return null
  }
}

// 添加车辆
export const addVehicle = async (vehicleData: Omit<Vehicle, 'id' | 'createdAt' | 'updatedAt'>): Promise<Vehicle> => {
  if (!isAuthenticated()) {
    throw new Error('用户未登录，无法添加车辆')
  }

  try {
    const apiData = convertLocalToApi(vehicleData)
    const apiVehicle: ApiVehicle = await apiRequest('/vehicles', {
      method: 'POST',
      data: apiData
    })
    
    const newVehicle = convertApiToLocal(apiVehicle)
    return newVehicle
  } catch (error) {
    throw new Error('添加车辆失败，请检查输入信息')
  }
}

// 更新车辆
export const updateVehicle = async (id: number, vehicleData: Partial<Omit<Vehicle, 'id' | 'createdAt'>>): Promise<Vehicle | null> => {
  if (!isAuthenticated()) {
    throw new Error('用户未登录，无法更新车辆')
  }

  try {
    const apiData = convertLocalToApi(vehicleData)
    const apiVehicle: ApiVehicle = await apiRequest(`/vehicles/${id}`, {
      method: 'PUT',
      data: apiData
    })
    
    const updatedVehicle = convertApiToLocal(apiVehicle)
    return updatedVehicle
  } catch (error) {
    throw new Error('更新车辆失败，请检查输入信息')
  }
}

// 删除车辆
export const deleteVehicle = async (id: number): Promise<boolean> => {
  if (!isAuthenticated()) {
    throw new Error('用户未登录，无法删除车辆')
  }

  try {
    await apiRequest(`/vehicles/${id}`, { method: 'DELETE' })
    return true
  } catch (error) {
    throw new Error('删除车辆失败，请稍后重试')
  }
}

// 初始化默认数据（在API模式下不需要）
export const initializeDefaultData = async (): Promise<void> => {
  if (!isAuthenticated()) {
    return
  }

  try {
    const existingVehicles = await getVehicles()
    
    if (existingVehicles.length === 0) {
      // 在真实API模式下，不需要初始化默认数据
    }
  } catch (error) {
  }
}

// 以下是保持向后兼容的旧函数（已废弃，但保留以防万一）
const STORAGE_KEYS = {
  VEHICLES: 'vehicles',
  VEHICLE_ID_COUNTER: 'vehicleIdCounter'
}

const getUserStorageKey = (baseKey: string): string => {
  const user = getUser()
  if (!user) {
    throw new Error('用户未登录，无法访问数据')
  }
  return `${baseKey}_${user.id}`
}

const saveVehicles = (vehicles: Vehicle[]): void => {
  try {
    const userVehiclesKey = getUserStorageKey(STORAGE_KEYS.VEHICLES)
    Taro.setStorageSync(userVehiclesKey, JSON.stringify(vehicles))
  } catch (error) {
    throw new Error('保存失败')
  }
}

const getNextVehicleId = (): number => {
  try {
    const userCounterKey = getUserStorageKey(STORAGE_KEYS.VEHICLE_ID_COUNTER)
    const currentId = Taro.getStorageSync(userCounterKey) || 0
    const nextId = currentId + 1
    Taro.setStorageSync(userCounterKey, nextId)
    return nextId
  } catch (error) {
    return Date.now()
  }
} 