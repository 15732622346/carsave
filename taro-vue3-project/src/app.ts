import { createApp } from 'vue'
import { wechatLogin, checkAutoLogin } from './utils/auth'
import './app.css'

const App = createApp({
  onShow() {
    console.log('App onShow.')
  },
  
  async onLaunch() {
    console.log('App onLaunch.')
    
    // 自动登录逻辑
    await this.handleAutoLogin()
  },
  
  methods: {
    async handleAutoLogin() {
      try {
        // 1. 检查是否已有登录信息
        const autoLoginResult = checkAutoLogin()
        
        if (autoLoginResult.isLoggedIn) {
          console.log('发现已保存的登录信息，用户已登录:', autoLoginResult.user && autoLoginResult.user.openid)
          return
        }
        
        // 2. 没有登录信息，执行微信自动登录
        console.log('开始微信自动登录...')
        const loginResult = await wechatLogin()
        
        if (loginResult.success) {
          console.log('微信自动登录成功:', loginResult.user && loginResult.user.openid)
        } else {
          console.error('微信自动登录失败:', loginResult.message)
          // 这里可以选择显示错误提示或重试
        }
        
      } catch (error) {
        console.error('自动登录过程出错:', error)
      }
    }
  }
})

export default App
