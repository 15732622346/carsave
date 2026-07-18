<template>
  <!-- 当 inline 为 true 时，渲染为普通卡片；否则渲染为覆盖式模态框 -->
  <view v-if="isVisible" :class="inline ? 'inline-wrapper' : 'modal-backdrop'" @tap.stop>
    <view :class="inline ? 'inline-card' : 'modal-card'">
      <text class="modal-title">录入保养记录</text>
      <view class="form-field">
        <text class="label">保养日期</text>
        <picker mode="date" :value="maintenanceDate" @change="onDateChange">
          <view class="picker-value">{{ maintenanceDate }}</view>
        </picker>
      </view>
      <view class="form-field">
        <text class="label">保养时里程 (km)</text>
        <input class="input" type="number" v-model="mileage" />
      </view>
      <view class="form-field">
        <text class="label">备注</text>
        <textarea class="textarea" v-model="notes" placeholder="可留空" />
      </view>
      <view class="actions">
        <button class="btn btn-cancel" @tap="emit('close')">取消</button>
        <button class="btn btn-save" @tap="saveRecord">保存</button>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
/// <reference types="@tarojs/taro" />
import { ref, watch } from 'vue'
import dayjs from 'dayjs'
import Taro from '@tarojs/taro'

interface Props {
  isVisible: boolean
  componentId: string
  vehicleId: string
  defaultMileage: number
  inline?: boolean // 是否以内嵌模式渲染
}
const props = defineProps<Props>()
const emit = defineEmits(['save', 'close'])

const maintenanceDate = ref(dayjs().format('YYYY-MM-DD'))
const mileage = ref(props.defaultMileage)
const notes = ref('')

watch(() => props.isVisible, vis => {
  if (vis) {
    maintenanceDate.value = dayjs().format('YYYY-MM-DD')
    mileage.value = props.defaultMileage
    notes.value = ''
  }
})

function onDateChange(e) {
  maintenanceDate.value = e.detail.value
}

function saveRecord() {
  if (!mileage.value) {
    Taro.showToast({ title: '请输入里程', icon: 'none' })
    return
  }
  emit('save', {
    component_id: props.componentId,
    vehicle_id: props.vehicleId,
    maintenance_date: maintenanceDate.value,
    mileage_at_maintenance: Number(mileage.value),
    notes: notes.value,
  })
}
</script>

<style scoped>
.modal-backdrop {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 999;
}
.modal-card {
  width: 80%;
  background: #fff;
  border-radius: 12rpx;
  padding: 32rpx;
}
.modal-title {
  font-size: 32rpx;
  font-weight: bold;
  margin-bottom: 24rpx;
  text-align: center;
}
.form-field {
  margin-bottom: 24rpx;
}
.label {
  display: block;
  font-size: 28rpx;
  margin-bottom: 8rpx;
}
.input,
.textarea,
.picker-value {
  width: 100%;
  border: 1rpx solid #ccc;
  border-radius: 8rpx;
  padding: 12rpx;
  font-size: 28rpx;
  box-sizing: border-box;
}
.actions {
  display: flex;
  justify-content: flex-end;
  gap: 24rpx;
  margin-top: 16rpx;
}
.btn {
  padding: 16rpx 32rpx;
  border-radius: 8rpx;
  font-size: 28rpx;
}
.btn-cancel {
  background: #f0f0f0;
  color: #333;
}
.btn-save {
  background: #007aff;
  color: #fff;
}

/* 内嵌模式：不使用遮罩，只渲染为普通卡片样式 */
.inline-wrapper {
  width: 100%;
}
.inline-card {
  background: #ffffff;
  border-radius: 16rpx;
  padding: 32rpx;
  margin-top: 24rpx;
  box-shadow: 0 4rpx 8rpx rgba(0, 0, 0, 0.05);
}
</style> 