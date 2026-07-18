<template>
  <div v-if="isVisible" class="modal-overlay" @click.self="closeModal">
    <div class="modal-content">
      <h3 class="modal-title">
        {{ isEditMode ? "编辑保养组件" : "添加保养组件" }}
      </h3>
      <form @submit.prevent="submitForm">
        <div class="form-group">
          <label for="componentName">组件名称</label>
          <input
            type="text"
            id="componentName"
            v-model="formData.name"
            required
            minlength="2"
            maxlength="50"
          />
        </div>

        <div class="form-group">
          <label for="selectedVehicle">选择车辆</label>
          <select
            id="selectedVehicle"
            v-model="formData.vehicleId"
            required
            :disabled="isEditMode"
          >
            <option disabled value="">请选择车辆</option>
            <option
              v-for="vehicle in vehicles"
              :key="vehicle.id"
              :value="vehicle.id"
            >
              {{ vehicle.name }}
            </option>
          </select>
        </div>

        <div class="form-group">
          <label for="maintenanceType">保养类型</label>
          <select
            id="maintenanceType"
            v-model="formData.maintenanceType"
            required
            :disabled="isEditMode"
          >
            <option value="mileage">按里程</option>
            <option value="date">按日期</option>
          </select>
        </div>

        <div class="form-group">
          <label :for="intervalInputId">{{ intervalLabel }}</label>
          <input
            :id="intervalInputId"
            type="number"
            v-model.number="formData.maintenanceInterval"
            required
            min="1"
          />
        </div>

        <div class="form-group" v-if="formData.maintenanceType === 'mileage'">
          <label for="targetMileage">目标里程 (可选)</label>
          <input
            type="number"
            id="targetMileage"
            v-model.number="formData.targetMileage"
            min="0"
          />
        </div>
        <div class="form-group" v-if="formData.maintenanceType === 'date'">
          <label for="targetDate">目标日期 (可选)</label>
          <input type="date" id="targetDate" v-model="formData.targetDate" />
        </div>
        <!--
         <div class="form-group">
          <label for="overallTargetMileage">总目标里程 (可选, 用于黄线)</label>
          <input type="number" id="overallTargetMileage" v-model.number="formData.overallTargetMileage" min="0">
        </div>
        -->

        <div class="modal-actions">
          <button type="button" class="btn-cancel" @click="closeModal">
            取消
          </button>
          <button type="submit" class="btn-submit">
            {{ isEditMode ? "更新" : "添加" }}
          </button>
        </div>
        <p v-if="error" class="error-message">{{ error }}</p>
      </form>
    </div>
  </div>
</template>

<script setup>
import {
  ref,
  reactive,
  computed,
  onMounted,
  watch,
  defineProps,
  defineEmits,
} from "vue";
import { useVehicleStore } from "@/store/vehicle";
import { storeToRefs } from "pinia";

// eslint-disable-next-line no-undef
const props = defineProps({
  isVisible: { type: Boolean, required: true },
  initialData: {
    type: Object,
    default: null,
  },
});

// eslint-disable-next-line no-undef
const emit = defineEmits(["close", "save"]);

const vehicleStore = useVehicleStore();
const { vehicles } = storeToRefs(vehicleStore);

const formData = reactive({
  name: "",
  vehicleId: "",
  maintenanceType: "mileage",
  maintenanceInterval: null,
  targetMileage: null,
  targetDate: null,
  overallTargetMileage: null,
});

const error = ref(null);

const isEditMode = computed(() => !!props.initialData);

const intervalInputId = computed(() => `interval-${formData.maintenanceType}`);
const intervalLabel = computed(() => {
  return formData.maintenanceType === "mileage"
    ? "保养周期 (公里)"
    : "保养周期 (天)";
});

watch(
  () => props.initialData,
  (newData) => {
    if (newData) {
      console.log("Populating modal form with initialData:", newData);
      formData.name = newData.name || "";
      formData.vehicleId = newData.vehicle_id || "";
      formData.maintenanceType = newData.maintenance_type || "mileage";
      formData.maintenanceInterval = newData.maintenance_value || null;
      formData.targetMileage = newData.target_maintenance_mileage || null;
      formData.targetDate = newData.target_maintenance_date
        ? newData.target_maintenance_date.split("T")[0]
        : null;
      formData.overallTargetMileage = newData.overall_target_mileage || null;
      error.value = null;
    } else {
      Object.assign(formData, {
        name: "",
        vehicleId: "",
        maintenanceType: "mileage",
        maintenanceInterval: null,
        targetMileage: null,
        targetDate: null,
        overallTargetMileage: null,
      });
      error.value = null;
    }
  },
  { immediate: true },
);

onMounted(() => {
  if (vehicles.value.length === 0) {
    vehicleStore.fetchVehicles();
  }
});

const closeModal = () => {
  emit("close");
};

const submitForm = () => {
  error.value = null;

  if (!formData.name.trim() || formData.name.trim().length < 2) {
    error.value = "组件名称至少需要2个字符。";
    return;
  }
  if (!formData.vehicleId) {
    error.value = "请选择车辆。";
    return;
  }
  if (!formData.maintenanceInterval || formData.maintenanceInterval <= 0) {
    error.value = "请输入有效的保养周期。";
    return;
  }
  if (formData.maintenanceType === "date" && formData.targetDate === null) {
    // No action needed, field is optional or handled by backend
  }
  if (
    formData.maintenanceType === "mileage" &&
    formData.targetMileage === null
  ) {
    // No action needed, field is optional or handled by backend
  }

  const dataToSave = { ...formData };

  dataToSave.maintenanceInterval = Number(dataToSave.maintenanceInterval);
  dataToSave.targetMileage =
    dataToSave.targetMileage !== null ? Number(dataToSave.targetMileage) : null;
  dataToSave.overallTargetMileage =
    dataToSave.overallTargetMileage !== null
      ? Number(dataToSave.overallTargetMileage)
      : null;

  console.log(
    `Submitting Form Data (Edit Mode: ${isEditMode.value}):`,
    dataToSave,
  );
  emit("save", dataToSave);
};
</script>

<style scoped>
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
  z-index: 1000;
}

.modal-content {
  background-color: white;
  padding: 25px;
  border-radius: 12px;
  box-shadow: 0 5px 15px rgba(0, 0, 0, 0.3);
  width: 90%;
  max-width: 450px;
  display: flex;
  flex-direction: column;
}

.modal-title {
  margin-top: 0;
  margin-bottom: 20px;
  font-size: 1.4em;
  font-weight: 600;
  color: #333;
  text-align: left;
}

.form-group {
  margin-bottom: 18px;
}

.form-group label {
  display: block;
  margin-bottom: 6px;
  font-size: 0.85em;
  color: #555;
}

.form-group input[type="text"],
.form-group input[type="number"],
.form-group select {
  width: 100%;
  padding: 10px;
  border: 1px solid #d1d1d1;
  border-radius: 6px;
  box-sizing: border-box;
  font-size: 1em;
  background-color: #fdfdfd;
}

.form-group input[type="text"]:focus,
.form-group input[type="number"]:focus,
.form-group select:focus {
  border-color: #007bff;
  outline: none;
  box-shadow: 0 0 0 0.2rem rgba(0, 123, 255, 0.25);
}

.form-group select {
  appearance: none;
  background-image: url("data:image/svg+xml;charset=US-ASCII,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22292.4%22%20height%3D%22292.4%22%3E%3Cpath%20fill%3D%22%23007CB2%22%20d%3D%22M287%2069.4a17.6%2017.6%200%200%200-13-5.4H18.4c-5%200-9.3%201.8-12.9%205.4A17.6%2017.6%200%200%200%200%2082.2c0%205%201.8%209.3%205.4%2012.9l128%20127.9c3.6%203.6%207.8%205.4%2012.8%205.4s9.2-1.8%2012.8-5.4L287%2095c3.5-3.5%205.4-7.8%205.4-12.8%200-5-1.9-9.2-5.4-12.9z%22%2F%3E%3C%2Fsvg%3E");
  background-repeat: no-repeat;
  background-position: right 10px center;
  background-size: 10px 10px;
  padding-right: 30px;
}

.modal-actions {
  display: flex;
  justify-content: flex-end;
  margin-top: 25px;
}

.btn-cancel,
.btn-submit {
  padding: 10px 20px;
  border-radius: 6px;
  border: none;
  cursor: pointer;
  font-size: 1em;
}

.btn-cancel {
  background-color: #f0f0f0;
  color: #555;
  margin-right: 10px;
}
.btn-cancel:hover {
  background-color: #e0e0e0;
}

.btn-submit {
  background-color: #007bff;
  color: white;
}
.btn-submit:hover {
  background-color: #0056b3;
}

.error-message {
  color: red;
  font-size: 0.9em;
  margin-top: 15px;
  text-align: right;
}
</style>
