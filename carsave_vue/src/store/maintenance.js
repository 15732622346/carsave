import { defineStore } from "pinia";
import apiClient from "../utils/api.js"; // Using double quotes for Prettier
// import { v4 as uuidv4 } from 'uuid'; // 暂时移除未使用的 uuid

// const API_BASE_URL = "http://localhost:3000/api"; // 不再需要

// const apiDelay = (ms) => new Promise(resolve => setTimeout(resolve, ms)); // 移除模拟延迟

// mockComponents 和 mockRecords 已不再使用，直接移除其声明

export const useMaintenanceStore = defineStore("maintenance", {
  state: () => ({
    components: [],
    records: [],
    isLoading: false,
    error: null,
  }),
  actions: {
    async fetchComponents(vehicleIdentifier = null) {
      this.isLoading = true;
      this.error = null;
      try {
        let url = "/maintenance_components"; // 使用相对路径
        const params = {};
        if (vehicleIdentifier) {
          params.vehicleId = vehicleIdentifier;
        }
        const response = await apiClient.get(url, { params });
        this.components = response.data;
      } catch (error) {
        console.error("MaintenanceStore: Error fetching components:", error);
        this.error = "获取保养组件列表失败";
        if (error.response && error.response.data) {
          this.error += `: ${error.response.data.message || "服务器内部错误"}`;
        }
      } finally {
        this.isLoading = false;
      }
    },

    async fetchRecords(vehicleIdentifier = null) {
      this.isLoading = true;
      this.error = null;
      try {
        let url = "/maintenance_records";
        const params = {};
        if (vehicleIdentifier !== null && vehicleIdentifier !== undefined) {
          params.vehicleId = vehicleIdentifier;
        }

        const response = await apiClient.get(url, { params });
        this.records = response.data;
      } catch (error) {
        console.error("MaintenanceStore: Error fetching records:", error);
        this.error = "获取保养记录列表失败";
        if (error.response && error.response.data) {
          this.error += `: ${error.response.data.message || "服务器内部错误"}`;
        }
      } finally {
        this.isLoading = false;
      }
    },

    async addMaintenanceComponent(componentDataFromForm) {
      this.isLoading = true;
      this.error = null;
      // console.log(
      //   "MaintenanceStore: 准备添加组件 (原始数据):",
      //   componentDataFromForm,
      // );

      try {
        const payload = {
          name: componentDataFromForm.name,
          vehicle_id: componentDataFromForm.vehicleId,
          maintenance_type: componentDataFromForm.maintenanceType,
          maintenance_value: Number(componentDataFromForm.maintenanceInterval),
          unit:
            componentDataFromForm.maintenanceType === "mileage" ? "km" : "days",
          target_maintenance_mileage: componentDataFromForm.targetMileage,
          target_maintenance_date: componentDataFromForm.targetDate,
          overall_target_mileage: componentDataFromForm.overallTargetMileage,
        };
        // console.log("MaintenanceStore: 发送到API的 payload (包含目标字段):", payload);

        const response = await apiClient.post(
          "/maintenance_components",
          payload,
        );

        this.components.push(response.data);
        // console.log(
        //   "MaintenanceStore: 组件已通过API添加 (via apiClient)",
        //   response.data,
        // );
        return response.data;
      } catch (error) {
        console.error("MaintenanceStore: Error adding component:", error);
        this.error = "添加保养组件失败";
        if (error.response && error.response.data) {
          this.error += `: ${error.response.data.message || "服务器内部错误"}`;
        }
        throw error;
      } finally {
        this.isLoading = false;
      }
    },

    async deleteMaintenanceComponent(componentId) {
      this.isLoading = true;
      this.error = null;
      try {
        await apiClient.delete(`/maintenance_components/${componentId}`);

        const index = this.components.findIndex((c) => c.id === componentId);
        if (index !== -1) {
          this.components.splice(index, 1);
        }
        // console.log(
        //   `MaintenanceStore: Component ${componentId} deleted successfully (via apiClient).`,
        // );
      } catch (error) {
        console.error("MaintenanceStore: Error deleting component:", error);
        this.error = "删除保养组件失败";
        if (error.response && error.response.data) {
          this.error += `: ${error.response.data.message || "服务器内部错误"}`;
        }
        throw error;
      } finally {
        this.isLoading = false;
      }
    },

    async updateMaintenanceComponent(componentId, componentDataFromForm) {
      this.isLoading = true;
      this.error = null;
      // console.log(
      //   `MaintenanceStore: 准备更新组件 ID: ${componentId} (原始数据):`,
      //   componentDataFromForm,
      // );

      try {
        const payload = {
          name: componentDataFromForm.name,
          vehicle_id: componentDataFromForm.vehicleId,
          maintenance_type: componentDataFromForm.maintenanceType,
          maintenance_value: Number(componentDataFromForm.maintenanceInterval),
          unit:
            componentDataFromForm.maintenanceType === "mileage" ? "km" : "days",
          target_maintenance_mileage: componentDataFromForm.targetMileage,
          target_maintenance_date: componentDataFromForm.targetDate,
          overall_target_mileage: componentDataFromForm.overallTargetMileage,
        };
        Object.keys(payload).forEach(
          (key) => payload[key] === undefined && delete payload[key],
        );
        // console.log(
        //   `MaintenanceStore: 发送到API (PUT /maintenance_components/${componentId}) 的 payload:`,
        //   payload,
        // );

        const response = await apiClient.put(
          `/maintenance_components/${componentId}`,
          payload,
        );

        const updatedComponent = response.data;

        const index = this.components.findIndex((c) => c.id === componentId);
        if (index !== -1) {
          this.components[index] = updatedComponent;
        } else {
          this.components.push(updatedComponent);
        }
        // console.log(
        //   "MaintenanceStore: 组件已通过API更新 (via apiClient)",
        //   updatedComponent,
        // );
        return updatedComponent;
      } catch (error) {
        console.error("MaintenanceStore: Error updating component:", error);
        this.error = "更新保养组件失败";
        if (error.response && error.response.data) {
          this.error += `: ${error.response.data.message || "服务器内部错误"}`;
        }
        throw error;
      } finally {
        this.isLoading = false;
      }
    },

    async addMaintenanceRecord(recordData) {
      this.isLoading = true;
      this.error = null;
      // console.log("MaintenanceStore: 准备添加保养记录 (原始数据):", recordData);

      try {
        const payload = {
          vehicle_id: recordData.vehicle_id,
          component_id: recordData.component_id,
          maintenance_date: recordData.maintenance_date,
          mileage_at_maintenance: Number(recordData.mileage_at_maintenance),
          notes: recordData.notes,
        };
        // console.log("MaintenanceStore: 发送到API的保养记录 payload:", payload);

        const response = await apiClient.post("/maintenance_records", payload);

        const newRecord = response.data;

        this.records.unshift(newRecord); // Add to the beginning of the list
        // console.log(
        //   "MaintenanceStore: 保养记录已通过API添加 (via apiClient)",
        //   newRecord,
        // );
        return newRecord;
      } catch (error) {
        console.error("MaintenanceStore: Error adding record:", error);
        this.error = "添加保养记录失败";
        if (error.response && error.response.data) {
          this.error += `: ${error.response.data.message || "服务器内部错误"}`;
        }
        throw error;
      } finally {
        this.isLoading = false;
      }
    },

    async deleteMaintenanceRecord(recordId) {
      this.isLoading = true;
      this.error = null;
      // console.log(`MaintenanceStore: 准备删除保养记录 ID: ${recordId}`);

      try {
        await apiClient.delete(`/maintenance_records/${recordId}`);

        const index = this.records.findIndex((r) => r.id === recordId);
        if (index !== -1) {
          this.records.splice(index, 1);
        }

        // console.log(
        //   `MaintenanceStore: 保养记录 ID: ${recordId} 已通过API删除 (via apiClient)`,
        // );
      } catch (error) {
        console.error("MaintenanceStore: Error deleting record:", error);
        this.error = "删除保养记录失败";
        if (error.response && error.response.data) {
          this.error += `: ${error.response.data.message || "服务器内部错误"}`;
        }
        throw error;
      } finally {
        this.isLoading = false;
      }
    },

    // TODO: 实现 markAsMaintained, addRecord 等 actions
  },
});
