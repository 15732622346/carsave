import Taro from '@tarojs/taro'

// 认证相关接口
export interface User {
  id: number
  openid: string
  nickname?: string
  avatar?: string
  created_at: string
  updated_at: string
}

export interface AuthResponse {
  statusCode: number
  message: string
  data: {
    token: string
    user: User
  }
}

// API配置
const API_BASE_URL = 'https://carsave.lijiangtaobbd.online/api'
// const API_BASE_URL = 'http://localhost:3005/api' // 本地开发时使用

// 存储键名
const STORAGE_KEYS = {
  TOKEN: 'authToken',
  USER: 'userInfo'
}

// 获取存储的token
export const getToken = (): string | null => {
  try {
    return Taro.getStorageSync(STORAGE_KEYS.TOKEN) || null
  } catch (error) {
    console.error('获取token失败:', error)
    return null
  }
}

// 获取存储的用户信息
export const getUser = (): User | null => {
  try {
    const userStr = Taro.getStorageSync(STORAGE_KEYS.USER)
    return userStr ? JSON.parse(userStr) : null
  } catch (error) {
    console.error('获取用户信息失败:', error)
    return null
  }
}

// 保存认证信息
export const saveAuthData = (token: string, user: User): void => {
  try {
    Taro.setStorageSync(STORAGE_KEYS.TOKEN, token)
    Taro.setStorageSync(STORAGE_KEYS.USER, JSON.stringify(user))
  } catch (error) {
    console.error('保存认证信息失败:', error)
    throw new Error('保存认证信息失败')
  }
}

// 清除认证信息
export const clearAuthData = (): void => {
  try {
    Taro.removeStorageSync(STORAGE_KEYS.TOKEN)
    Taro.removeStorageSync(STORAGE_KEYS.USER)
  } catch (error) {
    console.error('清除认证信息失败:', error)
  }
}

// 检查是否已登录
export const isAuthenticated = (): boolean => {
  const token = getToken()
  const user = getUser()
  return !!(token && user)
}

// 微信登录
export const wechatLogin = async (): Promise<{ success: boolean; message: string; user?: User }> => {
  try {
    // 1. 获取微信登录code
    const loginResult = await Taro.login()
    
    if (!loginResult.code) {
      throw new Error('获取微信登录code失败')
    }

    // 2. 发送code到后端换取token
    const response = await Taro.request({
      url: `${API_BASE_URL}/auth/wx-login`,
      method: 'POST',
      data: {
        code: loginResult.code
      },
      header: {
        'Content-Type': 'application/json'
      }
    })

    if (response.statusCode === 200 && response.data) {
      const authResponse = response.data as AuthResponse
      
      if (authResponse.statusCode === 200 && authResponse.data) {
        const { token, user } = authResponse.data
        
        // 3. 保存认证信息
        saveAuthData(token, user)
        
        return {
          success: true,
          message: '登录成功',
          user
        }
      } else {
        throw new Error(authResponse.message || '登录失败')
      }
    } else {
      throw new Error('服务器响应异常')
    }

  } catch (error) {
    console.error('微信登录失败:', error)
    
    let message = '登录失败'
    if (error instanceof Error) {
      message = error.message
    } else if (typeof error === 'string') {
      message = error
    }

    return {
      success: false,
      message
    }
  }
}

// 退出登录
export const logout = (): void => {
  clearAuthData()
}

// 自动登录检查
export const checkAutoLogin = (): { isLoggedIn: boolean; user?: User } => {
  const token = getToken()
  const user = getUser()
  
  if (token && user) {
    return {
      isLoggedIn: true,
      user
    }
  }
  
  return {
    isLoggedIn: false
  }
}

// 创建带认证的请求
export const createAuthenticatedRequest = async (options: {
  url: string
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE'
  data?: any
  header?: Record<string, string>
}) => {
  const token = getToken()
  
  if (!token) {
    throw new Error('用户未登录')
  }

  const defaultHeader = {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${token}`
  }

  return await Taro.request({
    url: `${API_BASE_URL}${options.url}`,
    method: options.method || 'GET',
    data: options.data,
    header: {
      ...defaultHeader,
      ...options.header
    }
  })
} 