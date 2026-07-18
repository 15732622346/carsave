<template>
  <div class="maintenance-page">
    <div class="header-bar">
      <h2 class="header-title">保养管理</h2>
      <div class="header-actions">
        <!-- TODO: 添加保养组件按钮 -->
        <!-- <button class="add-component-btn" @click="navigateToAddMaintenance">添加组件</button> -->
      </div>
    </div>

    <!-- 1. 车辆筛选 -->
    <div class="filter-section">
      <div class="segmented-control">
        <button
          :class="{ active: currentVehicleFilterIndex === 0 }"
          @click="onVehicleFilterChange(0, null)"
        >
          <span v-if="currentVehicleFilterIndex === 0" class="check-icon"
            >✓</span
          >
          全部车辆
        </button>
        <button
          v-for="(vehicle, index) in availableVehicles"
          :key="vehicle.id"
          :class="{ active: currentVehicleFilterIndex === index + 1 }"
          @click="onVehicleFilterChange(index + 1, vehicle.id)"
        >
          <span
            v-if="currentVehicleFilterIndex === index + 1"
            class="check-icon"
            >✓</span
          >
          {{ vehicle.name }}
        </button>
      </div>
    </div>

    <!-- 加载与错误提示 -->
    <div v-if="isLoading" class="loading-indicator">
      <p>加载保养信息中...</p>
    </div>
    <div v-else-if="maintenanceError" class="error-message">
      <p>加载失败: {{ maintenanceError }}</p>
      <button @click="fetchMaintenanceData">重试</button>
    </div>

    <!-- 2. 保养组件列表 -->
    <!-- Display this section only if not loading and no error -->
    <template v-else>
      <div v-if="components.length === 0" class="empty-state">
        <p v-if="selectedVehicleId !== null">
          当前选择的车辆 [<b>{{
            getVehicleForComponent(selectedVehicleId)?.name || "未知车辆"
          }}</b
          >] 暂无保养组件。
          <span v-if="records.length > 0">可查看其已有保养记录。</span>
          <span v-else>也暂无保养记录。</span>
        </p>
        <p v-else>当前系统中暂无任何车辆的保养组件。</p>
      </div>
      <div v-else class="component-list">
        <h3>保养组件</h3>
        <div
          v-for="component in components"
          :key="component.id"
          class="component-card"
        >
          <!-- Status Chip and Name Row -->
          <div class="card-header">
            <h4>{{ component.name }}</h4>
            <span
              :class="[
                'status-chip',
                `status-${getComponentStatusInfo(component).statusColor}`,
              ]"
            >
              {{ getComponentStatusInfo(component).statusText }}
            </span>
          </div>
          <p class="vehicle-name">
            车辆:
            {{
              getVehicleForComponent(component.vehicle_id)?.name || "未知车辆"
            }}
          </p>
          <!-- <p class="mileage-info" style="font-size: 0.9em; color: #666; margin-bottom: 10px;">行驶里程: {{ getMileageForComponent(component.vehicle_id) ?? '信息暂无' }} km</p> -->

          <MaintenanceProgressVisualizer
            :isMileageType="component.maintenance_type === 'mileage'"
            :currentValue="getMileageForComponent(component.vehicle_id) ?? 0"
            :targetValue="component.target_maintenance_mileage"
            :overallTargetMileage="component.target_maintenance_mileage"
            :targetDate="component.target_maintenance_date"
            :cycleValue="component.maintenance_value"
            :lastMaintenanceDate="component.last_maintenance_date"
            :unit="component.unit"
            :statusColor="getComponentStatusInfo(component).statusColor"
            :height="85"
          />

          <!-- Actions -->
          <div class="card-actions">
            <button @click="markAsMaintained(component)">保养</button>
            <button @click="editComponent(component.id)">编辑</button>
            <button @click="confirmDeleteComponent(component.id)">删除</button>
          </div>
        </div>
      </div>
    </template>

    <!-- 3. 保养记录 -->
    <div class="record-section">
      <h3 @click="toggleRecordsSection" class="collapsible-header">
        保养记录 {{ recordsCountDisplay }}
        <span class="collapse-icon">{{
          isRecordsSectionCollapsed ? "►" : "▼"
        }}</span>
      </h3>
      <div v-if="!isRecordsSectionCollapsed">
        <!-- Case 1: No records exist (either for a selected vehicle or for "All Vehicles") -->
        <div v-if="records.length === 0" class="empty-state-records">
          <p v-if="selectedVehicleId">该车辆暂无保养记录。</p>
          <p v-else>暂无任何保养记录。</p>
          <!-- Message for "All Vehicles" when no records exist anywhere -->
        </div>
        <!-- Case 2: Records exist, display them -->
        <div v-else class="record-list">
          <div v-for="record in records" :key="record.id" class="record-card">
            <div class="record-header">
              <p class="component-name">
                <strong>组件:</strong>
                {{ getComponentNameById(record.component_id) || "未知组件" }}
                <span
                  v-if="
                    !selectedVehicleId &&
                    getVehicleForComponent(record.vehicle_id)
                  "
                  >(车辆:
                  {{ getVehicleForComponent(record.vehicle_id).name }})</span
                >
              </p>
              <button
                @click="promptDeleteRecord(record.id)"
                class="delete-record-btn"
                title="删除此记录"
              >
                ×
              </button>
            </div>
            <p>
              <strong>保养日期:</strong>
              {{ formatDate(record.maintenance_date) }}
            </p>
            <p>
              <strong>保养时里程:</strong> {{ record.mileage_at_maintenance }}
              {{ getVehicleUnit(record.vehicle_id) }}
            </p>
            <p v-if="record.notes"><strong>备注:</strong> {{ record.notes }}</p>
          </div>
        </div>
      </div>
    </div>

    <!-- 新的悬浮操作按钮 (FAB) -->
    <button @click="handleFabClick" class="fab-add-maintenance">
      <span class="fab-icon">+</span>
    </button>

    <MaintenanceComponentFormModal
      :isVisible="showAddComponentModal || showEditModal"
      :initialData="componentToEdit"
      @close="closeModal"
      @save="handleSaveComponent"
    />

    <!-- Add the Confirm Dialog -->
    <ConfirmDialog
      :isVisible="showDeleteConfirmModal"
      title="确认删除"
      :message="`确定要删除这个保养组件 (ID: ${componentToDeleteId}) 吗？`"
      @confirm="handleDeleteConfirmed"
      @cancel="handleDeleteCancelled"
    />

    <!-- Add the Alert Dialog for Errors -->
    <AlertDialog
      :isVisible="showErrorAlert"
      title="操作失败"
      :message="errorMessage"
      @close="closeErrorAlert"
    />

    <!-- Add the Toast Notification for Success -->
    <ToastNotification
      :isVisible="showSuccessToast"
      :message="successMessage"
      type="success"
      @close="showSuccessToast = false"
    />

    <MarkAsMaintainedModal
      :isVisible="showMarkAsMaintainedModal"
      :componentToMaintain="componentForMaintenanceRecord"
      :currentVehicleMileage="currentMileageForModal"
      :unit="
        componentForMaintenanceRecord && componentForMaintenanceRecord.unit
          ? componentForMaintenanceRecord.unit
          : 'km'
      "
      @close="closeMarkAsMaintainedModal"
      @save="handleSaveMaintenanceRecord"
    />

    <!-- New Confirm Dialog for updating next maintenance target -->
    <ConfirmDialog
      :isVisible="showUpdateNextTargetConfirmModal"
      title="确认操作"
      message="保养记录已成功保存。是否需要系统自动为此组件更新下一次保养目标？"
      confirmButtonText="是，自动更新"
      cancelButtonText="否，稍后手动处理"
      @confirm="handleConfirmNextTargetUpdate"
      @cancel="handleCancelNextTargetUpdate"
    />

    <ConfirmDialog
      :isVisible="showDeleteRecordConfirmModal"
      title="确认删除记录"
      :message="`确定要删除这条保养记录 (ID: ${recordToDeleteId}) 吗？此操作无法撤销。`"
      confirmButtonText="删除"
      cancelButtonText="取消"
      @confirm="handleDeleteRecordConfirmed"
      @cancel="handleDeleteRecordCancelled"
    />
  </div>
</template>

<script setup>
import { ref, onMounted, computed } from "vue";
import { useMaintenanceStore } from "@/store/maintenance";
import { useVehicleStore } from "@/store/vehicle";
import { storeToRefs } from "pinia";
import MaintenanceComponentFormModal from "@/components/MaintenanceComponentFormModal.vue";
import MaintenanceProgressVisualizer from "@/components/MaintenanceProgressVisualizer.vue";
import ConfirmDialog from "@/components/ConfirmDialog.vue";
import AlertDialog from "@/components/AlertDialog.vue";
import ToastNotification from "@/components/ToastNotification.vue";
import MarkAsMaintainedModal from "@/components/MarkAsMaintainedModal.vue";

const maintenanceStore = useMaintenanceStore();
const vehicleStore = useVehicleStore();

const {
  components,
  isLoading,
  error: maintenanceError,
  records,
} = storeToRefs(maintenanceStore);
const { vehicles: availableVehicles } = storeToRefs(vehicleStore);

const selectedVehicleId = ref(null);
const currentVehicleFilterIndex = ref(0);
const showAddComponentModal = ref(false);
const showEditModal = ref(false);
const componentToEdit = ref(null);
const formError = ref(null);

// State for delete confirmation modal
const showDeleteConfirmModal = ref(false);
const componentToDeleteId = ref(null);

// State for feedback components
const showSuccessToast = ref(false);
const successMessage = ref("");
const showErrorAlert = ref(false);
const errorMessage = ref("");

// New refs for MarkAsMaintainedModal
const showMarkAsMaintainedModal = ref(false);
const componentForMaintenanceRecord = ref(null);
const currentMileageForModal = ref(0);

// New refs for the confirm dialog for next target update
const showUpdateNextTargetConfirmModal = ref(false);
const dataForNextTargetUpdate = ref(null); // Will store { newRecord, componentToUpdate }

// Ref for records section collapse state
const isRecordsSectionCollapsed = ref(true);

// New refs for deleting a record
const showDeleteRecordConfirmModal = ref(false);
const recordToDeleteId = ref(null);

const recordsCountDisplay = computed(() => {
  if (records.value && records.value.length > 0) {
    return `(${records.value.length} 条)`; // Display count if records exist
  }
  return "(0 条)"; // Display (0 条) if no records, regardless of vehicle selection
});

// Helper function to add days to a date string (YYYY-MM-DD)
function addDays(dateString, days) {
  if (!dateString) return null;
  try {
    const date = new Date(dateString + "T00:00:00"); // Ensure parsing as local date
    if (isNaN(date.getTime())) throw new Error("Invalid date string");
    date.setDate(date.getDate() + days);
    return date.toISOString().split("T")[0];
  } catch (error) {
    return null; // Or handle error as appropriate
  }
}

// --- 添加辅助函数 ---
// 根据 vehicle_id 查找车辆对象
const getVehicleForComponent = (vehicleId) => {
  // 确保 availableVehicles.value 是数组并且 vehicleId 有效
  if (
    !Array.isArray(availableVehicles.value) ||
    vehicleId === null ||
    vehicleId === undefined
  ) {
    return null;
  }
  // 后端返回的 vehicle_id 可能是数字或字符串，车辆列表中的 id 类型也要对应
  // 假设 vehicleStore 中的 id 也是 number 类型
  const idToFind = Number(vehicleId);
  return availableVehicles.value.find((v) => v.id === idToFind);
};

// 根据 vehicle_id 获取车辆里程
const getMileageForComponent = (vehicleId) => {
  const vehicle = getVehicleForComponent(vehicleId);
  return vehicle ? vehicle.mileage : null;
};

// 计算组件状态和颜色
const getComponentStatusInfo = (component) => {
  const currentMileage = getMileageForComponent(component.vehicle_id);
  const isMileageType = component.maintenance_type === "mileage";
  const targetMileage = component.target_maintenance_mileage;
  const targetDateStr = component.target_maintenance_date; // Expects YYYY-MM-DD
  // const cycleValue = component.maintenance_value; // cycleValue is not directly used for status text here anymore, but kept for potential future use

  let statusText = "状态未知";
  let statusColor = "grey";
  let remainingValue = Infinity;

  if (isMileageType) {
    if (
      currentMileage === null ||
      targetMileage === null ||
      targetMileage <= 0
    ) {
      statusText = "数据不足";
      statusColor = "grey";
    } else {
      remainingValue = targetMileage - currentMileage;
      const mileageAttentionThreshold = 50; // New threshold: 50 km

      if (remainingValue <= 0) {
        statusText = "已超出"; // New status text for overdue
        statusColor = "red";
      } else if (remainingValue <= mileageAttentionThreshold) {
        statusText = "注意观察";
        statusColor = "orange";
      } else {
        statusText = "状态良好";
        statusColor = "green";
      }
    }
  } else {
    // Date Type
    if (!targetDateStr) {
      statusText = "目标未设";
      statusColor = "grey";
    } else {
      try {
        const targetDate = new Date(targetDateStr);
        const now = new Date();
        // Reset time part for accurate day difference
        targetDate.setHours(0, 0, 0, 0);
        now.setHours(0, 0, 0, 0);

        // Calculate remaining days
        const remainingDays = Math.ceil(
          (targetDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24),
        );
        remainingValue = remainingDays;
        const dateAttentionThresholdDays = 10; // New threshold: 10 days

        if (remainingDays <= 0) {
          statusText = "已超出"; // New status text for overdue
          statusColor = "red";
        } else if (remainingDays <= dateAttentionThresholdDays) {
          statusText = "注意观察";
          statusColor = "orange";
        } else {
          statusText = "状态良好";
          statusColor = "green";
        }
      } catch (e) {
        statusText = "日期错误";
        statusColor = "grey";
      }
    }
  }

  return { statusText, statusColor, remainingValue };
};

const getComponentNameById = (componentId) => {
  if (!componentId || !components.value) return null;
  const component = components.value.find((c) => c.id === componentId);
  return component ? component.name : "未知组件";
};

const getVehicleUnit = (vehicleId) => {
  const vehicle = availableVehicles.value.find((v) => v.id === vehicleId);
  return vehicle ? vehicle.unit || "km" : "km"; // Default to km if unit not found
};

const formatDate = (dateString) => {
  if (!dateString) return "日期未知";
  try {
    // Assuming dateString is YYYY-MM-DD or a full ISO string
    return new Date(dateString).toLocaleDateString();
  } catch (e) {
    return dateString; // fallback to original string if parsing fails
  }
};

const toggleRecordsSection = () => {
  isRecordsSectionCollapsed.value = !isRecordsSectionCollapsed.value;
  // If we are opening the section and a vehicle is selected,
  // and records might not be for the current vehicle (e.g. if they were fetched for "All"),
  // we might want to re-fetch. However, fetchRecords is already called on filter change.
  // For now, we assume `records` in store are correctly filtered by `fetchRecords`.
};

const promptDeleteRecord = (id) => {
  recordToDeleteId.value = id;
  showDeleteRecordConfirmModal.value = true;
};

const handleDeleteRecordCancelled = () => {
  showDeleteRecordConfirmModal.value = false;
  recordToDeleteId.value = null;
};

const handleDeleteRecordConfirmed = async () => {
  if (recordToDeleteId.value === null) return;
  const idToDelete = recordToDeleteId.value;
  showDeleteRecordConfirmModal.value = false;

  try {
    await maintenanceStore.deleteMaintenanceRecord(idToDelete);
    successMessage.value = `保养记录 (ID: ${idToDelete}) 已成功删除。`;
    showSuccessToast.value = true;
    recordToDeleteId.value = null;
  } catch (error) {
    errorMessage.value =
      error.message || `删除保养记录 (ID: ${idToDelete}) 失败。`;
    showErrorAlert.value = true;
    recordToDeleteId.value = null;
  }
};

const fetchMaintenanceData = async (vehicleIdToFilter = null) => {
  await maintenanceStore.fetchComponents(vehicleIdToFilter);

  if (vehicleStore.vehicles.length === 0) {
    await vehicleStore.fetchVehicles();
  }

  await maintenanceStore.fetchRecords(vehicleIdToFilter);
};

const onVehicleFilterChange = async (index, vehicleId) => {
  if (
    currentVehicleFilterIndex.value === index &&
    vehicleId === selectedVehicleId.value &&
    index !== 0
  ) {
    if (vehicleId !== null) return;
  }

  currentVehicleFilterIndex.value = index;
  selectedVehicleId.value = vehicleId;
  try {
    await fetchMaintenanceData(selectedVehicleId.value);
  } catch (error) {
    maintenanceStore.error = "获取数据时出错，请重试。";
  }
};

onMounted(async () => {
  try {
    if (availableVehicles.value.length === 0) {
      await vehicleStore.fetchVehicles();
    }

    await onVehicleFilterChange(0, null);
  } catch (error) {
    formError.value = "初始化页面时出错，请稍后重试。";
  }
});

const handleFabClick = () => {
  componentToEdit.value = null;
  showAddComponentModal.value = true;
};

const closeModal = () => {
  showAddComponentModal.value = false;
  showEditModal.value = false;
  componentToEdit.value = null;
};

const handleSaveComponent = async (componentData) => {
  if (componentToEdit.value) {
    const idToUpdate = componentToEdit.value.id;
    try {
      const updatedComponent =
        await maintenanceStore.updateMaintenanceComponent(
          idToUpdate,
          componentData,
        );
      closeModal();
      successMessage.value = `保养组件 [${updatedComponent.name}] 更新成功！`;
      showSuccessToast.value = true;
    } catch (error) {
      errorMessage.value =
        error.message || `更新组件 (ID: ${idToUpdate}) 失败。`;
      showErrorAlert.value = true;
    }
  } else {
    try {
      const newComponent =
        await maintenanceStore.addMaintenanceComponent(componentData);
      closeModal();
      successMessage.value = `保养组件 [${newComponent.name}] 添加成功！`;
      showSuccessToast.value = true;
      await fetchMaintenanceData(selectedVehicleId.value);
    } catch (error) {
      errorMessage.value = error.message || "添加保养组件失败，请重试。";
      showErrorAlert.value = true;
    }
  }
};

const markAsMaintained = (component) => {
  componentForMaintenanceRecord.value = { ...component };
  currentMileageForModal.value =
    getMileageForComponent(component.vehicle_id) ?? 0;
  showMarkAsMaintainedModal.value = true;
};

const closeMarkAsMaintainedModal = () => {
  showMarkAsMaintainedModal.value = false;
  componentForMaintenanceRecord.value = null;
};

const isLoadingRecord = ref(false);
const recordError = ref(null);

const handleSaveMaintenanceRecord = async (recordData) => {
  isLoadingRecord.value = true;
  recordError.value = null;

  const activeComponentForTargetUpdate = componentForMaintenanceRecord.value
    ? { ...componentForMaintenanceRecord.value }
    : null;

  try {
    if (!recordData.vehicle_id || !recordData.component_id) {
      throw new Error("车辆ID或组件ID缺失，无法保存保养记录。");
    }

    const newRecord = await maintenanceStore.addMaintenanceRecord(recordData);
    successMessage.value = `组件 [${getComponentNameById(recordData.component_id)}] 的保养记录已成功保存。`;
    showSuccessToast.value = true;

    closeMarkAsMaintainedModal();

    await fetchMaintenanceData();

    if (activeComponentForTargetUpdate && newRecord) {
      const latestComponentState = components.value.find(
        (c) => c.id === activeComponentForTargetUpdate.id,
      );
      const componentToUseForDialog = latestComponentState
        ? { ...latestComponentState }
        : activeComponentForTargetUpdate;

      dataForNextTargetUpdate.value = {
        newRecord,
        componentToUpdate: componentToUseForDialog,
      };
      showUpdateNextTargetConfirmModal.value = true;
    } else {
      console.warn(
        "[View] Cannot show next target dialog. Active component for update or new record is missing.",
        {
          activeComponent: !!activeComponentForTargetUpdate,
          newRecord: !!newRecord,
        },
      );
    }
  } catch (error) {
    errorMessage.value =
      error.message || "保存保养记录失败，请检查输入或稍后重试。";
    showErrorAlert.value = true;
  } finally {
    isLoadingRecord.value = false;
  }
};

const handleConfirmNextTargetUpdate = async () => {
  if (!dataForNextTargetUpdate.value) {
    showUpdateNextTargetConfirmModal.value = false;
    return;
  }

  const { newRecord, componentToUpdate } = dataForNextTargetUpdate.value;

  try {
    let newTargetMileage = componentToUpdate.target_maintenance_mileage;
    let newTargetDate = componentToUpdate.target_maintenance_date;

    if (componentToUpdate.maintenance_type === "mileage") {
      if (
        newRecord.mileage_at_maintenance !== null &&
        componentToUpdate.maintenance_value !== null
      ) {
        newTargetMileage =
          Number(newRecord.mileage_at_maintenance) +
          Number(componentToUpdate.maintenance_value);
      }
    } else {
      // date type
      if (
        newRecord.maintenance_date &&
        componentToUpdate.maintenance_value !== null
      ) {
        newTargetDate = addDays(
          newRecord.maintenance_date,
          Number(componentToUpdate.maintenance_value),
        );
      }
    }

    const updatedComponentData = {
      name: componentToUpdate.name,
      vehicleId: componentToUpdate.vehicle_id,
      maintenanceType: componentToUpdate.maintenance_type,
      maintenanceInterval: Number(componentToUpdate.maintenance_value),
      targetMileage: newTargetMileage,
      targetDate: newTargetDate,
    };
    if (
      componentToUpdate.overall_target_mileage !== null &&
      componentToUpdate.overall_target_mileage !== undefined
    ) {
      updatedComponentData.overallTargetMileage =
        componentToUpdate.overall_target_mileage;
    }

    await maintenanceStore.updateMaintenanceComponent(
      componentToUpdate.id,
      updatedComponentData,
    );

    successMessage.value = `组件 [${componentToUpdate.name}] 的下次保养目标已自动更新。`;
    showSuccessToast.value = true;
  } catch (error) {
    console.error("Error updating component next target:", error);
    errorMessage.value =
      error.message ||
      `自动更新组件 [${componentToUpdate.name}] 的下次保养目标失败。`;
    showErrorAlert.value = true;
  } finally {
    showUpdateNextTargetConfirmModal.value = false;
    dataForNextTargetUpdate.value = null;
  }
};

const handleCancelNextTargetUpdate = async () => {
  showUpdateNextTargetConfirmModal.value = false;

  if (
    dataForNextTargetUpdate.value &&
    dataForNextTargetUpdate.value.componentToUpdate &&
    dataForNextTargetUpdate.value.componentToUpdate.id
  ) {
    const componentToDelete = dataForNextTargetUpdate.value.componentToUpdate;
    try {
      await maintenanceStore.deleteMaintenanceComponent(componentToDelete.id);
      successMessage.value = `组件 [${componentToDelete.name}] 已被删除，因为未选择自动更新下一次保养目标。`;
      showSuccessToast.value = true;
    } catch (error) {
      console.error(
        `Error deleting component ID: ${componentToDelete.id} after cancelling target update`,
        error,
      );
      errorMessage.value = `删除组件 [${componentToDelete.name}] 失败: ${error.message || "未知错误"}`;
      showErrorAlert.value = true;
    } finally {
      dataForNextTargetUpdate.value = null;
    }
  } else {
    dataForNextTargetUpdate.value = null;
  }
};

const editComponent = (id) => {
  const component = components.value.find((c) => c.id === id);
  if (component) {
    componentToEdit.value = { ...component };
    showEditModal.value = true;
  } else {
    errorMessage.value = `无法找到要编辑的组件 (ID: ${id})。`;
    showErrorAlert.value = true;
  }
};

const confirmDeleteComponent = (id) => {
  componentToDeleteId.value = id;
  showDeleteConfirmModal.value = true;
};

const handleDeleteConfirmed = async () => {
  if (componentToDeleteId.value === null) return;

  const idToDelete = componentToDeleteId.value;
  showDeleteConfirmModal.value = false;
  componentToDeleteId.value = null;

  try {
    await maintenanceStore.deleteMaintenanceComponent(idToDelete);
    successMessage.value = `组件 (ID: ${idToDelete}) 删除成功！`;
    showSuccessToast.value = true;
  } catch (error) {
    errorMessage.value =
      error.message || `删除组件 (ID: ${idToDelete}) 失败，请稍后重试。`;
    showErrorAlert.value = true;
  }
};

const handleDeleteCancelled = () => {
  showDeleteConfirmModal.value = false;
  componentToDeleteId.value = null;
};

// Method to close the error alert dialog
const closeErrorAlert = () => {
  showErrorAlert.value = false;
  errorMessage.value = ""; // Clear the error message
};
</script>

<style scoped>
.maintenance-page {
  padding: 20px;
  position: relative; /* For FAB positioning */
  min-height: calc(100vh - 40px); /* Ensure page has min height for FAB */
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

/* .add-component-btn styles removed */
/*
.add-component-btn {
  padding: 8px 15px;
  background-color: #17a2b8;
  color: white;
  border: none;
  text-decoration: none;
  border-radius: 4px;
  cursor: pointer;
}
.add-component-btn:hover {
  background-color: #117a8b;
}
*/

.filter-section,
.component-list,
.record-section {
  margin-bottom: 30px;
}

.filter-section p,
.record-section p,
.empty-state p,
.loading-indicator p,
.error-message p {
  color: #666;
}

.component-card {
  border: 1px solid #ddd;
  border-radius: 8px;
  padding: 15px;
  margin-bottom: 15px;
  background-color: #fff;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.05);
  position: relative; /* Needed for absolute positioning of chip if desired */
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start; /* Align items to the top */
  margin-bottom: 8px;
}

.card-header h4 {
  margin: 0;
  margin-right: 10px; /* Space between title and chip */
}

.status-chip {
  padding: 3px 8px;
  border-radius: 12px;
  font-size: 0.8em;
  color: white;
  white-space: nowrap;
}

/* Define status colors */
.status-green {
  background-color: #28a745;
}
.status-orange {
  background-color: #fd7e14;
}
.status-red {
  background-color: #dc3545;
}
.status-grey {
  background-color: #6c757d;
}

.vehicle-name {
  font-size: 0.9em;
  color: #666;
  margin-bottom: 15px; /* Space before visualizer */
}

/* Remove or comment out .mileage-info as it's no longer used directly here */
/*
.mileage-info {
    font-size: 0.9em;
    color: #666;
    margin-bottom: 10px; 
}
*/

.progress-visualizer-placeholder {
  /* Remove border and placeholder text styles */
  border: none;
  padding: 0;
  margin-bottom: 15px;
}

/* Ensure visualizer takes full width */
.component-card MaintenanceProgressVisualizer {
  width: 100%;
}

/* Adjust card actions to match Flutter more closely */
.card-actions {
  margin-top: 15px;
  padding-top: 10px;
  border-top: 1px solid #eee;
  display: flex;
  justify-content: flex-start; /* Align to start */
  gap: 8px; /* Reduced gap */
}

.card-actions button {
  padding: 5px 10px; /* Smaller padding */
  border-radius: 15px; /* More rounded */
  font-size: 0.85em;
  cursor: pointer;
  border: 1px solid transparent;
  display: inline-flex;
  align-items: center;
  gap: 4px; /* Space between icon and text */
}

/* Specific button styles */
.card-actions button:nth-child(1) {
  /* 保养 */
  background-color: #e7f0ff;
  color: #007bff;
}
.card-actions button:nth-child(1):hover {
  background-color: #d0e0ff;
}

.card-actions button:nth-child(2) {
  /* 编辑 */
  background-color: #fff3cd;
  color: #856404;
}
.card-actions button:nth-child(2):hover {
  background-color: #ffeeba;
}

.card-actions button:nth-child(3) {
  /* 删除 */
  background-color: #f8d7da;
  color: #721c24;
}
.card-actions button:nth-child(3):hover {
  background-color: #f5c6cb;
}

/* Add icons (requires icon font or library) */
.card-actions button::before {
  /* Basic icon placeholder - replace with actual icons */
  display: inline-block;
  width: 1em;
  height: 1em;
  margin-right: 4px;
  content: "✓"; /* Placeholder */
}
.card-actions button:nth-child(2)::before {
  content: "✎";
}
.card-actions button:nth-child(3)::before {
  content: "🗑";
}

/* FAB styles (can be shared with VehicleListView or defined locally) */
.fab-add-maintenance {
  /* Using a more specific class name */
  position: fixed;
  bottom: 80px; /* Adjust based on actual bottom nav bar height if present */
  right: 30px;
  width: 56px;
  height: 56px;
  background-color: #f44336; /* Red background */
  color: white;
  border-radius: 50%;
  border: none;
  display: flex;
  align-items: center;
  justify-content: center;
  text-decoration: none;
  box-shadow: 0 4px 8px rgba(0, 0, 0, 0.2);
  cursor: pointer;
  transition: background-color 0.3s;
  z-index: 1000;
}

.fab-add-maintenance:hover {
  background-color: #d32f2f; /* Darker red on hover */
}

.fab-icon {
  /* This class can be exactly the same as in VehicleListView */
  font-size: 24px;
  line-height: 56px; /* Helps vertically center the '+' if it's text */
}

.filter-section {
  margin-bottom: 20px; /* Reduced margin slightly */
}

.segmented-control {
  display: flex;
  overflow-x: auto; /* Allow horizontal scrolling */
  white-space: nowrap; /* Prevent buttons from wrapping */
  padding: 8px 0; /* Add some vertical padding to the scroll container */
  gap: 8px; /* Space between buttons */
}

.segmented-control button {
  padding: 8px 16px;
  border: none;
  border-radius: 20px; /* Capsule shape */
  background-color: #e0e0e0; /* Default light grey background */
  color: #333; /* Default text color */
  font-size: 0.9em;
  cursor: pointer;
  transition:
    background-color 0.3s,
    color 0.3s;
  display: inline-flex; /* To align icon and text */
  align-items: center;
  justify-content: center;
  flex-shrink: 0; /* Prevent buttons from shrinking when container is too small */
}

.segmented-control button.active {
  background-color: #007bff; /* Blue background for active button */
  color: white; /* White text for active button */
}

.check-icon {
  margin-right: 6px; /* Space between icon and text */
  font-size: 0.9em; /* Adjust icon size if needed */
  font-weight: bold;
}

/* Hide scrollbar for a cleaner look (optional, browser-dependent) */
.segmented-control::-webkit-scrollbar {
  display: none; /* For Chrome, Safari, and Opera */
}
.segmented-control {
  -ms-overflow-style: none; /* For Internet Explorer and Edge */
  scrollbar-width: none; /* For Firefox */
}

.collapsible-header {
  cursor: pointer;
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 10px; /* Add some space below header when collapsed */
}

.collapse-icon {
  font-size: 1.2em;
  font-weight: bold;
}

.record-section .empty-state-records p {
  color: #666;
  text-align: center;
  padding: 20px;
  background-color: #f9f9f9;
  border-radius: 6px;
  margin-top: 10px;
}

.record-list {
  margin-top: 10px;
}

.record-card {
  background-color: #fff;
  border: 1px solid #e0e0e0;
  border-radius: 6px;
  padding: 15px;
  margin-bottom: 10px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.05);
}

.record-card p {
  margin: 0 0 8px 0;
  font-size: 0.9em;
  color: #333;
}

.record-card p:last-child {
  margin-bottom: 0;
}

.record-card strong {
  color: #555;
}

.record-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 8px;
}

.record-header .component-name {
  margin-bottom: 0; /* Remove bottom margin if it's the only item or adjust as needed */
  font-weight: normal; /* Reset if p has strong by default */
}

.delete-record-btn {
  background: none;
  border: none;
  color: #dc3545; /* Red color for delete */
  font-size: 1.2em;
  cursor: pointer;
  padding: 0 5px; /* Minimal padding */
  line-height: 1; /* Adjust line height to better align the cross */
}

.delete-record-btn:hover {
  color: #a71d2a; /* Darker red on hover */
}
</style>
