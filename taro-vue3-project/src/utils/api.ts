import Taro from '@tarojs/taro'
import { getToken } from './auth'

// API基础配置
const API_BASE_URL = 'https://carsave.lijiangtaobbd.online/api'

// 车辆数据接口
export interface Vehicle {
  id: number
  name: string
  mileage: number
  manufacturing_date: string // 后端使用snake_case
  plate_number: string
  image?: string
  created_at: string
  updated_at: string
}

// 前端车辆数据接口（camelCase）
export interface VehicleData {
  id?: number
  name: string
  mileage: number
  manufacturingDate: string
  plateNumber: string
  image?: string
}

// API请求封装
class ApiClient {
  private baseURL: string

  constructor(baseURL: string) {
    this.baseURL = baseURL
  }

  // 通用请求方法
  private async request<T>(
    url: string,
    options: {
      method: 'GET' | 'POST' | 'PUT' | 'DELETE'
      data?: any
      params?: Record<string, any>
    }
  ): Promise<T> {
    const token = getToken()
    
    const requestOptions: any = {
      url: `${this.baseURL}${url}`,
      method: options.method,
      header: {
        'Content-Type': 'application/json',
        ...(token ? { 'Authorization': `Bearer ${token}` } : {})
      }
    }

    // 添加请求数据
    if (options.data) {
      requestOptions.data = options.data
    }

    // 添加查询参数
    if (options.params) {
      const queryString = Object.keys(options.params)
        .map(key => `${encodeURIComponent(key)}=${encodeURIComponent(options.params![key])}`)
        .join('&')
      requestOptions.url += `?${queryString}`
    }

    try {
      const response = await Taro.request(requestOptions)
      
      if (response.statusCode >= 200 && response.statusCode < 300) {
        return response.data as T
      } else {
        throw new Error(`API请求失败: ${response.statusCode} ${JSON.stringify(response.data)}`)
      }
    } catch (error) {
      throw error
    }
  }

  // GET请求
  async get<T>(url: string, params?: Record<string, any>): Promise<T> {
    return this.request<T>(url, { method: 'GET', params })
  }

  // POST请求
  async post<T>(url: string, data?: any): Promise<T> {
    return this.request<T>(url, { method: 'POST', data })
  }

  // PUT请求
  async put<T>(url: string, data?: any): Promise<T> {
    return this.request<T>(url, { method: 'PUT', data })
  }

  // DELETE请求
  async delete<T>(url: string): Promise<T> {
    return this.request<T>(url, { method: 'DELETE' })
  }
}

// 创建API客户端实例
const apiClient = new ApiClient(API_BASE_URL)

// 车辆API服务
export class VehicleApiService {
  // 获取车辆列表
  static async getVehicles(): Promise<VehicleData[]> {
    try {
      const vehicles = await apiClient.get<Vehicle[]>('/vehicles')
      
      // 将后端数据格式转换为前端格式
      return vehicles.map(vehicle => ({
        id: vehicle.id,
        name: vehicle.name,
        mileage: vehicle.mileage,
        manufacturingDate: vehicle.manufacturing_date,
        plateNumber: vehicle.plate_number,
        image: vehicle.image
      }))
    } catch (error) {
      throw new Error('获取车辆列表失败，请检查网络连接')
    }
  }

  // 获取单个车辆
  static async getVehicleById(id: number): Promise<VehicleData | null> {
    try {
      const vehicle = await apiClient.get<Vehicle>(`/vehicles/${id}`)
      
      return {
        id: vehicle.id,
        name: vehicle.name,
        mileage: vehicle.mileage,
        manufacturingDate: vehicle.manufacturing_date,
        plateNumber: vehicle.plate_number,
        image: vehicle.image
      }
    } catch (error) {
      return null
    }
  }

  // 添加车辆
  static async addVehicle(vehicleData: Omit<VehicleData, 'id'>): Promise<VehicleData> {
    try {
      // 将前端数据格式转换为后端格式
      const payload = {
        name: vehicleData.name,
        mileage: vehicleData.mileage,
        manufacturing_date: vehicleData.manufacturingDate,
        plate_number: vehicleData.plateNumber,
        image: vehicleData.image
      }

      const vehicle = await apiClient.post<Vehicle>('/vehicles', payload)
      
      return {
        id: vehicle.id,
        name: vehicle.name,
        mileage: vehicle.mileage,
        manufacturingDate: vehicle.manufacturing_date,
        plateNumber: vehicle.plate_number,
        image: vehicle.image
      }
    } catch (error) {
      throw new Error('添加车辆失败，请检查输入信息')
    }
  }

  // 更新车辆
  static async updateVehicle(id: number, vehicleData: Partial<Omit<VehicleData, 'id'>>): Promise<VehicleData> {
    try {
      // 将前端数据格式转换为后端格式
      const payload: any = {}
      if (vehicleData.name !== undefined) payload.name = vehicleData.name
      if (vehicleData.mileage !== undefined) payload.mileage = vehicleData.mileage
      if (vehicleData.manufacturingDate !== undefined) payload.manufacturing_date = vehicleData.manufacturingDate
      if (vehicleData.plateNumber !== undefined) payload.plate_number = vehicleData.plateNumber
      if (vehicleData.image !== undefined) payload.image = vehicleData.image

      const vehicle = await apiClient.put<Vehicle>(`/vehicles/${id}`, payload)
      
      return {
        id: vehicle.id,
        name: vehicle.name,
        mileage: vehicle.mileage,
        manufacturingDate: vehicle.manufacturing_date,
        plateNumber: vehicle.plate_number,
        image: vehicle.image
      }
    } catch (error) {
      throw new Error('更新车辆失败，请检查输入信息')
    }
  }

  // 删除车辆
  static async deleteVehicle(id: number): Promise<void> {
    try {
      await apiClient.delete(`/vehicles/${id}`)
    } catch (error) {
      throw new Error('删除车辆失败，请稍后重试')
    }
  }
}

export default apiClient 