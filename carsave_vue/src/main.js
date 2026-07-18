import { createApp } from "vue";
import App from "./App.vue";
import router from "./router";
import pinia from "./store";
import { useAuthStore } from "./store/auth";
import VConsole from "vconsole";
import '@fortawesome/fontawesome-free/css/all.css';

const app = createApp(App);

// 删除空的 if 语句块，直接启用 vConsole
new VConsole();

app.use(pinia);
app.use(router);

// 尝试自动登录
const authStore = useAuthStore();
authStore.tryAutoLogin();

app.mount("#app");
