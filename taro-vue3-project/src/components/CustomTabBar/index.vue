<template>
  <view class="custom-tab-bar">
    <view 
      v-for="(tab, index) in tabList" 
      :key="index"
      class="tab-item"
      :class="{ active: currentPath === tab.pagePath }"
      @tap="switchTab(tab.pagePath)"
    >
      <text class="tab-text">{{ tab.text }}</text>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import Taro from '@tarojs/taro'

// TabBar配置 - 与app.config.ts中的tabBar.list保持一致
const tabList = [
  {
    pagePath: 'pages/home/index',
    text: '🏠\n首页'
  },
  {
    pagePath: 'pages/vehicle/index',
    text: '🚗\n车辆'
  },
  {
    pagePath: 'pages/maintenance/index',
    text: '🔧\n保养'
  },
  {
    pagePath: 'pages/profile/index',
    text: '👤\n我的'
  }
]

const currentPath = ref('')

onMounted(() => {
  // 获取当前页面路径
  const pages = Taro.getCurrentPages()
  const currentPage = pages[pages.length - 1]
  currentPath.value = currentPage.route || ''
})

// 切换Tab
const switchTab = (pagePath: string) => {
  console.log('🔄 CustomTabBar: 点击导航按钮，目标页面:', pagePath)
  
  Taro.switchTab({
    url: `/${pagePath}`
  }).then(() => {
    console.log('✅ CustomTabBar: switchTab 成功跳转到', pagePath)
  }).catch((err) => {
    console.error('❌ CustomTabBar: switchTab 失败:', err)
    console.log('🔄 CustomTabBar: 尝试使用 navigateTo 作为备用方案')
    
    // 如果switchTab失败，使用navigateTo
    Taro.navigateTo({
      url: `/${pagePath}`
    }).then(() => {
      console.log('✅ CustomTabBar: navigateTo 成功跳转到', pagePath)
    }).catch((navErr) => {
      console.error('❌ CustomTabBar: navigateTo 也失败:', navErr)
      
      Taro.showToast({
        title: '页面跳转失败',
        icon: 'error'
      })
    })
  })
}
</script>

<style>
.custom-tab-bar {
  position: fixed;
  left: 0;
  right: 0;
  bottom: 0;
  height: 88rpx;
  background: #fff;
  display: flex;
  flex-direction: row;
  justify-content: space-around;
  align-items: center;
  box-shadow: 0 -2rpx 8rpx rgba(0,0,0,0.08);
  z-index: 9999;
}

.tab-item {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 0 0 8rpx 0;
}

.tab-item:hover {
  background-color: #f5f5f5;
}

.tab-item.active {
  background-color: #f5f5f5;
}

.tab-item.active .tab-text {
  color: #007aff;
}

.tab-text {
  font-size: 32rpx;
  color: #666666;
  text-align: center;
  line-height: 1.2;
  white-space: pre-line;
  transition: color 0.2s ease;
}

/* 为页面内容添加底部间距，避免被固定的TabBar遮挡 */
/* 注释掉可能导致编译错误的通用选择器 */
</style> 