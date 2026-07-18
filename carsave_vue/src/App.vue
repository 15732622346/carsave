<template>
  <div id="app-container">
    <router-view />
    <BottomTabBar />
  </div>
</template>

<script setup>
import BottomTabBar from "./components/BottomTabBar.vue"; // 确认使用相对路径
// 确保移除所有未使用的导入和变量
</script>

<style>
#app {
  font-family: Avenir, Helvetica, Arial, sans-serif;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
  color: #2c3e50;
}

#app-container {
  padding-bottom: 60px;
}
</style>
