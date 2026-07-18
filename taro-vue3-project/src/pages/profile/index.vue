<template>
  <view class="my-page-view center-content">
    <!-- 操作按钮区域 -->
    <view class="actions-section">
      <view class="action-button donate-button" @tap="goToDonatePage">
        <text class="button-icon">💖</text>
        <text>支持我们</text>
      </view>
      <view class="action-button feedback-button" @tap="showFeedback">
        <text class="button-icon">📝</text>
        <text>意见反馈</text>
      </view>
    </view>
    <!-- 关于信息 -->
    <view class="about-section">
      <view class="about-item">
        <text class="about-label">应用版本</text>
        <text class="about-value">{{ appVersion }}</text>
      </view>
      <view class="about-item">
        <text class="about-label">作者微信</text>
        <text class="about-value">one_by_one_forever</text>
      </view>
      <view class="about-item">
        <text class="about-label">更新日期</text>
        <text class="about-value">2024-01-20</text>
      </view>
    </view>
    <CustomTabBar />
  </view>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import Taro from '@tarojs/taro'
import CustomTabBar from '@/components/CustomTabBar/index.vue'

// 应用版本信息
const appVersion = computed(() => '1.0.0')

// 跳转到支持页面
const goToDonatePage = () => {
  Taro.showModal({
    title: '支持我们',
    content: '感谢您的支持！您可以通过以下方式支持我们：\n\n1. 给应用好评\n2. 推荐给朋友\n3. 提供宝贵建议',
    showCancel: false,
    confirmText: '知道了'
  })
}
// 显示反馈
const showFeedback = () => {
  Taro.navigateTo({ url: '/pages/feedback/index' })
}
</script>

<style>
.my-page-view.center-content {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  background-color: #f5f5f5;
  box-sizing: border-box;
  padding-bottom: 120rpx;
}
.actions-section {
  display: flex;
  justify-content: center;
  gap: 32rpx;
  margin-bottom: 40rpx;
}
.action-button {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24rpx 48rpx;
  border-radius: 16rpx;
  font-size: 32rpx;
  font-weight: bold;
  color: #fff;
}
.donate-button {
  background: #ffcc00;
  color: #333;
}
.feedback-button {
  background: #22c55e;
}
.button-icon {
  margin-right: 12rpx;
  font-size: 36rpx;
}
.about-section {
  background: #fff;
  border-radius: 16rpx;
  box-shadow: 0 4rpx 8rpx rgba(0,0,0,0.08);
  padding: 32rpx 48rpx;
  margin-bottom: 40rpx;
  min-width: 400rpx;
}
.about-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 28rpx;
  margin-bottom: 16rpx;
}
.about-item:last-child {
  margin-bottom: 0;
}
.about-label {
  color: #888;
}
.about-value {
  color: #333;
}
</style> 