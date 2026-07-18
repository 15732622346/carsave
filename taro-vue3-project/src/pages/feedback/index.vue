<template>
  <view class="feedback-page">
    <view class="title">意见反馈</view>

    <view class="form-item">
      <textarea
        class="textarea"
        placeholder="请输入您的意见或建议（500字以内）"
        maxlength="500"
        :value="content"
        @input="onInput"
      />
    </view>

    <view v-if="error" class="error-text">{{ error }}</view>

    <button
      class="submit-btn"
      :loading="loading"
      :disabled="loading"
      @tap="handleSubmit"
    >{{ loading ? '提交中...' : '提交' }}</button>
  </view>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import Taro from '@tarojs/taro'
import { apiRequest } from '@/utils/storage'
import { getUser, isAuthenticated } from '@/utils/auth'

const content = ref('')
const loading = ref(false)
const error = ref('')

function onInput(e: any) {
  content.value = e.detail.value
}

async function handleSubmit() {
  if (!content.value.trim()) {
    error.value = '内容不能为空'
    return
  }
  if (content.value.length > 500) {
    error.value = '内容不能超过500字'
    return
  }
  if (!isAuthenticated()) {
    Taro.showToast({ title: '请先登录', icon: 'none' })
    return
  }
  loading.value = true
  error.value = ''
  try {
    const user = getUser()
    await apiRequest('/feedback', {
      method: 'POST',
      data: {
        user_id: user ? user.id : undefined,
        content: content.value.trim(),
      },
    })
    Taro.showToast({ title: '提交成功，感谢反馈！', icon: 'success' })
    content.value = ''
  } catch (e: any) {
    error.value = e && e.message ? e.message : '提交失败，请稍后重试'
  } finally {
    loading.value = false
  }
}
</script>

<style>
.feedback-page {
  padding: 40rpx;
}
.title {
  font-size: 36rpx;
  font-weight: bold;
  text-align: center;
  margin-bottom: 40rpx;
}
.form-item {
  margin-bottom: 32rpx;
}
.textarea {
  width: 100%;
  min-height: 240rpx;
  padding: 20rpx;
  background: #fff;
  border: 1px solid #e0e0e0;
  border-radius: 8rpx;
  box-sizing: border-box;
}
.error-text {
  color: #f00;
  margin-bottom: 24rpx;
  text-align: center;
}
.submit-btn {
  width: 100%;
  height: 88rpx;
  line-height: 88rpx;
  font-size: 32rpx;
  border-radius: 8rpx;
}
</style> 