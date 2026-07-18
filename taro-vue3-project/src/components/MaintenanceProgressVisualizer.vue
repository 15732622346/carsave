<template>
  <view class="progress-visualizer" :style="{ width: width + 'px', height: height + 'px' }">
    <canvas
      :canvas-id="canvasId"
      :style="{ width: width + 'px', height: height + 'px' }"
      :width="width"
      :height="height"
    ></canvas>
  </view>
</template>

<script setup lang="ts">
import { onMounted, computed } from 'vue'
import Taro from '@tarojs/taro'

interface Props {
  currentValue: number
  cycleValue: number
  overallTargetMileage: number
  statusColor: 'good' | 'warning' | 'danger' | string
  unit?: string
  width?: number
  height?: number
}

const props = defineProps<Props>()
const width = props.width || 300
const height = props.height || 70
const canvasId = `progress-${Math.random().toString(36).substr(2, 8)}`

const startX = 10
const endX = width - 10
const centerY = height / 2
// 线条振幅调至 25% 高度，视觉更明显
const amplitude = height * 0.25

const minVisualPercentage = 0.1

const ratio = computed(() => {
  if (!props.overallTargetMileage || props.overallTargetMileage <= 0) return 0
  return props.currentValue / props.overallTargetMileage
})

const visualRatio = computed(() => {
  const a = ratio.value
  if (a <= 0) return minVisualPercentage
  if (a >= 1 || a > 1 - minVisualPercentage) return 1 - minVisualPercentage
  if (a < minVisualPercentage) return minVisualPercentage
  return a
})

// 追加概要文字与基准线所需计算 ----------------------
const labelFontSize = Math.min(10, Math.max(8, Math.round(height / 7.5)))
const labelPadding = labelFontSize * 0.3
const verticalLabelOffset = labelFontSize * 0.4 + labelPadding

const topCurvePeakY = centerY - amplitude
const bottomCurvePeakY = centerY + amplitude

const drivenX = computed(() => startX + (endX - startX) * visualRatio.value)

// 概要文字内容
const drivenLabelText = computed(() => `行驶里程: ${props.currentValue.toFixed(0)} ${props.unit || ''}`)
const overallTargetLabelText = computed(() =>
  props.overallTargetMileage ? `总目标: ${props.overallTargetMileage.toFixed(0)} ${props.unit || ''}` : ''
)
const cycleText = computed(() => `保养周期: ${props.cycleValue.toFixed(0)} ${props.unit || ''}`)
const remainingToOverallTargetText = computed(() => {
  if (!props.overallTargetMileage) return ''
  const remaining = props.overallTargetMileage - props.currentValue
  return remaining <= 0 ? '剩余: 已达标或超出' : `剩余: ${remaining.toFixed(0)} ${props.unit || ''}`
})

// 概要文字位置
const drivenLabelPos = computed(() => ({
  x: startX + Math.max(labelFontSize * 2.5, (drivenX.value - startX) * 0.5),
  y: topCurvePeakY - verticalLabelOffset,
}))

const overallTargetLabelPos = computed(() => ({
  x: startX + (endX - startX) / 2,
  y: bottomCurvePeakY + verticalLabelOffset + labelFontSize,
}))

const baseCycleRemainingX = computed(() =>
  endX - Math.max(labelFontSize * 5, (endX - drivenX.value) * 0.5),
)
const baseCycleRemainingY = topCurvePeakY - verticalLabelOffset

const cycleLabelPos = computed(() => ({ x: baseCycleRemainingX.value, y: baseCycleRemainingY }))
const remainingLabelPos = computed(() => ({ x: baseCycleRemainingX.value, y: baseCycleRemainingY + labelFontSize * 1.2 }))
// -----------------------------------------------------

function getStatusColor() {
  switch (props.statusColor) {
    case 'good':
      return '#66BB6A'
    case 'warning':
      return '#FFA726'
    case 'danger':
      return '#EF5350'
    default:
      return '#BDBDBD'
  }
}

onMounted(() => {
  const ctx = Taro.createCanvasContext(canvasId)
  // 灰色基准线
  ctx.setStrokeStyle('#BDBDBD')
  ctx.setLineWidth(1.5)
  ctx.beginPath()
  ctx.moveTo(startX, centerY)
  ctx.lineTo(endX, centerY)
  ctx.stroke()

  // 底部黄色曲线（总体目标线）
  ctx.setStrokeStyle('#FFCA28')
  ctx.setLineWidth(2.2)
  ctx.setLineCap('round')
  ctx.beginPath()
  const controlXBottom = startX + (endX - startX) / 2
  ctx.moveTo(startX, centerY)
  ctx.quadraticCurveTo(controlXBottom, centerY + amplitude, endX, centerY)
  ctx.stroke()

  // 已行驶曲线
  const drivenColor = getStatusColor()
  ctx.setStrokeStyle(drivenColor)
  ctx.setLineWidth(2.8)
  ctx.setLineCap('round')
  ctx.beginPath()
  const dX = drivenX.value
  const controlX1 = startX + (dX - startX) / 2
  const controlY = topCurvePeakY
  ctx.moveTo(startX, centerY)
  ctx.quadraticCurveTo(controlX1, controlY, dX, centerY)
  ctx.stroke()

  // 剩余曲线
  ctx.setStrokeStyle('#EF5350')
  ctx.setLineWidth(2.2)
  ctx.setLineCap('round')
  ctx.beginPath()
  const controlX2 = dX + (endX - dX) / 2
  ctx.moveTo(dX, centerY)
  ctx.quadraticCurveTo(controlX2, controlY, endX, centerY)
  ctx.stroke()

  // 绘制文字
  ctx.setFillStyle('#212121')
  ctx.setFontSize(labelFontSize)
  if (drivenLabelText.value) ctx.fillText(drivenLabelText.value, drivenLabelPos.value.x, drivenLabelPos.value.y)
  if (overallTargetLabelText.value) ctx.fillText(overallTargetLabelText.value, overallTargetLabelPos.value.x, overallTargetLabelPos.value.y)
  if (cycleText.value) ctx.fillText(cycleText.value, cycleLabelPos.value.x, cycleLabelPos.value.y)
  if (remainingToOverallTargetText.value) ctx.fillText(remainingToOverallTargetText.value, remainingLabelPos.value.x, remainingLabelPos.value.y)

  ctx.draw()
})
</script>

<style scoped>
.progress-visualizer {
  display: flex;
  justify-content: center;
  align-items: center;
}
</style> 