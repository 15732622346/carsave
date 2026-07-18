import { defineStore } from "pinia";
import apiClient from "../utils/api.js";
// import jwt_decode from 'jwt-decode'; // 如果需要解码JWT获取用户信息，可以引入，但需要安装

// Export a simple test function (No longer used, removing)
// export const testExport = () => {
//   console.log("--- testExport function from auth.js executed ---");
// };

// testExport(); // Test import execution
// console.log("--- testExport function from auth.js executed ---");

export const useAuthStore = defineStore("auth", {
  state: () => ({
    user: null, // 存储用户信息，如 id, nickname, openid (不含token)
    token: localStorage.getItem("authToken") || null, // 从 localStorage 初始化 token
    isLoading: false,
    error: null,
  }),
  getters: {
    isAuthenticated: (state) => !!state.token, // 基于 token 判断认证状态
    // getUser: (state) => state.user, // 如果需要获取用户信息
  },
  actions: {
    setAuthData(token, user) {
      this.token = token;
      this.user = user;
      if (token) {
        localStorage.setItem("authToken", token);
        apiClient.defaults.headers.common["Authorization"] = `Bearer ${token}`;
      } else {
        localStorage.removeItem("authToken");
        delete apiClient.defaults.headers.common["Authorization"];
      }
    },
    // login action 现在需要调用 setAuthData
    async login(credentials) {
      this.isLoading = true;
      this.error = null;
      try {
        const response = await apiClient.post("/auth/login", credentials);
        const { data } = response.data;
        if (data && data.token && data.user) {
          this.setAuthData(data.token, data.user);
          return true;
        } else {
          this.error = "登录响应格式错误";
          this.setAuthData(null, null);
          return false;
        }
      } catch (error) {
        console.error("登录失败:", error.response?.data?.message || error.message);
        this.error = error.response?.data?.message || "登录失败，请稍后重试";
        this.setAuthData(null, null);
        return false;
      } finally {
        this.isLoading = false;
      }
    },
    async register(userInfo) {
      this.isLoading = true;
      this.error = null;
      // console.log("AuthStore: 尝试注册", userInfo);
      try {
        // console.log("AuthStore: 模拟注册成功，用户数据:", userInfo);
        await apiClient.post("/auth/register", userInfo);
        // No need to login after register, user needs to login manually
        alert("注册成功！请使用您注册的凭证登录。");
        return true;
      } catch (error) {
        console.error("注册失败:", error.response?.data?.message || error.message);
        this.error = error.response?.data?.message || "注册失败，请稍后再试";
        return false;
      } finally {
        this.isLoading = false;
      }
    },
    async forgotPassword(email) {
      this.isLoading = true;
      this.error = null;
      try {
        await apiClient.post("/auth/forgot-password", { email });
        return true;
      } catch (error) {
        console.error("发送重置密码邮件失败:", error.response?.data?.message || error.message);
        this.error = "发送重置密码邮件失败，请稍后重试";
        return false;
      } finally {
        this.isLoading = false;
      }
    },
    async resetPassword(email, code, newPassword) {
      this.isLoading = true;
      this.error = null;
      try {
        await apiClient.post("/auth/reset-password", {
          email,
          code,
          newPassword,
        });
        return true;
      } catch (error) {
        console.error("重置密码失败:", error.response?.data?.message || error.message);
        this.error = "重置密码失败，请检查验证码是否正确";
        return false;
      } finally {
        this.isLoading = false;
      }
    },
    async changePassword(oldPassword, newPassword) {
      this.isLoading = true;
      this.error = null;
      try {
        await apiClient.post("/auth/change-password", {
          oldPassword,
          newPassword,
        });
        return true;
      } catch (error) {
        console.error("修改密码失败:", error.response?.data?.message || error.message);
        this.error = "修改密码失败，请检查旧密码是否正确";
        return false;
      } finally {
        this.isLoading = false;
      }
    },
    logout() {
      this.setAuthData(null, null);
    },
    // 可以在这里添加一个 action 来初始化/尝试自动登录
    tryAutoLogin() {
      // console.log("AuthStore: tryAutoLogin called.");
      const token = localStorage.getItem("authToken");
      // const userString = localStorage.getItem("user"); //不再单独存储user string，从token解析
      if (token) {
        // console.log(
        //   "AuthStore: Token found in localStorage, attempting to validate and set user.",
        // );
        try {
          // Decode token to get user info and expiry
          // this.user = JSON.parse(userString);
          // this.token = token; // Already set by setAuthData in login or if token is directly set
        } catch (error) {
          console.error(
            "AuthStore: Error decoding token or user data during auto-login:",
            error,
          );
          this.logout(); // Clear invalid token/user data
        }
      } else {
        // console.log("AuthStore: No token found in localStorage.");
      }
    },
    clearError() {
      this.error = null;
      // console.log("AuthStore: Error cleared.");
    },
  },
});

// Add console log at the end of the file execution (Removing this debug log)
// console.log(
//   "--- src/store/auth.js executed --- typeof useAuthStore here:",
//   typeof useAuthStore,
//   useAuthStore,
// );
