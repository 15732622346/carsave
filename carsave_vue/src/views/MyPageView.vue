<template>
  <div class="my-page-view">
    <!-- Removed Page Header -->

    <!-- Removed User Info Section -->

    <section class="actions-section">
      <button @click="goToDonatePage" class="action-button donate-button">
        <span class="button-icon">💖</span> 支持我们
      </button>
      <!-- Removed Logout Button -->
    </section>

    <footer class="page-footer">
      <p>版本号: {{ appVersion }}</p>
    </footer>
  </div>
</template>

<script>
// import { useAuthStore } from "@/store/auth"; // Removed unused import
import { useRouter } from "vue-router";
import { computed } from "vue";

export default {
  name: "MyPageView",
  setup() {
    // const authStore = useAuthStore(); // Not strictly needed if userName and logoutUser are removed
    const router = useRouter();

    // const userName = computed(() => authStore.user?.username || '未登录用户'); // Removed
    const appVersion = computed(() => process.env.VUE_APP_VERSION || "1.0.0");

    const goToDonatePage = () => {
      router.push("/donate");
    };

    // const logoutUser = async () => { ... }; // Removed

    return {
      // userName, // Removed
      appVersion,
      goToDonatePage,
      // logoutUser, // Removed
    };
  },
};
</script>

<style scoped>
.my-page-view {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 20px;
  font-family: Arial, sans-serif;
  color: #333;
  min-height: calc(100vh - 60px); /* Adjust based on potential tab bar height */
  box-sizing: border-box;
  justify-content: center; /* Center content vertically now */
}

/* Removed .page-header styles */

/* Removed .user-info-section and related styles */
/* Removed .user-avatar and .avatar-icon styles */
/* Removed .user-details styles */

.actions-section {
  width: 100%;
  max-width: 300px; /* Adjusted max-width for a single button */
  display: flex;
  flex-direction: column;
  gap: 15px;
  margin-bottom: 20px; /* Add some margin below the button */
}

.action-button {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 12px 20px;
  border: none;
  border-radius: 5px;
  font-size: 1.1em;
  cursor: pointer;
  transition: background-color 0.3s ease;
  text-align: center; /* Center text in button */
  width: 100%;
}

.button-icon {
  margin-right: 10px;
  font-size: 1.2em;
}

.donate-button {
  background-color: #ffc107;
  color: #333;
}
.donate-button:hover {
  background-color: #e0a800;
}

/* Removed .logout-button styles */

.page-footer {
  /* position: absolute; */ /* Removed absolute positioning to allow natural flow */
  /* bottom: 20px; */
  /* left: 0; */
  /* right: 0; */
  padding-top: 20px; /* Keep some padding */
  text-align: center;
  font-size: 0.9em;
  color: #777;
  width: 100%;
}
</style>
