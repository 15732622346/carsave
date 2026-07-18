<template>
  <div class="bottom-tab-bar">
    <router-link
      v-for="tab in tabs"
      :key="tab.name"
      :to="tab.path"
      class="tab-item"
      :class="{ active: isActive(tab) }"
    >
      <span class="icon">{{ tab.icon }}</span>
      <!-- 暂时用文字/Emoji代替图标 -->
      <span class="text">{{ tab.text }}</span>
    </router-link>
  </div>
</template>

<script setup>
import { ref } from "vue";
import { useRoute } from "vue-router";

const route = useRoute();

const tabs = ref([
  { name: "home", path: "/", icon: "🏠", text: "首页" },
  { name: "vehicle-list", path: "/vehicles", icon: "🚗", text: "车辆" },
  { name: "maintenance", path: "/maintenance", icon: "🔧", text: "保养" },
  { name: "profile", path: "/profile", icon: "👤", text: "我的" },
]);

const isActive = (tab) => {
  if (route.path === "/") {
    return tab.path === "/";
  }
  return route.path.startsWith(tab.path) && tab.path !== "/";
};
</script>

<style scoped>
.bottom-tab-bar {
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  height: 60px;
  background-color: #ffffff;
  display: flex;
  justify-content: space-around;
  align-items: center;
  border-top: 1px solid #eee;
  box-shadow: 0 -2px 5px rgba(0, 0, 0, 0.05);
  z-index: 1000;
}

.tab-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-decoration: none;
  color: #999;
  font-size: 12px;
  flex: 1;
  height: 100%;
  padding-top: 5px;
  transition: all 0.3s ease;
}

.tab-item .icon {
  font-size: 24px;
  margin-bottom: 3px;
  transition: transform 0.2s ease;
}

.tab-item.active {
  color: #007bff;
  font-weight: 500;
}

.tab-item.active .icon {
  transform: scale(1.1);
}

.tab-item:active {
  opacity: 0.7;
}
</style>
