<template>
  <div class="login-page">
    <h2>车保管家 - 登录</h2>
    <form @submit.prevent="handleLogin">
      <div class="form-group">
        <label for="email">邮箱:</label>
        <input
          type="email"
          id="email"
          v-model="email"
          required
          :disabled="loading"
          class="form-control"
          placeholder="请输入邮箱地址"
        />
      </div>
      <div class="form-group">
        <label for="password">密码:</label>
        <div class="password-input">
          <input
            :type="showPassword ? 'text' : 'password'"
            id="password"
            v-model="password"
            required
            :disabled="loading"
            class="form-control"
            placeholder="请输入密码"
          />
          <button
            type="button"
            class="toggle-password"
            @click="showPassword = !showPassword"
          >
            <i :class="showPassword ? 'fas fa-eye-slash' : 'fas fa-eye'"></i>
          </button>
        </div>
      </div>
      <div class="form-links">
        <router-link to="/forgot-password" class="forgot-password">
          忘记密码？
        </router-link>
      </div>
      <div v-if="error" class="error-message">{{ error }}</div>
      <button type="submit" :disabled="loading" class="submit-button">
        {{ loading ? "登录中..." : "登录" }}
      </button>
      <div class="register-link">
        还没有账号？
        <router-link to="/register">立即注册</router-link>
      </div>
    </form>
  </div>
</template>

<script setup>
import { ref } from "vue";
import { useRouter } from "vue-router";
import { useAuthStore } from "@/store/auth";
import { debounce } from "lodash-es";

const email = ref("");
const password = ref("");
const loading = ref(false);
const error = ref(null);
const showPassword = ref(false);
const router = useRouter();
const authStore = useAuthStore();

const handleLogin = debounce(async () => {
  if (!email.value || !password.value) {
    error.value = "请填写所有必填项";
    return;
  }

  if (loading.value) return; // 防止重复提交

  loading.value = true;
  error.value = null;

  try {
    const success = await authStore.login({
      email: email.value.trim(),
      password: password.value,
    });

    if (success) {
      const redirectPath = router.currentRoute.value.query.redirect || "/";
      router.push(redirectPath);
    } else {
      error.value = authStore.error || "登录失败，请检查邮箱和密码";
    }
  } catch (e) {
    console.error("登录失败:", e);
    error.value = "登录时发生错误，请稍后重试";
  } finally {
    loading.value = false;
  }
}, 300); // 300ms 的防抖时间
</script>

<style scoped>
.login-page {
  max-width: 400px;
  margin: 50px auto;
  padding: 20px;
  background: #fff;
  border-radius: 8px;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.1);
}

h2 {
  text-align: center;
  color: #333;
  margin-bottom: 30px;
}

.form-group {
  margin-bottom: 20px;
}

label {
  display: block;
  margin-bottom: 8px;
  color: #555;
  font-weight: 500;
}

.form-control {
  width: 100%;
  padding: 10px;
  border: 1px solid #ddd;
  border-radius: 4px;
  font-size: 16px;
  transition: border-color 0.3s;
}

.form-control:focus {
  border-color: #007bff;
  outline: none;
  box-shadow: 0 0 0 2px rgba(0, 123, 255, 0.25);
}

.password-input {
  position: relative;
}

.toggle-password {
  position: absolute;
  right: 10px;
  top: 50%;
  transform: translateY(-50%);
  background: none;
  border: none;
  cursor: pointer;
  color: #666;
}

.form-links {
  text-align: right;
  margin-bottom: 20px;
}

.forgot-password {
  color: #007bff;
  text-decoration: none;
  font-size: 14px;
}

.forgot-password:hover {
  text-decoration: underline;
}

.error-message {
  color: #dc3545;
  margin-bottom: 15px;
  font-size: 14px;
  text-align: center;
}

.submit-button {
  width: 100%;
  padding: 12px;
  background-color: #007bff;
  color: white;
  border: none;
  border-radius: 4px;
  font-size: 16px;
  cursor: pointer;
  transition: background-color 0.3s;
}

.submit-button:hover:not(:disabled) {
  background-color: #0056b3;
}

.submit-button:disabled {
  background-color: #ccc;
  cursor: not-allowed;
}

.register-link {
  text-align: center;
  margin-top: 20px;
  font-size: 14px;
}

.register-link a {
  color: #007bff;
  text-decoration: none;
}

.register-link a:hover {
  text-decoration: underline;
}
</style>

