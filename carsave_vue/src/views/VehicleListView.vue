<template>
  <div class="vehicle-list-page">
    <div class="header-bar">
      <h2 class="header-title">我的车辆</h2>
      <div class="header-actions">
        <!-- 旧的添加按钮 router-link 已经移除 -->
      </div>
    </div>

    <div v-if="isLoading" class="loading-indicator">
      <p>加载中...</p>
    </div>
    <div v-else-if="error" class="error-message">
      <p>加载车辆失败: {{ error }}</p>
      <button @click="fetchVehicles">重试</button>
    </div>
    <div v-else-if="vehicles.length === 0" class="empty-state">
      <p>您还没有添加任何车辆。</p>
      <!-- <router-link to="/vehicles/add">立即添加一辆车</router-link> -->
    </div>
    <div v-else class="vehicle-list-container">
      <div
        v-for="vehicle in vehicles"
        :key="vehicle.id"
        class="vehicle-card-item"
      >
        <!-- Main card content -->
        <div class="card-content">
          <!-- Top section: Icon + Name/Date -->
          <div class="card-top-section">
            <div class="vehicle-icon-placeholder">
              <span class="icon-char">🚗</span>
              <!-- Placeholder car icon -->
            </div>
            <div class="vehicle-details">
              <h3 class="vehicle-name">{{ vehicle.name }}</h3>
              <p class="vehicle-date">
                出厂日期：<span class="date-value">{{
                  vehicle.manufacturingDate
                    ? vehicle.manufacturingDate
                    : "日期未知"
                }}</span>
              </p>
              <p class="mileage-info">
                行驶里程：<span class="mileage-value">{{
                  vehicle.mileage !== null && vehicle.mileage !== undefined
                    ? vehicle.mileage
                    : "未设置"
                }}</span>
                公里
              </p>
              <p class="plate-info">
                车牌号码：<span class="plate-value">{{
                  vehicle.plateNumber ? vehicle.plateNumber : "无车牌"
                }}</span>
              </p>
            </div>
          </div>
        </div>

        <!-- Bottom section: Actions -->
        <div class="card-actions-divider"></div>
        <div class="card-actions-section">
          <router-link
            :to="`/vehicles/edit/${vehicle.id}`"
            class="action-btn edit-btn"
          >
            <span class="icon-char">✏️</span>
            <span>更新里程</span>
          </router-link>
          <button
            @click="confirmDeleteVehicle(vehicle.id)"
            class="action-btn delete-btn-text"
          >
            <span class="icon-char">🗑️</span>
            <span>删除</span>
          </button>
        </div>
      </div>
    </div>

    <!-- 新的悬浮操作按钮 (FAB) -->
    <router-link to="/vehicles/add" class="fab-add-vehicle">
      <span class="fab-icon">+</span>
    </router-link>
  </div>
</template>

<script setup>
import { onMounted } from "vue";
import { useVehicleStore } from "@/store/vehicle";
import { storeToRefs } from "pinia";

const vehicleStore = useVehicleStore();
const { vehicles, isLoading, error } = storeToRefs(vehicleStore);

const fetchVehicles = () => {
  vehicleStore.fetchVehicles();
};

onMounted(() => {
  fetchVehicles();
});

const confirmDeleteVehicle = (id) => {
  if (window.confirm("确定要删除这辆车吗？相关保养信息将一并删除。")) {
    vehicleStore.deleteVehicle(id);
  }
};
</script>

<style scoped>
.vehicle-list-page {
  padding: 20px;
  position: relative; /* 使 FAB 可以相对于此元素定位 */
  min-height: calc(
    100vh - 40px
  ); /* 确保页面内容不足时 FAB 也能正确定位在视口底部附近 */
}

.header-bar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
  padding-bottom: 10px;
  border-bottom: 1px solid #eee;
}

.header-title {
  margin: 0;
  font-size: 1.8em;
}

/* 旧的 .add-vehicle-btn 样式已移除 */

.loading-indicator,
.error-message,
.empty-state {
  text-align: center;
  margin-top: 50px;
  color: #666;
}

.error-message button {
  margin-top: 10px;
  padding: 8px 15px;
}

/* Removed .vehicle-cards and .vehicle-card, replaced by new styles below */
.vehicle-list-container {
  display: flex; /* Or grid, depending on desired layout for multiple cards */
  flex-direction: column;
  gap: 16px; /* Space between cards */
}

.vehicle-card-item {
  background-color: #fff;
  border-radius: 12px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  overflow: hidden; /* Ensures content respects border-radius */
}

.card-content {
  padding: 16px;
}

.card-top-section {
  display: flex;
  align-items: flex-start; /* Align items to the start of the cross axis */
  margin-bottom: 12px;
}

.vehicle-icon-placeholder {
  width: 60px; /* Adjust size as needed */
  height: 60px;
  background-color: #e0e0e0; /* Grey background like Flutter */
  border-radius: 8px;
  display: flex;
  justify-content: center;
  align-items: center;
  margin-right: 16px;
}

.icon-char {
  font-size: 24px; /* Adjust icon size */
  color: #757575;
}

.vehicle-details {
  display: flex;
  flex-direction: column;
  justify-content: center; /* Vertically center if icon is taller */
  flex-grow: 1;
}

.vehicle-name {
  margin-top: 0;
  margin-bottom: 4px;
  font-size: 1.1em; /* Slightly larger */
  font-weight: bold;
  color: #333;
}

.vehicle-date,
.mileage-info,
.plate-info {
  /* Apply common styles to both lines */
  margin: 4px 0 0 0;
  font-size: 0.9em;
  color: #555;
}

.date-value,
.mileage-value,
.plate-value {
  /* Specific class for the actual value part if needed for future styling */
  /* Potentially add specific styles here if only values need to differ from labels */
}

.card-actions-divider {
  height: 1px;
  background-color: #eeeeee;
  margin: 0 16px; /* Apply margin if padding is on card-content */
}

.card-actions-section {
  display: flex;
  justify-content: space-between; /* Or flex-end if only delete is on right */
  align-items: center;
  padding: 12px 16px;
}

.action-btn {
  display: inline-flex;
  align-items: center;
  padding: 6px 10px;
  border-radius: 6px;
  text-decoration: none;
  font-size: 0.9em;
  border: 1px solid transparent;
  cursor: pointer;
}

.edit-btn {
  color: #333;
  background-color: #f0f0f0;
  border-color: #e0e0e0;
}
.edit-btn .icon-char {
  margin-right: 6px;
  font-size: 16px;
  color: #555;
}
.edit-btn:hover {
  background-color: #e6e6e6;
}

.delete-btn-text {
  background-color: #f44336;
  color: white;
  border: none;
}
.delete-btn-text .icon-char {
  margin-right: 6px;
  font-size: 16px;
  color: white;
}
.delete-btn-text:hover {
  background-color: #d32f2f;
}

/* 新的 FAB 样式 */
.fab-add-vehicle {
  position: fixed; /* 固定在视口右下角 */
  bottom: 80px; /* 增加 bottom 值以避开底部导航栏 */
  right: 30px;
  width: 56px;
  height: 56px;
  background-color: #f44336; /* 红色背景 */
  color: white;
  border-radius: 50%; /* 圆形 */
  display: flex;
  align-items: center;
  justify-content: center;
  text-decoration: none;
  box-shadow: 0 4px 8px rgba(0, 0, 0, 0.2);
  transition: background-color 0.3s;
  z-index: 1000; /* 确保在其他元素之上 */
}

.fab-add-vehicle:hover {
  background-color: #d32f2f; /* 鼠标悬停时深一点的红色 */
}

.fab-icon {
  font-size: 24px;
  line-height: 56px; /* 尝试确保 '+' 在垂直方向居中 */
}
</style>
