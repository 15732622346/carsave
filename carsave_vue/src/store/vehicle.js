import { defineStore } from "pinia";
import apiClient from "../utils/api.js"; // Corrected path
// import { v4 as uuidv4 } from 'uuid'; // 后端会生成ID，暂时不需要前端生成

// 后端API基础URL
// const API_BASE_URL = "http://localhost:3000/api";

// 模拟后端 API延迟 - 在实际API调用中可以移除或仅用于开发
// const apiDelay = (ms) => new Promise(resolve => setTimeout(resolve, ms));

export const useVehicleStore = defineStore("vehicle", {
  state: () => ({
    vehicles: [], // 用户的所有车辆
    selectedVehicleId: null, // 新增: 用于存储当前选中的车辆ID
    isLoading: false,
    error: null,
  }),
  getters: {
    // getVehicleById: (state) => (id) => state.vehicles.find(v => v.id === id), // 如果需要，可以基于当前state实现
  },
  actions: {
    async fetchVehicles() {
      this.isLoading = true;
      this.error = null;
      try {
        // await apiDelay(800); // 移除模拟延迟
        const response = await apiClient.get("/vehicles");
        // Map backend snake_case to frontend camelCase for manufacturingDate
        this.vehicles = response.data.map((vehicle) => ({
          ...vehicle,
          id: vehicle.id, // Ensure basic fields are present
          name: vehicle.name,
          mileage: vehicle.mileage,
          manufacturingDate: vehicle.manufacturing_date, // Map manufacturing_date to manufacturingDate
          plateNumber: vehicle.plate_number, // Assuming plate_number from backend needs to be plateNumber
          image: vehicle.image,
          createdAt: vehicle.created_at, // Map created_at to createdAt (if used in frontend)
          updatedAt: vehicle.updated_at, // Map updated_at to updatedAt (if used in frontend)
          // user: vehicle.user, // If user object is also snake_case, map its properties if needed
        }));
        console.log(
          "VehicleStore: 车辆已从API加载并映射 (via apiClient)",
          this.vehicles,
        );
        // localStorage.setItem('my_vehicles', JSON.stringify(this.vehicles)); // 如果还想本地缓存，可以保留
      } catch (e) {
        console.error("VehicleStore: 加载车辆失败", e);
        this.error =
          e.response?.data?.message ||
          e.message ||
          "加载车辆列表失败，请稍后重试。";
      } finally {
        this.isLoading = false;
      }
    },

    async fetchVehicleById(id) {
      this.isLoading = true;
      this.error = null;
      try {
        const response = await apiClient.get(`/vehicles/${id}`); // Axios call
        const vehicle = response.data; // Correct: Axios provides data in response.data

        if (!vehicle) {
          // Should not happen if API guarantees an object or error
          throw new Error(`服务器未返回有效的车辆数据 (ID: ${id})`);
        }

        console.log("VehicleStore: 从API找到车辆", vehicle);

        // 更新本地列表中的对应车辆（如果列表已存在该车辆）
        const index = this.vehicles.findIndex((v) => v.id === vehicle.id); // Use vehicle.id
        if (index !== -1) {
          // Map backend snake_case to frontend camelCase for the fetched vehicle
          this.vehicles[index] = {
            ...vehicle,
            manufacturingDate: vehicle.manufacturing_date,
            plateNumber: vehicle.plate_number,
            createdAt: vehicle.created_at,
            updatedAt: vehicle.updated_at,
          };
        } else {
          // 如果是从详情页直接加载且本地列表没有，可以选择不添加到主列表，
          // 因为表单视图会直接使用返回的数据。
        }

        // 返回映射后的车辆数据给表单
        return {
          ...vehicle,
          id: vehicle.id, // Ensure all necessary fields are explicitly returned for the form
          name: vehicle.name,
          mileage: vehicle.mileage,
          manufacturingDate: vehicle.manufacturing_date,
          plateNumber: vehicle.plate_number,
          image: vehicle.image,
          createdAt: vehicle.created_at, // Good to have, though not directly editable
          updatedAt: vehicle.updated_at, // Good to have
        };
      } catch (e) {
        console.error("VehicleStore: 获取单个车辆失败", e);
        if (e.response) {
          // 后端返回了错误状态码 (4xx, 5xx)
          if (e.response.status === 404) {
            this.error = `无法找到ID为 ${id} 的车辆。`;
          } else {
            this.error =
              e.response.data?.message ||
              `获取车辆详情失败 (状态码: ${e.response.status})。`;
          }
        } else if (e.request) {
          // 请求已发送但没有收到响应
          this.error = "无法连接到服务器，请检查您的网络连接。";
        } else {
          // 设置请求时发生了一些问题
          this.error = e.message || "获取车辆详情时发生未知前端错误。";
        }
        return null; // 返回 null 表示获取失败
      } finally {
        this.isLoading = false;
      }
    },

    async addVehicle(vehicleData) {
      this.isLoading = true;
      this.error = null;
      // console.log(
      //   "VehicleStore: Adding vehicle with data:",
      //   JSON.parse(JSON.stringify(vehicleData)), // Deep copy for logging
      // );
      try {
        // 将输入的 vehicleData (可能为camelCase) 转换为后端期望的 snake_case 格式
        const payload = {
          name: vehicleData.name,
          mileage: vehicleData.mileage,
          manufacturing_date: vehicleData.manufacturingDate, // YYYY-MM-DD string
          plate_number: vehicleData.plateNumber,
          image: vehicleData.image,
          // id 在添加时不发送，由后端生成
        };

        const response = await apiClient.post("/vehicles", payload);
        const newVehicle = response.data;

        // 成功添加后，更新本地的车辆列表
        this.vehicles.push(newVehicle);
        // localStorage.setItem('my_vehicles', JSON.stringify(this.vehicles)); // 如果还想本地缓存

        console.log(
          "VehicleStore: 车辆已通过API添加 (via apiClient)",
          newVehicle,
        );
        return newVehicle; // 可以返回新添加的车辆，方便组件后续操作
      } catch (e) {
        console.error("VehicleStore: 添加车辆失败", e);
        this.error =
          e.response?.data?.message ||
          e.message ||
          "添加车辆失败，请检查输入或联系管理员。";
        // More specific check for conflict when backend might not provide a detailed message
        if (
          e.response?.status === 409 &&
          (!e.response?.data?.message ||
            (typeof e.response.data.message === "string" &&
              e.response.data.message.trim() === ""))
        ) {
          this.error = "添加失败：车辆名称或车牌号可能与现有车辆冲突。"; // More generic conflict message if backend one is missing
        }
        // throw this.error; // DO NOT throw this.error (string)
        throw e; // Re-throw the original error object 'e'
      } finally {
        this.isLoading = false;
      }
    },

    async updateVehicle(vehicleId, vehicleData) {
      this.isLoading = true;
      this.error = null;
      // console.log(
      //   `VehicleStore: Updating vehicle ID ${vehicleId} with data:`,
      //   JSON.parse(JSON.stringify(vehicleData)), // Deep copy for logging
      // );
      try {
        if (!vehicleId) {
          throw new Error("更新车辆失败：车辆ID缺失。");
        }

        // 将输入的 updatedVehicleData (可能为camelCase) 转换为后端期望的 snake_case 格式
        const payload = {
          name: vehicleData.name,
          mileage: vehicleData.mileage,
          manufacturing_date: vehicleData.manufacturingDate, // YYYY-MM-DD string
          plate_number: vehicleData.plateNumber,
          image: vehicleData.image,
        };

        const response = await apiClient.put(`/vehicles/${vehicleId}`, payload);
        const updatedVehicle = response.data;

        // 更新本地列表中的车辆
        const index = this.vehicles.findIndex(
          (v) => v.id === updatedVehicle.id,
        );
        if (index !== -1) {
          this.vehicles[index] = updatedVehicle;
        } else {
          // 如果本地不存在（不太可能，除非列表没同步），可以选择添加或忽略
          this.vehicles.push(updatedVehicle); // 或者重新 fetch 列表
        }
        // localStorage.setItem('my_vehicles', JSON.stringify(this.vehicles)); // 如果还想本地缓存

        console.log(
          "VehicleStore: 车辆已通过API更新 (via apiClient)",
          updatedVehicle,
        );
        return updatedVehicle;
      } catch (e) {
        console.error("VehicleStore: 更新车辆失败", e);
        this.error =
          e.response?.data?.message ||
          e.message ||
          "更新车辆失败，请检查输入或联系管理员。";
        throw this.error;
      } finally {
        this.isLoading = false;
      }
    },

    async deleteVehicle(vehicleId) {
      this.isLoading = true;
      this.error = null;
      // console.log(
      //   `VehicleStore: Deleting vehicle ID ${vehicleId}`,
      // );
      try {
        // await apiDelay(700); // 移除模拟延迟
        await apiClient.delete(`/vehicles/${vehicleId}`);

        // 从本地列表中移除
        this.vehicles = this.vehicles.filter((v) => v.id !== vehicleId);
        // localStorage.setItem('my_vehicles', JSON.stringify(this.vehicles)); // 如果还想本地缓存

        console.log(
          `VehicleStore: 车辆ID ${vehicleId} 已通过API删除 (via apiClient)`,
        );
        if (this.selectedVehicleId === vehicleId) {
          this.selectedVehicleId = null; // 如果删除的是当前选中的车辆，则取消选中
        }
        // TODO: 在实际应用中，可能还需要触发删除与此车辆相关的保养组件和记录的逻辑
      } catch (e) {
        console.error("VehicleStore: 删除车辆失败", e);
        this.error =
          e.response?.data?.message ||
          e.message ||
          "删除车辆失败，请稍后重试。";
        throw this.error;
      } finally {
        this.isLoading = false;
      }
    },

    // 新增 Action
    selectVehicle(vehicleId) {
      const vehicleExists = this.vehicles.some((v) => v.id === vehicleId);
      if (vehicleId === null || vehicleExists) {
        this.selectedVehicleId = vehicleId;
        localStorage.setItem("selectedVehicleId", vehicleId);
        // console.log(`VehicleStore: 选中车辆ID: ${vehicleId}`);
      } else {
        console.warn(
          `VehicleStore: Attempted to select non-existent vehicle ID: ${vehicleId}. Current vehicles:`,
          JSON.parse(JSON.stringify(this.vehicles)),
        );
        // 可选：如果尝试选择一个不存在的ID，可以保持当前选择或置为null
        // this.selectedVehicleId = null; // 例如，如果车辆列表为空但尝试选择一个ID，则保持null
      }
    },
  },
});
