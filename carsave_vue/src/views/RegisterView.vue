<template>
  <div class="register-page">
    <h2>车保管家 - 注册</h2>
    <form @submit.prevent="handleRegister">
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
          @input="validateEmail"
          @blur="validateEmail"
        />
        <div v-if="emailError" class="input-error">{{ emailError }}</div>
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
            placeholder="请输入密码(至少6位)"
            @input="validatePassword"
            @blur="validatePassword"
          />
          <button
            type="button"
            class="toggle-password"
            @click="showPassword = !showPassword"
          >
            <i :class="showPassword ? 'fas fa-eye-slash' : 'fas fa-eye'"></i>
          </button>
        </div>
        <div v-if="passwordError" class="input-error">{{ passwordError }}</div>
      </div>
      <div class="form-group">
        <label for="confirmPassword">确认密码:</label>
        <div class="password-input">
          <input
            :type="showConfirmPassword ? 'text' : 'password'"
            id="confirmPassword"
            v-model="confirmPassword"
            required
            :disabled="loading"
            class="form-control"
            placeholder="请再次输入密码"
            @input="validateConfirmPassword"
            @blur="validateConfirmPassword"
          />
          <button
            type="button"
            class="toggle-password"
            @click="showConfirmPassword = !showConfirmPassword"
          >
            <i :class="showConfirmPassword ? 'fas fa-eye-slash' : 'fas fa-eye'"></i>
          </button>
        </div>
        <div v-if="confirmPasswordError" class="input-error">{{ confirmPasswordError }}</div>
      </div>
      <!-- 自定义滑块验证码区域 -->
      <div class="slider-captcha" v-if="!sliderPassed" style="display: flex; flex-direction: column; align-items: center;">
        <SimpleSliderCaptcha
          :img="currentImg"
          :width="310"
          :height="155"
          @success="onSliderSuccess"
          @fail="onSliderFail"
          :key="captchaKey"
        />
        <div style="width: 100%; display: flex; justify-content: center; margin-top: 24px;">
          <button type="button" class="refresh-captcha" @click="refreshCaptcha">换一张</button>
        </div>
      </div>
      <div v-if="error" class="error-message">{{ error }}</div>
      <button type="submit" :disabled="loading || !sliderPassed || hasError" class="submit-button">
        {{ loading ? "注册中..." : "注册" }}
      </button>
      <div class="login-link">
        已有账号？
        <router-link to="/login">立即登录</router-link>
      </div>
    </form> 
  </div>
</template>

<script setup>
import { ref, computed, watch } from "vue";
import { useRouter } from "vue-router";
import SimpleSliderCaptcha from "@/components/SimpleSliderCaptcha.vue";
import { authApi } from "@/api/auth";

const router = useRouter();
const email = ref("");
const password = ref("");
const confirmPassword = ref("");
const loading = ref(false);
const error = ref(null);
const showPassword = ref(false);
const showConfirmPassword = ref(false);
const sliderPassed = ref(false);

// 分项错误提示
const emailError = ref("");
const passwordError = ref("");
const confirmPasswordError = ref("");

const hasError = computed(() => {
  return (
    !!emailError.value ||
    !!passwordError.value ||
    !!confirmPasswordError.value ||
    !email.value ||
    !password.value ||
    !confirmPassword.value
  );
});

const validateEmail = () => {
  if (!email.value) {
    emailError.value = "请输入邮箱地址";
  } else if (!/^\S+@\S+\.\S+$/.test(email.value)) {
    emailError.value = "请输入有效的邮箱地址";
  } else {
    emailError.value = "";
  }
};

const validatePassword = () => {
  if (!password.value) {
    passwordError.value = "请输入密码";
  } else if (password.value.length < 6) {
    passwordError.value = "密码长度至少6位";
  } else {
    passwordError.value = "";
  }
  validateConfirmPassword();
};

const validateConfirmPassword = () => {
  if (!confirmPassword.value) {
    confirmPasswordError.value = "请再次输入密码";
  } else if (confirmPassword.value !== password.value) {
    confirmPasswordError.value = "两次输入的密码不一致";
  } else {
    confirmPasswordError.value = "";
  }
};

watch(email, validateEmail);
watch(password, validatePassword);
watch(confirmPassword, validateConfirmPassword);

const captchaImages = [
  "/ahmet-yuksek-NIHB3qVxU0E-unsplash.jpg",
  "/amanda-da-silva-2d8A3_x8HuE-unsplash.jpg",
  "/amanda-da-silva-2d8A3_x8HuE-unsplash (1).jpg",
  "/amanda-da-silva-VAxhaws05gw-unsplash.jpg",
  "/raymond-petrik-LbmPvppefN4-unsplash.jpg",
  "/raymond-petrik-qAqAivopzlE-unsplash.jpg",
  "/sharad-bhat-0CMkvZsrU3I-unsplash.jpg"
];
const currentImg = ref(captchaImages[Math.floor(Math.random() * captchaImages.length)]);
const captchaKey = ref(Date.now());
function refreshCaptcha() {
  let next;
  do {
    next = captchaImages[Math.floor(Math.random() * captchaImages.length)];
  } while (next === currentImg.value && captchaImages.length > 1);
  currentImg.value = next;
  captchaKey.value = Date.now(); // 强制重建组件
  sliderPassed.value = false;
  error.value = null;
}

const onSliderSuccess = () => {
  sliderPassed.value = true;
  error.value = null;
};

const onSliderFail = () => {
  sliderPassed.value = false;
  error.value = "滑块验证失败，请重试";
};

const validateForm = () => {
  validateEmail();
  validatePassword();
  validateConfirmPassword();
  if (emailError.value || passwordError.value || confirmPasswordError.value) {
    return false;
  }
  if (!sliderPassed.value) {
    error.value = "请完成滑块验证";
    return false;
  }
  return true;
};

const handleRegister = async () => {
  if (!validateForm()) {
    return;
  }
  loading.value = true;
  error.value = null;
  try {
    const result = await authApi.register(email.value.trim(), password.value);
    if (result.success) {
      // 注册成功，跳转到登录页
      router.push("/login");
    } else {
      error.value = result.message || "注册失败，请稍后重试";
    }
  } catch (e) {
    error.value = "注册时发生错误，请稍后重试";
  } finally {
    loading.value = false;
  }
};
</script>

<style scoped>
.register-page {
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
  border-color: #28a745;
  outline: none;
  box-shadow: 0 0 0 2px rgba(40, 167, 69, 0.25);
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
.slider-captcha {
  margin-bottom: 40px;
}
.error-message {
  color: #e74c3c;
  font-size: 14px;
  margin-top: 8px;
}
.submit-button {
  width: 100%;
  padding: 12px;
  background-color: #28a745;
  color: white;
  border: none;
  border-radius: 4px;
  font-size: 16px;
  cursor: pointer;
  transition: background-color 0.3s;
}
.submit-button:hover:not(:disabled) {
  background-color: #218838;
}
.submit-button:disabled {
  background-color: #ccc;
  cursor: not-allowed;
}
.login-link {
  text-align: center;
  margin-top: 20px;
  font-size: 14px;
}
.login-link a {
  color: #28a745;
  text-decoration: none;
}
.login-link a:hover {
  text-decoration: underline;
}
.input-error {
  color: #e74c3c;
  font-size: 13px;
  margin-top: 4px;
  margin-bottom: 4px;
}
.refresh-captcha {
  margin-top: 10px;
  background: #f5f5f5;
  border: none;
  color: #2196f3;
  border-radius: 4px;
  padding: 6px 16px;
  cursor: pointer;
  font-size: 14px;
  transition: background 0.2s;
}
.refresh-captcha:hover {
  background: #e3f2fd;
}
</style>
