<template>
  <view class="login-container">
    <view class="login-box">
      <image class="logo" src="/static/logo.png" mode="aspectFit"></image>
      <!-- 您可以将此路径替换为您的logo -->
      <text class="title">车保管家</text>
      <text class="subtitle">请授权微信登录以继续</text>
      <button
        type="primary"
        class="login-button"
        @tap="initiateNativeLogin"
        :loading="authStore.isLoading || isWaitingForCode"
        :disabled="authStore.isLoading || isWaitingForCode"
      >
        微信授权登录
      </button>
      <text v-if="authStore.error" class="error-message">{{
        authStore.error
      }}</text>
      <text v-if="loginStatusMessage" class="status-message">{{
        loginStatusMessage
      }}</text>
    </view>
  </view>
</template>

<script setup>
import { ref, onMounted, onUnmounted } from "vue";
import { useAuthStore } from "../store/auth"; // 确保路径正确
import { useRouter } from "vue-router";
// import { storeToRefs } from 'pinia'; // 如果需要直接在模板中使用解构的 isLoading, error
// 移除 @dcloudio/uni-app 的导入，onShow 和 onUnmounted 若作为页面生命周期，在小程序中通常直接定义或由特定框架处理
// import { onShow, onUnmounted } from '@dcloudio/uni-app';

const authStore = useAuthStore();
const router = useRouter();
const loginStatusMessage = ref("");
const isWaitingForCode = ref(false);

// 检查是否在小程序环境中
const isMiniProgram =
  window.__wxjs_environment === "miniprogram" ||
  /miniprogram/.test(navigator.userAgent.toLowerCase());

// 初始化小程序登录
const initiateNativeLogin = async () => {
  if (!isMiniProgram) {
    loginStatusMessage.value = "请在微信小程序中使用此功能";
    return;
  }

  try {
    isWaitingForCode.value = true;
    loginStatusMessage.value = "正在获取授权...";

    // 通知小程序需要登录
    if (window.wx && window.wx.miniProgram) {
      window.wx.miniProgram.postMessage({
        data: {
          action: "requestWxLogin",
        },
      });
    } else {
      throw new Error("小程序环境不可用");
    }
  } catch (error) {
    console.error("登录初始化失败:", error);
    loginStatusMessage.value = "登录初始化失败，请重试";
    isWaitingForCode.value = false;
  }
};

// 处理来自小程序的消息
const handleNativeCodeResponse = async (event) => {
  if (event && event.data) {
    const { action, code, error } = event.data;

    if (action === "wxLoginResponse") {
      if (code) {
        try {
          loginStatusMessage.value = "正在登录...";
          const success = await authStore.wechatLogin(code);

          if (success) {
            loginStatusMessage.value = "登录成功！";
            // 通知小程序登录成功
            if (window.wx && window.wx.miniProgram) {
              window.wx.miniProgram.postMessage({
                data: {
                  action: "loginSuccess",
                  data: {
                    token: authStore.accessToken,
                  },
                },
              });
            }
            // 获取重定向地址
            const redirect = router.currentRoute.value.query.redirect || "/";
            router.replace(redirect);
          } else {
            loginStatusMessage.value =
              "登录失败：" + (authStore.error || "未知错误");
          }
        } catch (err) {
          console.error("登录处理失败:", err);
          loginStatusMessage.value = "登录处理失败，请重试";
        }
      } else if (error) {
        loginStatusMessage.value = "授权失败：" + error;
      }
      isWaitingForCode.value = false;
    }
  }
};

onMounted(() => {
  window.addEventListener("message", handleNativeCodeResponse);

  // 检查 URL 中是否有 code 参数
  const urlParams = new URLSearchParams(window.location.search);
  const code = urlParams.get("code");

  if (code) {
    // 清理 URL 中的 code 和 state (如果存在)
    // 打印获取到的 code
    // console.log("从 URL 获取到 code:", code);

    handleLogin(code);
  } else if (authStore.isAuthenticated) {
    const redirect = router.currentRoute.value.query.redirect || "/";
    router.replace(redirect);
  }
});

// 处理登录逻辑
const handleLogin = async (code) => {
  try {
    loginStatusMessage.value = "正在登录...";
    const success = await authStore.wechatLogin(code);

    if (success) {
      loginStatusMessage.value = "登录成功！";
      // 通知小程序登录成功
      if (window.wx && window.wx.miniProgram) {
        window.wx.miniProgram.postMessage({
          data: {
            action: "loginSuccess",
            data: {
              token: authStore.accessToken,
            },
          },
        });
      }
      // 获取重定向地址
      const redirect = router.currentRoute.value.query.redirect || "/";
      router.replace(redirect);
    } else {
      loginStatusMessage.value = "登录失败：" + (authStore.error || "未知错误");
    }
  } catch (err) {
    console.error("登录处理失败:", err);
    loginStatusMessage.value = "登录处理失败，请重试";
  }
};

onUnmounted(() => {
  window.removeEventListener("message", handleNativeCodeResponse);
  if (authStore) {
    authStore.error = null;
  }
  loginStatusMessage.value = "";
  isWaitingForCode.value = false;
});
</script>

<style scoped>
.login-container {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 100vh;
  /* background-color: #f4f4f4; */ /* 可以根据您的设计调整背景色 */
}

.login-box {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 30px;
  background-color: #ffffff;
  border-radius: 12px;
  box-shadow: 0 6px 20px rgba(0, 0, 0, 0.08);
  width: calc(100% - 60px); /* 左右留边距 */
  max-width: 400px;
  box-sizing: border-box;
}

.logo {
  width: 80px;
  height: 80px;
  margin-bottom: 25px;
}

.title {
  font-size: 22px; /* 小程序中字体不宜过大 */
  font-weight: 500; /* 微信小程序iOS端bold效果可能不明显，可尝试用数字 */
  color: #333333;
  margin-bottom: 8px;
}

.subtitle {
  font-size: 15px;
  color: #888888;
  margin-bottom: 35px;
  text-align: center;
}

.login-button {
  width: 100%;
  height: 48px; /* 增大按钮高度 */
  line-height: 48px; /* 使文字垂直居中 */
  margin-top: 10px;
  background-color: #07c160; /* 微信绿 */
  color: white;
  font-size: 17px;
  border-radius: 24px; /* 圆角按钮 */
}
.login-button::after {
  /* 移除 uni-app 按钮默认边框 */
  border: none;
}

.status-message,
.error-message {
  margin-top: 20px;
  color: #e64340; /* 错误红色 */
  font-size: 14px;
  text-align: center;
}
.status-message {
  color: #555555;
}
</style>
