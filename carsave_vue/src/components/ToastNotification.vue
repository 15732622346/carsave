<template>
  <transition name="toast-fade">
    <div v-if="isVisible" class="toast-notification" :class="`toast-${type}`">
      <p>{{ message }}</p>
      <button v-if="showCloseButton" @click="closeToast" class="close-button">
        &times;
      </button>
    </div>
  </transition>
</template>

<script setup>
import { watch, defineProps, defineEmits, onUnmounted } from "vue";

// eslint-disable-next-line no-undef, no-unused-vars
const props = defineProps({
  isVisible: {
    type: Boolean,
    required: true,
  },
  message: {
    type: String,
    required: true,
  },
  type: {
    type: String,
    default: "info", // 'success', 'error', 'warning', 'info'
    validator: (value) =>
      ["success", "error", "warning", "info"].includes(value),
  },
  duration: {
    type: Number,
    default: 3000, // Duration in milliseconds before auto-closing
  },
  showCloseButton: {
    // Option to show a manual close button
    type: Boolean,
    default: false,
  },
});

// eslint-disable-next-line no-undef
const emit = defineEmits(["close"]);

let timer = null;

const closeToast = () => {
  if (timer) {
    clearTimeout(timer);
    timer = null;
  }
  emit("close");
};

watch(
  () => props.isVisible,
  (newValue) => {
    if (newValue && props.duration > 0) {
      if (timer) clearTimeout(timer); // Clear existing timer if any
      timer = setTimeout(() => {
        closeToast();
      }, props.duration);
    }
    // If visibility becomes false externally, clear timer
    if (!newValue && timer) {
      clearTimeout(timer);
      timer = null;
    }
  },
);

// Clear timer when component is unmounted
onUnmounted(() => {
  if (timer) {
    clearTimeout(timer);
  }
});
</script>

<style scoped>
.toast-notification {
  position: fixed;
  bottom: 20px; /* Position at the bottom */
  left: 50%;
  transform: translateX(-50%);
  padding: 12px 20px;
  border-radius: 6px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
  z-index: 1050; /* High z-index */
  color: #fff;
  font-size: 0.95em;
  display: flex;
  align-items: center;
  justify-content: space-between;
  min-width: 250px; /* Minimum width */
  max-width: 90%; /* Max width relative to screen */
}

.toast-success {
  background-color: #4caf50; /* Green */
}

.toast-error {
  background-color: #f44336; /* Red */
}

.toast-warning {
  background-color: #ff9800; /* Orange */
}

.toast-info {
  background-color: #2196f3; /* Blue */
}

.toast-notification p {
  margin: 0;
  margin-right: 15px; /* Space between message and close button if shown */
}

.close-button {
  background: none;
  border: none;
  color: rgba(255, 255, 255, 0.8);
  font-size: 1.4em;
  line-height: 1;
  cursor: pointer;
  padding: 0 0 0 10px; /* Padding left */
}
.close-button:hover {
  color: #fff;
}

/* Fade Animation */
.toast-fade-enter-active,
.toast-fade-leave-active {
  transition:
    opacity 0.4s ease,
    transform 0.4s ease;
}

.toast-fade-enter-from,
.toast-fade-leave-to {
  opacity: 0;
  transform: translate(-50%, 20px); /* Start from below */
}

.toast-fade-enter-to,
.toast-fade-leave-from {
  opacity: 1;
  transform: translate(-50%, 0);
}
</style>
