<template>
  <div v-if="isVisible" class="modal-overlay" @click.self="closeModal">
    <div class="modal-content">
      <h3 class="modal-title">记录保养: {{ componentName }}</h3>
      <form @submit.prevent="submitForm">
        <div class="form-group">
          <label for="maintenanceDate">保养日期</label>
          <input
            type="date"
            id="maintenanceDate"
            v-model="formData.maintenanceDate"
            required
          />
        </div>

        <div class="form-group">
          <label for="mileageAtMaintenance">保养时里程 ({{ unit }})</label>
          <input
            type="number"
            id="mileageAtMaintenance"
            v-model.number="formData.mileageAtMaintenance"
            required
            min="0"
          />
        </div>

        <div class="form-group">
          <label for="maintenanceNotes">备注 (可选)</label>
          <textarea
            id="maintenanceNotes"
            v-model="formData.notes"
            rows="3"
          ></textarea>
        </div>

        <div class="modal-actions">
          <button type="button" class="btn-cancel" @click="closeModal">
            取消
          </button>
          <button type="submit" class="btn-submit">保存记录</button>
        </div>
        <p v-if="error" class="error-message">{{ error }}</p>
      </form>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, watch, defineProps, defineEmits } from "vue";

// eslint-disable-next-line no-undef
const props = defineProps({
  isVisible: { type: Boolean, required: true },
  componentToMaintain: {
    // Contains info about the component being maintained
    type: Object,
    default: null,
  },
  currentVehicleMileage: {
    // Current mileage of the vehicle this component belongs to
    type: Number,
    default: 0,
  },
  unit: {
    // Mileage unit, e.g., 'km'
    type: String,
    default: "km",
  },
});

// eslint-disable-next-line no-undef
const emit = defineEmits(["close", "save"]);

const formData = reactive({
  maintenanceDate: new Date().toISOString().split("T")[0], // Default to today
  mileageAtMaintenance: 0,
  notes: "",
});

const error = ref(null);
const componentName = ref("");

watch(
  () => props.isVisible,
  (newVal) => {
    if (newVal && props.componentToMaintain) {
      // Reset form when modal becomes visible
      formData.maintenanceDate = new Date().toISOString().split("T")[0];
      formData.mileageAtMaintenance =
        props.currentVehicleMileage > 0 ? props.currentVehicleMileage : 0;
      formData.notes = "";
      componentName.value = props.componentToMaintain.name || "未知组件";
      error.value = null; // Clear previous errors
    }
  },
);

const closeModal = () => {
  emit("close");
};

const submitForm = () => {
  error.value = null;

  if (!formData.maintenanceDate) {
    error.value = "请输入保养日期。";
    return;
  }
  if (
    formData.mileageAtMaintenance === null ||
    formData.mileageAtMaintenance < 0
  ) {
    error.value = "请输入有效的保养时里程。";
    return;
  }

  // Prepare data to emit
  const recordData = {
    component_id: props.componentToMaintain.id,
    vehicle_id: props.componentToMaintain.vehicle_id, // Assuming componentToMaintain has vehicle_id
    maintenance_date: formData.maintenanceDate,
    mileage_at_maintenance: Number(formData.mileageAtMaintenance),
    notes: formData.notes.trim(),
  };

  // console.log("Submitting Maintenance Record Data:", recordData);
  emit("save", recordData);
};
</script>

<style scoped>
/* Using similar styles to MaintenanceComponentFormModal for consistency */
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
  z-index: 1050; /* Higher z-index if it needs to be above other modals */
}

.modal-content {
  background-color: white;
  padding: 25px;
  border-radius: 12px;
  box-shadow: 0 5px 15px rgba(0, 0, 0, 0.3);
  width: 90%;
  max-width: 450px; /* Consistent width */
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

.form-group input[type="date"],
.form-group input[type="number"],
.form-group textarea {
  width: 100%;
  padding: 10px;
  border: 1px solid #d1d1d1;
  border-radius: 6px;
  box-sizing: border-box;
  font-size: 1em;
  background-color: #fdfdfd;
}

.form-group input[type="date"]:focus,
.form-group input[type="number"]:focus,
.form-group textarea:focus {
  border-color: #007bff;
  outline: none;
  box-shadow: 0 0 0 0.2rem rgba(0, 123, 255, 0.25);
}

.form-group textarea {
  resize: vertical;
  min-height: 60px;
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
  background-color: #28a745; /* Green for save action */
  color: white;
}
.btn-submit:hover {
  background-color: #218838; /* Darker green on hover */
}

.error-message {
  color: red;
  font-size: 0.9em;
  margin-top: 15px;
  text-align: right;
}
</style>
