<template>
  <div class="slider-captcha-wrapper" :style="{width: width + 'px', maxWidth: '100%', margin: 'auto', position: 'relative'}">
    <div v-if="imgError" class="img-error">图片加载失败，请点击"换一张"重试</div>
    <canvas v-show="!imgError" ref="mainCanvas" :width="width" :height="height" class="slider-canvas"></canvas>
    <canvas
      v-show="!imgError"
      ref="blockCanvas"
      width="60"
      height="60"
      class="slider-block"
      :class="{ shake: shakeBlock, error: failBlock }"
      :style="{ top: puzzleY + 'px', left: sliderValue + 'px' }"
    ></canvas>
    <div
      v-show="!imgError"
      ref="sliderBar"
      class="slider-bar"
      :class="{ dragging, verified }"
      @mousedown="onSliderDown"
      @touchstart="onSliderDown"
    >
      <div
        class="slider-btn"
        :style="{ left: sliderValue + 'px', background: verified ? '#4caf50' : (dragging ? '#90caf9' : '#2196f3') }"
      >
        <span v-if="verified">✔</span>
        <span v-else>→</span>
      </div>
    </div>
    <transition name="fade">
      <div v-if="failBlock" class="fail-tip">验证失败，请重试</div>
    </transition>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted, watch, nextTick } from 'vue';
const props = defineProps({
  img: { type: String, required: true },
  width: { type: Number, default: 310 },
  height: { type: Number, default: 140 }
});
const emit = defineEmits(['success', 'fail']);

const mainCanvas = ref(null);
const blockCanvas = ref(null);
const sliderBar = ref(null);
const dragging = ref(false);
const startX = ref(0);
const sliderValue = ref(0);
const verified = ref(false);
const imgError = ref(false);
const shakeBlock = ref(false);
const failBlock = ref(false);
let puzzleX = 0;
let puzzleY = 0;
let imgObj = null;

function getRandom(min, max) {
  return Math.floor(Math.random() * (max - min)) + min;
}

function drawPuzzle(ctx, x, y) {
  ctx.save();
  ctx.globalAlpha = 0.7;
  ctx.beginPath();
  ctx.rect(x, y, 60, 60);
  ctx.fillStyle = '#fff';
  ctx.fill();
  ctx.restore();
  ctx.save();
  ctx.strokeStyle = '#2196f3';
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, 60, 60);
  ctx.restore();
}

function drawBlock(ctx, img, x, y) {
  ctx.clearRect(0, 0, 60, 60);
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, 60, 60);
  ctx.clip();
  ctx.drawImage(img, x, y, 60, 60, 0, 0, 60, 60);
  ctx.restore();
  ctx.save();
  ctx.strokeStyle = '#2196f3';
  ctx.lineWidth = 2;
  ctx.shadowColor = '#2196f3';
  ctx.shadowBlur = 4;
  ctx.strokeRect(0, 0, 60, 60);
  ctx.restore();
}

function drawAll() {
  if (!imgObj) return;
  const ctx = mainCanvas.value.getContext('2d');
  const blockCtx = blockCanvas.value.getContext('2d');
  ctx.clearRect(0, 0, props.width, props.height);
  ctx.drawImage(imgObj, 0, 0, props.width, props.height);
  drawPuzzle(ctx, puzzleX, puzzleY);
  drawBlock(blockCtx, imgObj, puzzleX, puzzleY);
}

function resetPuzzle() {
  puzzleX = getRandom(10, props.width - 70);
  puzzleY = Math.floor((props.height - 60) / 2);
  sliderValue.value = 0;
  verified.value = false;
  shakeBlock.value = false;
  failBlock.value = false;
  imgError.value = false;
  imgObj = null;
  loadImg();
}

function loadImg() {
  const img = new window.Image();
  img.crossOrigin = 'anonymous';
  img.src = props.img;
  img.onload = () => {
    imgObj = img;
    nextTick(drawAll);
  };
  img.onerror = () => {
    imgError.value = true;
  };
}

function onSliderDown(e) {
  if (verified.value || imgError.value) return;
  dragging.value = true;
  startX.value = e.type === 'touchstart' ? e.touches[0].clientX : e.clientX;
  document.addEventListener('mousemove', onSliderMove);
  document.addEventListener('mouseup', onSliderUp);
  document.addEventListener('touchmove', onSliderMove);
  document.addEventListener('touchend', onSliderUp);
}
function onSliderMove(e) {
  if (!dragging.value || verified.value) return;
  const clientX = e.type === 'touchmove' ? e.touches[0].clientX : e.clientX;
  let moveX = clientX - startX.value;
  moveX = Math.max(0, Math.min(moveX, props.width - 60));
  sliderValue.value = moveX;
}
function onSliderUp() {
  if (!dragging.value || verified.value) return;
  dragging.value = false;
  document.removeEventListener('mousemove', onSliderMove);
  document.removeEventListener('mouseup', onSliderUp);
  document.removeEventListener('touchmove', onSliderMove);
  document.removeEventListener('touchend', onSliderUp);
  if (Math.abs(sliderValue.value - puzzleX) < 8) {
    verified.value = true;
    failBlock.value = false;
    shakeBlock.value = false;
    emit('success');
  } else {
    sliderValue.value = 0;
    failBlock.value = true;
    shakeBlock.value = true;
    setTimeout(() => {
      shakeBlock.value = false;
    }, 400);
    emit('fail');
  }
}

onMounted(() => {
  resetPuzzle();
});
watch(() => props.img, () => {
  resetPuzzle();
});
onUnmounted(() => {
  document.removeEventListener('mousemove', onSliderMove);
  document.removeEventListener('mouseup', onSliderUp);
  document.removeEventListener('touchmove', onSliderMove);
  document.removeEventListener('touchend', onSliderUp);
});
</script>

<style scoped>
.slider-captcha-wrapper {
  position: relative;
  min-height: 120px;
  margin-bottom: 10px;
}
.slider-canvas {
  border-radius: 8px;
  box-shadow: 0 2px 8px #eee;
  width: 100%;
  display: block;
  background: #f8f8f8;
}
.slider-block {
  position: absolute;
  z-index: 2;
  border-radius: 8px;
  box-shadow: 0 2px 8px #2196f3;
  background: #fff;
  transition: box-shadow 0.2s, border 0.2s, left 0.2s;
}
.slider-block.shake {
  animation: shake 0.4s;
}
.slider-block.error {
  border: 2px solid #e74c3c;
  box-shadow: 0 2px 8px #e74c3c;
}
@keyframes shake {
  0% { transform: translateX(0); }
  20% { transform: translateX(-8px); }
  40% { transform: translateX(8px); }
  60% { transform: translateX(-8px); }
  80% { transform: translateX(8px); }
  100% { transform: translateX(0); }
}
.slider-bar {
  position: absolute;
  left: 0;
  bottom: -40px;
  width: 100%;
  height: 36px;
  background: #f5f5f5;
  border-radius: 18px;
  box-shadow: 0 1px 4px #eee;
  display: flex;
  align-items: center;
  cursor: pointer;
  transition: background 0.2s;
}
.slider-bar.dragging {
  background: #e3f2fd;
}
.slider-bar.verified {
  cursor: not-allowed;
}
.slider-btn {
  position: absolute;
  width: 60px;
  height: 36px;
  border-radius: 18px;
  box-shadow: 0 1px 4px #2196f3;
  color: #fff;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: bold;
  font-size: 16px;
  transition: background 0.2s;
}
.fail-tip {
  color: #e74c3c;
  font-size: 14px;
  margin-top: 4px;
  text-align: center;
}
.fade-enter-active, .fade-leave-active {
  transition: opacity 0.3s;
}
.fade-enter-from, .fade-leave-to {
  opacity: 0;
}
.img-error {
  color: #e74c3c;
  font-size: 14px;
  text-align: center;
  padding: 20px 0;
}
</style> 