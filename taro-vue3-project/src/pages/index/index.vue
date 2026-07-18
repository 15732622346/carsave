<template>
  <view class="index">
    <text>{{ msg }}</text>
    
    <!-- 自定义底部导航栏 -->
    <CustomTabBar />
  </view>
</template>

<script>
import { ref } from 'vue'
import CustomTabBar from '@/components/CustomTabBar/index.vue'
import './index.css'

export default {
  components: {
    CustomTabBar
  },
  setup () {
    const msg = ref('Hello world')
    return {
      msg
    }
  }
}
</script>
