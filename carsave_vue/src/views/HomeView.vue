<template>
  <div class="home">
    <!-- 顶部标题 -->
    <header class="home-header">
      <h1>车保管家</h1>
      <!-- <span class="icon-bell" title="消息通知">🔔</span> -->
    </header>

    <!-- 车辆概览 -->
    <section class="overview-card">
      <div class="overview-header">
        <span>车辆概览：{{ currentVehicle?.name || "未选择车辆" }}</span>
        <button class="switch-btn" @click="switchVehicle">切换车辆</button>
      </div>
      <div class="overview-info">
        <span
          >当前总里程：{{ currentVehicle?.mileage ?? "-" }}
          {{ currentVehicle?.unit || "公里" }}</span
        >
        <span>已行驶时间：{{ elapsedTimeDisplay }} </span>
      </div>
    </section>

    <!-- 车辆状态 -->
    <section class="status-card">
      <!-- <div class="status-item">
        <div class="status-icon">📅</div>
        <div class="status-label">上次保养</div>
        <div class="status-value">{{ lastMaintenance || "暂无记录" }}</div>
      </div> -->
      <div class="status-item">
        <div class="status-icon">🔍</div>
        <div class="status-label">保养项目数</div>
        <div class="status-value">{{ reminders.length }} 项</div>
      </div>
      <div class="status-item">
        <div class="status-icon">{{ vehicleStatusIcon }}</div>
        <div class="status-label">状态</div>
        <div :class="['status-value', vehicleStatusClass]">
          {{ vehicleState }}
        </div>
      </div>
    </section>

    <!-- 保养提醒 -->
    <section class="remind-card">
      <div class="remind-title">保养提醒</div>
      <div class="remind-content">
        <template v-if="!currentVehicle">
          请先选择车辆以查看保养提醒。
        </template>
        <template v-else-if="reminders.length">
          <ul>
            <li v-for="item in reminders" :key="item.id">
              {{ item.name }} - {{ getRemainingInfo(item) }}
            </li>
          </ul>
        </template>
        <template v-else> 当前车辆最近没有需要保养的组件。 </template>
      </div>
    </section>

    <!-- 公告与提示 -->
    <section class="notice-card">
      <div class="notice-title">公告与提示</div>
      <ul class="notice-list">
        <!-- <li>
          <span class="notice-icon">⚙️</span>
          <span>测试未开放</span>
        </li> -->
        <li>
          <span class="notice-icon">⭐</span>
          <span>定期更新车辆里程可以获得更准确的保养提醒</span>
        </li>
        <li v-if="globalCriticalCount > 0">
          <span class="notice-icon">🔔</span>
          <span>全局需关注保养项：{{ globalCriticalCount }} 项</span>
        </li>
        <li>
          <span class="notice-icon">✍️</span>
          <span>作者微信: one_by_one_forever</span>
        </li>
        <li class="status-explainer-header">
          <span class="notice-icon">ℹ️</span>
          <span><b>组件状态说明：</b></span>
        </li>
        <li class="status-explainer-item">
          <span class="notice-icon status-icon-good">🟢</span>
          <div class="status-text">
            <span><b>状态良好:</b></span>
            <ul>
              <li>按里程: 剩余里程 > 50 km</li>
              <li>按日期: 剩余天数 > 10 天</li>
            </ul>
          </div>
        </li>
        <li class="status-explainer-item">
          <span class="notice-icon status-icon-attention">🟠</span>
          <div class="status-text">
            <span><b>注意观察:</b></span>
            <ul>
              <li>按里程: 0 km &lt; 剩余里程 &lt;= 50 km</li>
              <li>按日期: 0 天 &lt; 剩余天数 &lt;= 10 天</li>
            </ul>
          </div>
        </li>
        <li class="status-explainer-item">
          <span class="notice-icon status-icon-overdue">🔴</span>
          <div class="status-text">
            <span><b>已超出:</b></span>
            <ul>
              <li>按里程: 剩余里程 &lt;= 0 km</li>
              <li>按日期: 剩余天数 &lt;= 0 天</li>
            </ul>
          </div>
        </li>
      </ul>
    </section>

    <!-- Vehicle Switcher Modal -->
    <div v-if="showVehicleSwitcherModal" class="modal-overlay">
      <div class="modal-content">
        <h3>选择车辆</h3>
        <ul v-if="availableVehicles.length > 0" class="vehicle-list">
          <li
            v-for="vehicle in availableVehicles"
            :key="vehicle.id"
            @click="selectVehicleFromModal(vehicle.id)"
            :class="{ selected: vehicle.id === selectedVehicleId }"
          >
            {{ vehicle.name }} ({{ vehicle.plate_number || "无车牌" }})
          </li>
        </ul>
        <p v-else>暂无车辆信息，请先添加车辆。</p>
        <button
          @click="showVehicleSwitcherModal = false"
          class="modal-close-btn"
        >
          关闭
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, computed, watch } from "vue";
import { useVehicleStore } from "@/store/vehicle";
import { storeToRefs } from "pinia";
import apiClient from "../utils/api"; // 导入 apiClient

const vehicleStore = useVehicleStore();
const { vehicles: availableVehicles, selectedVehicleId } =
  storeToRefs(vehicleStore);

const currentVehicle = computed(() => {
  if (selectedVehicleId.value && availableVehicles.value.length > 0) {
    return availableVehicles.value.find(
      (v) => v.id === selectedVehicleId.value,
    );
  }
  return null;
});

const elapsedTimeDisplay = computed(() => {
  if (!currentVehicle.value || !currentVehicle.value.manufacturing_date) {
    return "- 天";
  }

  try {
    const manufacturingDate = new Date(currentVehicle.value.manufacturing_date);
    // Check if manufacturingDate is a valid date
    if (isNaN(manufacturingDate.getTime())) {
      console.error(
        "[HomeView] Invalid manufacturing_date:",
        currentVehicle.value.manufacturing_date,
      );
      return "- 天 (日期无效)";
    }

    const today = new Date();

    // Set time to 00:00:00 for both dates to compare days accurately
    manufacturingDate.setHours(0, 0, 0, 0);
    today.setHours(0, 0, 0, 0);

    if (manufacturingDate > today) {
      // Manufacturing date is in the future
      // Calculate days until manufacturing
      const diffTimeUntil = manufacturingDate.getTime() - today.getTime();
      const diffDaysUntil = Math.ceil(diffTimeUntil / (1000 * 60 * 60 * 24));
      if (diffDaysUntil === 0) {
        return "今日出厂";
      }
      return `距离出厂 ${diffDaysUntil} 天`;
    }

    let years = today.getFullYear() - manufacturingDate.getFullYear();
    let months = today.getMonth() - manufacturingDate.getMonth();
    let days = today.getDate() - manufacturingDate.getDate();

    if (days < 0) {
      months--;
      // Get days in the previous month
      const prevMonth = new Date(today.getFullYear(), today.getMonth(), 0);
      days += prevMonth.getDate();
    }

    if (months < 0) {
      years--;
      months += 12;
    }

    if (
      years === 0 &&
      months === 0 &&
      days === 0 &&
      manufacturingDate.getTime() === today.getTime()
    ) {
      return "今日出厂"; // If manufactured today
    }

    let result = "";
    if (years > 0) {
      result += `${years}年`;
    }
    if (months > 0) {
      result += `${months}个月`;
    }
    // Only add days if years or months are present, or if it's the only unit and non-zero
    if (
      days > 0 &&
      (years > 0 || months > 0 || (years === 0 && months === 0))
    ) {
      result += `${days}天`;
    }

    // If the date is today or in the past but less than a day
    if (result === "") {
      const diffTime = today.getTime() - manufacturingDate.getTime();
      const totalDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
      if (totalDays === 0 && manufacturingDate <= today) {
        return "不足1天";
      } else if (totalDays < 0) {
        return "- 天 (日期异常)";
      }
      // This case handles when manufacturing date was yesterday, result might be empty if days became 0 due to month/year borrow
      // Or if it was exactly X years ago or Y months ago, where days is 0.
      if (days === 0 && (years > 0 || months > 0)) {
        // Already handled by the main logic, result would not be empty.
        // This path should ideally not be hit if logic above is perfect.
      } else if (totalDays > 0 && result === "") {
        return `${totalDays}天`; // Fallback if years/months are zero but days were positive, then borrowed to zero.
      }
      return result || "不足1天"; // Default if still empty (e.g. exactly 0 days, 0 months, 0 years)
    }

    return result;
  } catch (error) {
    console.error("[HomeView] Error calculating elapsed time:", error);
    return "- 天 (计算错误)";
  }
});

const reminders = ref([]);
const maintenanceRecords = ref([]);
// const lastMaintenance = ref(""); // Removed
const vehicleState = ref("良好");
const globalCriticalCount = ref(0);

// Helper function to get remaining info for a component
const getRemainingInfo = (component) => {
  if (!component || !currentVehicle.value) return "";

  const currentMileage = currentVehicle.value.mileage;
  const unit = component.unit || currentVehicle.value.unit || "km"; // Fallback unit

  if (component.maintenance_type === "mileage") {
    const targetMileage = component.target_maintenance_mileage;
    if (
      currentMileage === null ||
      currentMileage === undefined ||
      targetMileage === null ||
      targetMileage <= 0
    ) {
      return component.status || "数据不足"; // Fallback to component status if cannot calculate
    }
    const calculatedRemaining = targetMileage - currentMileage;
    if (calculatedRemaining <= 0) {
      return `已超出 ${-calculatedRemaining.toFixed(0)} ${unit}`;
    }
    return `剩余: ${calculatedRemaining.toFixed(0)} ${unit}`;
  } else {
    // Date type
    const targetDateStr = component.target_maintenance_date;
    if (!targetDateStr) {
      return component.status || "目标未设"; // Fallback
    }
    try {
      const target = new Date(targetDateStr);
      if (isNaN(target.getTime())) {
        return component.status || "日期错误"; // Fallback
      }
      const now = new Date();
      target.setHours(0, 0, 0, 0);
      now.setHours(0, 0, 0, 0);
      const remainingDays = Math.round(
        (target.getTime() - now.getTime()) / (1000 * 60 * 60 * 24),
      );
      if (remainingDays < 0) {
        return `已超期 ${-remainingDays} 天`;
      } else if (remainingDays === 0) {
        return "今日到期";
      }
      return `剩余: ${remainingDays} 天`;
    } catch (e) {
      return component.status || "计算错误"; // Fallback
    }
  }
};

// New computed property for dynamic status class
const vehicleStatusClass = computed(() => {
  switch (vehicleState.value) {
    case "状态良好":
      return "status-good";
    case "注意观察":
      return "status-attention";
    case "已超出":
      return "status-overdue";
    case "数据获取失败":
    case "数据不足":
    case "目标未设":
    case "状态未知":
    case "日期错误":
      return "status-warning-generic";
    default:
      return "status-default";
  }
});

const vehicleStatusIcon = computed(() => {
  switch (vehicleState.value) {
    case "状态良好":
      return "✅"; // Green check
    case "注意观察":
      return "⚠️"; // Warning sign
    case "已超出":
      return "❗"; // Red exclamation mark
    case "数据获取失败":
    case "数据不足":
    case "目标未设":
    case "状态未知":
    case "日期错误":
      return "❔"; // Question mark for data issues
    default:
      return "🔘"; // Default dot/grey icon for unknown states
  }
});

// --- Helper function to calculate overall vehicle status ---
// This is a simplified version inspired by getComponentStatusInfo from MaintenanceView
// It needs access to currentVehicle for mileage.
const calculateOverallVehicleStatus = (components, currentMileage) => {
  if (!components || components.length === 0) {
    return "良好"; // Or '数据不足' if preferred when no components
  }

  let overallStatus = "良好"; // Default to good
  const statusPriority = {
    已超出: 3,
    注意观察: 2,
    状态良好: 1,
    数据不足: 0,
    目标未设: 0,
    状态未知: 0,
    日期错误: 0,
  };
  let maxPriority = 1; // Corresponds to '良好'

  for (const component of components) {
    let componentStatusText = "状态良好"; // Default for this component
    const isMileageType = component.maintenance_type === "mileage";
    const targetMileage = component.target_maintenance_mileage;
    const targetDateStr = component.target_maintenance_date;

    if (isMileageType) {
      if (
        currentMileage === null ||
        currentMileage === undefined ||
        targetMileage === null ||
        targetMileage <= 0
      ) {
        componentStatusText = "数据不足";
      } else {
        const remainingValue = targetMileage - currentMileage;
        const mileageAttentionThreshold = component.attention_threshold || 50; // Use component specific or default
        const mileageWarningThreshold = component.warning_threshold || 0; // Use component specific or default

        if (remainingValue <= mileageWarningThreshold) {
          // Warning usually means overdue
          componentStatusText = "已超出";
        } else if (remainingValue <= mileageAttentionThreshold) {
          componentStatusText = "注意观察";
        } else {
          componentStatusText = "状态良好";
        }
      }
    } else {
      // Date Type
      if (!targetDateStr) {
        componentStatusText = "目标未设";
      } else {
        try {
          const targetDate = new Date(targetDateStr);
          const now = new Date();
          targetDate.setHours(0, 0, 0, 0);
          now.setHours(0, 0, 0, 0);
          const remainingDays = Math.ceil(
            (targetDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24),
          );
          const dateAttentionThreshold =
            component.attention_threshold_days || 10;
          const dateWarningThreshold = component.warning_threshold_days || 0;

          if (remainingDays <= dateWarningThreshold) {
            componentStatusText = "已超出";
          } else if (remainingDays <= dateAttentionThreshold) {
            componentStatusText = "注意观察";
          } else {
            componentStatusText = "状态良好";
          }
        } catch (e) {
          componentStatusText = "日期错误";
        }
      }
    }

    const currentComponentPriority = statusPriority[componentStatusText] || 0;
    if (currentComponentPriority > maxPriority) {
      maxPriority = currentComponentPriority;
      overallStatus = componentStatusText;
    }
  }
  return overallStatus;
};
// --- End of helper function ---

const showVehicleSwitcherModal = ref(false);

async function fetchVehicleSpecificData(vehicle) {
  if (!vehicle || !vehicle.name) {
    reminders.value = [];
    maintenanceRecords.value = [];
    // lastMaintenance.value = ""; // Removed
    vehicleState.value = "良好"; // Reset on invalid vehicle
    console.warn(
      "[HomeView] fetchVehicleSpecificData called with invalid vehicle:",
      vehicle,
    );
    return;
  }
  // console.log(`[HomeView] Fetching data for vehicle: ${vehicle.name}, ID: ${vehicle.id}`);
  try {
    const currentMileageForStatus = vehicle.mileage;

    const [resComponents, resRecords] = await Promise.all([
      apiClient.get("/maintenance_components", {
        params: { vehicleId: vehicle.id },
      }),
      apiClient.get("/maintenance_records", {
        params: { vehicleId: vehicle.id },
      }),
    ]);
    reminders.value = resComponents.data || [];
    maintenanceRecords.value = resRecords.data || [];

    // if (maintenanceRecords.value.length) { // Removed block
    //   lastMaintenance.value =
    //     maintenanceRecords.value[0].date ||
    //     maintenanceRecords.value[0].maintenanceDate ||
    //     "";
    // } else {
    //   lastMaintenance.value = "";
    // }

    // Calculate and update overall vehicle state
    vehicleState.value = calculateOverallVehicleStatus(
      reminders.value,
      currentMileageForStatus,
    );
  } catch (error) {
    console.error(
      `[HomeView] Error fetching data for vehicle ${vehicle.name}:`,
      error,
    );
    reminders.value = [];
    maintenanceRecords.value = [];
    // lastMaintenance.value = ""; // Removed
    vehicleState.value = "数据获取失败"; // Update state on error
  }
}

function switchVehicle() {
  showVehicleSwitcherModal.value = true;
}

async function selectVehicleFromModal(vehicleId) {
  await vehicleStore.selectVehicle(vehicleId);
  showVehicleSwitcherModal.value = false;
}

onMounted(async () => {
  try {
    // console.log("[HomeView] Performing fetch test to /api/vehicles...");
    await apiClient.get("/vehicles"); // Removed 'const fetchResponse =' as it was unused unless logs were active
    // console.log(
    //   "[HomeView] Fetch test raw response status:",
    //   fetchResponse.status,
    // );
    // const fetchData = fetchResponse.data;
    // console.log("[HomeView] Fetch test data:", fetchData);
  } catch (e) {
    console.error(
      "[HomeView] apiClient.get('/vehicles') test threw an error:",
      e.response?.data || e.message || e,
    );
  }

  // console.log("[HomeView] Component Mounted.");
  try {
    if (availableVehicles.value.length === 0) {
      // console.log("[HomeView] No vehicles in store, fetching from API...");
      await vehicleStore.fetchVehicles();
      // console.log("[HomeView] Vehicles fetched:", availableVehicles.value);
    }

    if (availableVehicles.value.length > 0 && !selectedVehicleId.value) {
      // console.log(
      //   "[HomeView] No vehicle selected in store, selecting first vehicle by default.",
      // );
      await vehicleStore.selectVehicle(availableVehicles.value[0].id);
    }

    if (currentVehicle.value) {
      await fetchVehicleSpecificData(currentVehicle.value);
    } else if (availableVehicles.value.length > 0 && selectedVehicleId.value) {
      const vehicleToLoad = availableVehicles.value.find(
        (v) => v.id === selectedVehicleId.value,
      );
      if (vehicleToLoad) {
        await fetchVehicleSpecificData(vehicleToLoad);
      } else {
        console.warn(
          `[HomeView] Selected vehicle ID ${selectedVehicleId.value} not found in available vehicles.`,
        );
      }
    } else {
      // console.log(
      //   "[HomeView] No vehicle selected or available to load data for on mount.",
      // );
    }
  } catch (error) {
    console.error("[HomeView] Error during onMounted:", error);
  }

  try {
    const allVehiclesForGlobalCount = vehicleStore.vehicles;
    if (allVehiclesForGlobalCount.length > 0) {
      const componentPromises = allVehiclesForGlobalCount.map((v) => {
        if (v && v.name) {
          return apiClient.get("/maintenance_components", {
            params: { vehicle: v.name },
          });
        }
        return Promise.resolve({ data: [] });
      });
      const allComponentsResponses = await Promise.all(componentPromises);
      globalCriticalCount.value = allComponentsResponses
        .flatMap((res) => res.data)
        .filter(
          (item) =>
            item && (item.status === "attention" || item.status === "warning"),
        ).length;
    }
  } catch (error) {
    console.error("[HomeView] Error fetching global critical count:", error);
  }
});

watch(
  selectedVehicleId,
  async (newVehicleId) => {
    // console.log(
    //   `[HomeView] selectedVehicleId changed from ${oldVehicleId} to ${newVehicleId}`,
    // );
    if (newVehicleId) {
      const newSelectedVehicle = availableVehicles.value.find(
        (v) => v.id === newVehicleId,
      );
      if (newSelectedVehicle) {
        // console.log(
        //   "[HomeView] Fetching data for newly selected vehicle:",
        //   newSelectedVehicle.name,
        // );
        await fetchVehicleSpecificData(newSelectedVehicle);
      } else {
        console.warn(
          `[HomeView] Newly selected vehicle ID ${newVehicleId} not found in available vehicles.`,
        );
        reminders.value = [];
        maintenanceRecords.value = [];
        // lastMaintenance.value = ""; // Removed
      }
    } else {
      // console.log(
      //   "[HomeView] selectedVehicleId cleared. Clearing vehicle specific data.",
      // );
      reminders.value = [];
      maintenanceRecords.value = [];
      // lastMaintenance.value = ""; // Removed
    }
  },
  { immediate: false },
);
</script>

<style scoped>
.home {
  max-width: 700px;
  margin: 0 auto;
  padding: 12px 0 60px 0;
  background: #f5f6fa;
}
.home-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px 20px 8px 20px;
  background: #fff;
  border-bottom: 1px solid #eee;
}
.home-header h1 {
  font-size: 1.8em;
  font-weight: bold;
  margin: 0;
}
.icon-bell {
  font-size: 20px;
  cursor: pointer;
}
.overview-card {
  background: #fff;
  margin: 16px 12px 0 12px;
  border-radius: 8px;
  box-shadow: 0 2px 8px #f0f1f2;
  padding: 16px;
}
.overview-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 16px;
  font-weight: 500;
}
.switch-btn {
  background: #f0f1f2;
  border: none;
  border-radius: 4px;
  padding: 4px 10px;
  cursor: pointer;
  font-size: 14px;
}
.overview-info {
  margin-top: 8px;
  color: #888;
  font-size: 14px;
  display: flex;
  gap: 24px;
}
.status-card {
  display: flex;
  justify-content: space-around;
  background: #fff;
  margin: 16px 12px 0 12px;
  border-radius: 8px;
  box-shadow: 0 2px 8px #f0f1f2;
  padding: 16px 0;
}
.status-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  flex: 1;
}
.status-icon {
  font-size: 28px;
  margin-bottom: 4px;
}
.status-label {
  color: #888;
  font-size: 13px;
}
.status-value {
  font-size: 15px;
  margin-top: 2px;
}
.status-value.good {
  /* This class might be redundant now or can be merged with status-good */
  /* color: #42b983; */
  /* font-weight: bold; */
}

/* New status color classes */
.status-value.status-good {
  color: #28a745; /* Green */
  font-weight: bold;
}
.status-value.status-attention {
  color: #fd7e14; /* Orange */
  font-weight: bold;
}
.status-value.status-overdue {
  color: #dc3545; /* Red */
  font-weight: bold;
}
.status-value.status-warning-generic {
  color: #ffc107; /* Amber/Yellow for generic warnings like data issues */
  /* font-weight: bold; */ /* Optional bold for this generic warning */
}
.status-value.status-default {
  color: #6c757d; /* Grey for unknown/default states */
}

.remind-card {
  background: #fff;
  margin: 16px 12px 0 12px;
  border-radius: 8px;
  box-shadow: 0 2px 8px #f0f1f2;
  padding: 16px;
}
.remind-title {
  font-size: 15px;
  font-weight: 500;
  margin-bottom: 6px;
}
.remind-content {
  color: #888;
  font-size: 14px;
}
.notice-card {
  background: #fff;
  margin: 16px 12px 0 12px;
  border-radius: 8px;
  box-shadow: 0 2px 8px #f0f1f2;
  padding: 16px;
}
.notice-title {
  font-size: 15px;
  font-weight: 500;
  margin-bottom: 6px;
}
.notice-list {
  list-style: none;
  padding: 0;
  margin: 0;
}
.notice-list li {
  display: flex;
  align-items: flex-start;
  font-size: 14px;
  color: #666;
  margin-bottom: 4px;
}
.notice-list li ul {
  list-style-type: disc;
  padding-left: 20px;
  margin-top: 2px;
  margin-bottom: 0;
}
.notice-list li ul li {
  margin-bottom: 1px;
  align-items: center;
}
.notice-icon {
  margin-right: 8px;
  font-size: 16px;
}

/* Modal Styles */
.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background-color: rgba(0, 0, 0, 0.6);
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 1000; /* Ensure it's on top */
}

.modal-content {
  background-color: white;
  padding: 25px;
  border-radius: 8px;
  box-shadow: 0 5px 15px rgba(0, 0, 0, 0.3);
  width: 80%;
  max-width: 400px;
}

.modal-content h3 {
  margin-top: 0;
  margin-bottom: 15px;
  font-size: 1.4em;
  color: #333;
}

.vehicle-list {
  list-style: none;
  padding: 0;
  margin: 0 0 20px 0;
  max-height: 200px; /* Or other appropriate height */
  overflow-y: auto;
}

.vehicle-list li {
  padding: 10px 12px;
  border-bottom: 1px solid #eee;
  cursor: pointer;
  transition: background-color 0.2s;
}

.vehicle-list li:last-child {
  border-bottom: none;
}

.vehicle-list li:hover {
  background-color: #f0f0f0;
}

.vehicle-list li.selected {
  background-color: #e0efff; /* Light blue for selected */
  font-weight: bold;
  color: #007bff;
}

.modal-close-btn {
  display: block;
  width: 100%;
  padding: 10px 15px;
  background-color: #007bff;
  color: white;
  border: none;
  border-radius: 5px;
  cursor: pointer;
  font-size: 1em;
  transition: background-color 0.2s;
}

.modal-close-btn:hover {
  background-color: #0056b3;
}

.status-explainer-header span:last-child {
  font-weight: bold;
  margin-bottom: 4px;
  display: inline-block;
}

.status-explainer-item {
  margin-bottom: 8px !important;
}

.status-explainer-item .notice-icon {
  margin-top: 2px;
}

.status-explainer-item .status-text {
  display: flex;
  flex-direction: column;
}

.status-explainer-item .status-text > span {
  font-weight: bold;
  margin-bottom: 2px;
}

/* Icon specific colors (if needed, though direct emoji colors are fine) */
.status-icon-good {
  /* color: green; */
}
.status-icon-attention {
  /* color: orange; */
}
.status-icon-overdue {
  /* color: red; */
}
</style>
