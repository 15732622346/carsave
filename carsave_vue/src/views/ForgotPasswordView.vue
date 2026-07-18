<!-- ForgotPasswordView.vue -->
<template>
  <div class="forgot-password-page">
    <h2>忘记密码</h2>
    <form @submit.prevent="handleSubmit">
      <div class="form-group">
        <label for="email">邮箱:</label>
        <input
          type="email"
          id="email"
          v-model="email"
          required
          :disabled="loading"
          class="form-control"
          placeholder="请输入注册时使用的邮箱地址"
        />
      </div>
      <div v-if="codeSent" class="form-group">
        <label for="code">验证码:</label>
        <input
          type="text"
          id="code"
          v-model="code"
          required
          :disabled="loading"
          class="form-control"
          placeholder="请输入邮箱收到的验证码"
        />
      </div>
      <div v-if="codeSent" class="form-group">
        <label for="newPassword">新密码:</label>
        <div class="password-input">
          <input
            :type="showPassword ? 'text' : 'password'"
            id="newPassword"
            v-model="newPassword"
            required
            :disabled="loading"
            class="form-control"
            placeholder="请输入新密码(至少6位)"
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
      <div v-if="error" class="error-message">{{ error }}</div>
      <button type="submit" :disabled="loading" class="submit-button">
        {{ loading ? "处理中..." : codeSent ? "重置密码" : "发送验证码" }}
      </button>
      <div class="back-to-login">
        <router-link to="/login">返回登录</router-link>
      </div>
    </form>
  </div>
</template>

<script setup>
import { ref } from "vue";
import { useRouter } from "vue-router";
import { useAuthStore } from "@/store/auth";

const email = ref("");
const code = ref("");
const newPassword = ref("");
const loading = ref(false);
const error = ref(null);
const codeSent = ref(false);
const showPassword = ref(false);
const router = useRouter();
const authStore = useAuthStore();

const validateForm = () => {
  if (!email.value) {
    error.value = "请输入邮箱地址";
    return false;
  }

  if (!email.value.includes('@')) {
    error.value = "请输入有效的邮箱地址";
    return false;
  }

  if (codeSent.value) {
    if (!code.value) {
      error.value = "请输入验证码";
      return false;
    }
    if (!newPassword.value) {
      error.value = "请输入新密码";
      return false;
    }
    if (newPassword.value.length < 6) {
      error.value = "新密码长度至少6位";
      return false;
    }
  }

  return true;
};

const handleSubmit = async () => {
  if (!validateForm()) {
    return;
  }

  loading.value = true;
  error.value = null;

  try {
    if (!codeSent.value) {
      const success = await authStore.forgotPassword(email.value.trim());
      if (success) {
        codeSent.value = true;
      } else {
        error.value = authStore.error || "发送验证码失败，请稍后重试";
      }
    } else {
      const success = await authStore.resetPassword(
        email.value.trim(),
        code.value,
        newPassword.value
      );
      if (success) {
        router.push("/login");
      } else {
        error.value = authStore.error || "重置密码失败，请检查验证码是否正确";
      }
    }
  } catch (e) {
    console.error("操作失败:", e);
    error.value = "操作时发生错误，请稍后重试";
  } finally {
    loading.value = false;
  }
};
</script>

<style scoped>
.forgot-password-page {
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

.back-to-login {
  text-align: center;
  margin-top: 20px;
  font-size: 14px;
}

.back-to-login a {
  color: #007bff;
  text-decoration: none;
}

.back-to-login a:hover {
  text-decoration: underline;
}
</style> 