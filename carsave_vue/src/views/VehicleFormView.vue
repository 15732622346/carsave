<template>
  <div class="vehicle-form-page">
    <form @submit.prevent="handleSubmit">
      <div class="input-field-wrapper">
        <span class="input-icon">🚗</span>
        <input
          type="text"
          id="name"
          v-model="vehicle.name"
          placeholder="车辆名称"
          required
          minlength="2"
          maxlength="50"
          :disabled="isLoading"
          :readonly="isEditMode"
        />
      </div>
      <div
        class="char-counter"
        v-if="vehicle.name !== undefined && vehicle.name !== null"
      >
        {{ vehicle.name.length }}/50
      </div>

      <div class="input-field-wrapper">
        <span class="input-icon">📟</span>
        <input
          type="number"
          id="mileage"
          v-model="vehicle.mileage"
          placeholder="当前里程 (公里)"
          required
          min="0"
          :disabled="isLoading"
        />
      </div>

      <div class="input-field-wrapper" v-if="!isEditMode">
        <span class="input-icon">🗓️</span>
        <input
          type="date"
          id="manufacturingDate"
          v-model="vehicle.manufacturingDate"
          placeholder="出厂日期"
          :disabled="isLoading"
          :readonly="isEditMode"
        />
      </div>

      <div class="input-field-wrapper" v-if="!isEditMode">
        <span class="input-icon">🆔</span>
        <input
          type="text"
          id="plateNumber"
          v-model="vehicle.plateNumber"
          placeholder="车牌号 (可选)"
          maxlength="20"
          :disabled="isLoading"
          :readonly="isEditMode"
        />
      </div>

      <div class="form-actions">
        <button type="submit" :disabled="isLoading" class="save-btn">
          <span v-if="isLoading" class="loading-spinner"></span>
          <span v-else class="save-icon">💾</span>
          {{
            isLoading
              ? isEditMode
                ? "保存中..."
                : "添加中..."
              : "保存车辆信息"
          }}
        </button>
      </div>
      <p v-if="error" class="error-message">{{ error }}</p>
    </form>
  </div>
</template>

<script setup>
import { ref, onMounted, computed } from "vue";
import { useRoute, useRouter } from "vue-router";
import { useVehicleStore } from "@/store/vehicle";

const vehicleStore = useVehicleStore();
const route = useRoute();
const router = useRouter();

const vehicle = ref({
  id: null,
  name: "",
  mileage: null,
  manufacturingDate: null,
  plateNumber: "",
  image: null,
});

const isLoading = ref(false);
const error = ref(null);

const vehicleId = route.params.id;
const isEditMode = computed(() => !!vehicleId);

onMounted(async () => {
  if (isEditMode.value) {
    isLoading.value = true;
    const fetchedVehicle = await vehicleStore.fetchVehicleById(vehicleId);
    if (fetchedVehicle) {
      vehicle.value = {
        id: fetchedVehicle.id,
        name: fetchedVehicle.name || "",
        mileage:
          fetchedVehicle.mileage !== undefined ? fetchedVehicle.mileage : null,
        manufacturingDate: fetchedVehicle.manufacturingDate,
        plateNumber: fetchedVehicle.plateNumber,
        image: fetchedVehicle.image,
      };
    } else {
      error.value = `无法找到ID为 ${vehicleId} 的车辆。`;
    }
    isLoading.value = false;
  }
});

const handleSubmit = async () => {
  error.value = "";

  if (!vehicle.value.name || vehicle.value.name.length < 2) {
    error.value = "车辆名称不能为空且至少需要2个字符。";
    console.warn("[VehicleFormView] Validation failed: Name issue");
    return;
  }
  if (vehicle.value.mileage === null || vehicle.value.mileage < 0) {
    error.value = "当前里程不能为空且必须为非负数。";
    console.warn("[VehicleFormView] Validation failed: Mileage issue");
    return;
  }

  isLoading.value = true;

  try {
    if (isEditMode.value) {
      if (vehicle.value.id === null || vehicle.value.id === undefined) {
        throw new Error("编辑模式下车辆ID缺失。");
      }
      const editPayload = {
        id: vehicle.value.id,
        name: vehicle.value.name,
        mileage: Number(vehicle.value.mileage),
        manufacturingDate: vehicle.value.manufacturingDate,
        plateNumber: vehicle.value.plateNumber,
        image: vehicle.value.image,
      };
      await vehicleStore.updateVehicle(vehicle.value.id, editPayload);
    } else {
      const addPayload = {
        name: vehicle.value.name,
        mileage: Number(vehicle.value.mileage),
        manufacturingDate: vehicle.value.manufacturingDate,
        plateNumber: vehicle.value.plateNumber,
        image: vehicle.value.image,
      };
      await vehicleStore.addVehicle(addPayload);
    }
    router.push("/vehicles");
  } catch (e) {
    console.error("车辆表单错误 (原始捕获):", e);

    if (typeof e === "string") {
      error.value = e;
    } else if (e && e.response && e.response.data && e.response.data.message) {
      error.value =
        typeof e.response.data.message === "string"
          ? e.response.data.message
          : Array.isArray(e.response.data.message)
            ? e.response.data.message.join(", ")
            : "操作车辆信息时发生未知服务端错误。";
    } else if (e && e.message) {
      error.value = e.message;
    } else {
      error.value = "操作车辆信息时发生未知错误。";
    }
    console.error("表单最终错误提示:", error.value);
  } finally {
    isLoading.value = false;
  }
};
</script>

<style scoped>
.vehicle-form-page {
  max-width: 500px;
  margin: 20px auto;
  padding: 20px;
  background-color: #ffffff;
  border-radius: 8px;
}

/* Styles for photo placeholder (now removed from template) can be deleted */
/*
.photo-placeholder-section {
  display: flex;
  flex-direction: column;
  align-items: center;
  margin-bottom: 30px;
}

.photo-icon-bg {
  width: 80px;
  height: 80px;
  border-radius: 50%;
  background-color: #e9e9e9;
  display: flex;
  justify-content: center;
  align-items: center;
  margin-bottom: 10px;
}

.photo-icon {
  font-size: 36px;
  color: #757575;
}

.photo-placeholder-section p {
  margin: 0;
  color: #555;
  font-size: 0.9em;
}
*/

form div:not(.char-counter):not(.form-actions) {
  margin-bottom: 18px;
}

.input-field-wrapper {
  display: flex;
  align-items: center;
  border: 1px solid #e0e0e0;
  border-radius: 8px;
  padding: 0 10px;
  background-color: #f7f7f7;
}

.input-icon {
  margin-right: 10px;
  color: #757575;
  font-size: 1.2em;
}

input[type="text"],
input[type="number"],
input[type="date"] {
  flex-grow: 1;
  width: 100%;
  padding: 12px 5px;
  border: none;
  border-radius: 8px;
  box-sizing: border-box;
  background-color: transparent;
  font-size: 1em;
}

input::placeholder {
  color: #999;
  opacity: 1; /* Firefox */
}
input:-ms-input-placeholder {
  color: #999;
} /* IE 10-11 */
input::-ms-input-placeholder {
  color: #999;
} /* Microsoft Edge */

.char-counter {
  text-align: right;
  font-size: 0.8em;
  color: #757575;
  margin-top: -10px;
  margin-bottom: 15px;
  padding-right: 5px;
}

.form-actions {
  margin-top: 25px;
}

.save-btn {
  width: 100%;
  padding: 12px 20px;
  background-color: #eef2f5;
  color: #007bff;
  border: none;
  border-radius: 8px;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
}
.save-btn:disabled {
  background-color: #f8f9fa;
  color: #6c757d;
  cursor: not-allowed;
}

.save-icon {
  font-size: 1.1em;
}

.loading-spinner {
  border: 3px solid #f3f3f3; /* Light grey */
  border-top: 3px solid #007bff; /* Blue */
  border-radius: 50%;
  width: 18px;
  height: 18px;
  animation: spin 1s linear infinite;
}

@keyframes spin {
  0% {
    transform: rotate(0deg);
  }
  100% {
    transform: rotate(360deg);
  }
}

.error-message {
  color: #dc3545;
  text-align: center;
  margin-top: 15px;
  font-size: 0.9em;
}
</style>
