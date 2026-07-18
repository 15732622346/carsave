// pages/index/index.ts
// const app = getApp<IAppOption>() // 如果需要 app 实例，取消此行注释

Page({
  data: {
    vueAppUrl: '', // 初始化为空
    isLoggedIn: false, // 新增登录状态
    loginMessage: '正在准备登录...', // 新增登录提示信息
    // 以下是原始 data 中可能存在的其他属性，如果不需要可以删除
    // motto: 'Hello World',
    // userInfo: {},
    // hasUserInfo: false,
    // canIUse: wx.canIUse('button.open-type.getUserInfo'),
    // canIUseGetUserProfile: false,
    // canIUseOpenData: wx.canIUse('open-data.type.userAvatarUrl') && wx.canIUse('open-data.type.userNickName')
  },

  onLoad() {
    this.setData({
      loginMessage: '正在登录...'
    });

    wx.login({
      success: res => {
        console.log('wx.login code:', res.code);
        if (res.code) {
          wx.request({
            url: 'https://carsave.lijiangtaobbd.online/api/auth/wx-login', // 已改为HTTPS
          //  url: 'http://localhost:3005/api/auth/wx-login', // 更老的本地配置 (这个原本就在)
            method: 'POST',
            data: {
              code: res.code
            },
            success: (loginRes: any) => {
              console.log('Backend login response:', loginRes);
              if (loginRes.statusCode === 200 && loginRes.data && loginRes.data.data && loginRes.data.data.token) {
                console.log('Login successful, token:', loginRes.data.data.token);
                wx.setStorageSync('token', loginRes.data.data.token);
                wx.setStorageSync('userInfo', loginRes.data.data.user); // 假设后端返回 user 对象
               // const vueBaseUrl = 'http://localhost:8080'; // 指向本地Vue应用开发服务器地址
                const vueBaseUrl = 'https://carsave.lijiangtaobbd.online'; // 线上Vue应用基础URL，已改为HTTPS
                const tokenForUrl = encodeURIComponent(loginRes.data.data.token);
                const finalVueAppUrl = `${vueBaseUrl}/?token=${tokenForUrl}`;
                // 如果Vue应用有路由，并且期望token传到特定页面，可以调整路径，例如：
                // const finalVueAppUrl = `${vueBaseUrl}/#/home?token=${tokenForUrl}`; // Hash模式示例
                // const finalVueAppUrl = `${vueBaseUrl}/home?token=${tokenForUrl}`; // History模式示例 (需Vue Router配置)

                this.setData({
                  isLoggedIn: true,
                  vueAppUrl: finalVueAppUrl, // Vue 应用的地址，携带token
                  loginMessage: '登录成功，正在加载应用...'
                });
              } else {
                const errMsg = loginRes.data && loginRes.data.message ? loginRes.data.message : '登录凭证无效或服务器错误';
                console.error('Login failed:', errMsg, loginRes);
      this.setData({
                  loginMessage: `登录失败: ${errMsg}`
                });
              }
    },
            fail: (err: any) => {
              // 增强错误日志，详细打印请求信息和错误内容
              const requestUrl = 'https://carsave.lijiangtaobbd.online/api/auth/wx-login';
              const requestData = { code: res.code };
              console.error('[登录请求失败]', {
                url: requestUrl,
                method: 'POST',
                data: requestData,
                errMsg: err && err.errMsg,
                err,
              });
              this.setData({
                loginMessage: `登录请求失败，请检查网络或联系管理员。\\nURL: ${requestUrl}\\n参数: ${JSON.stringify(requestData)}\\n错误: ${err && err.errMsg ? err.errMsg : JSON.stringify(err)}`
              });
            }
          });
        } else {
          console.error('wx.login failed! ' + res.errMsg);
          this.setData({
            loginMessage: '微信登录失败，无法获取code。'
          });
        }
      },
      fail: err => {
        console.error('wx.login API call failed:', err);
        this.setData({
          loginMessage: '调用微信登录接口失败。'
        });
      }
    });
  },

  // 可以保留或移除以下原有但在此次修改中未用到的方法和属性
  // bindViewTap() {
  //   // wx.navigateTo({
  //   //   url: '../logs/logs'
  //   // })
  // },
  // getUserProfile() {
  //   // ... 
  // },
  // getUserInfo(e: any) {
  //   // ...
  // }
});
