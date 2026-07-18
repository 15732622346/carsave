import { createRouter, createWebHashHistory } from "vue-router";
import HomeView from "../views/HomeView.vue"; // 假设我们有一个 HomeView.vue
import LoginView from "../views/LoginView.vue"; // 引入登录视图
import RegisterView from "../views/RegisterView.vue"; // 引入注册视图
import ForgotPasswordView from "../views/ForgotPasswordView.vue";
import VehicleListView from "../views/VehicleListView.vue"; // 引入车辆列表视图
import VehicleFormView from "../views/VehicleFormView.vue"; // 引入车辆表单视图
import MaintenanceView from "../views/MaintenanceView.vue"; // 引入保养视图
import DonateView from "../views/DonateView.vue"; // <-- Import DonateView
import MyPageView from "../views/MyPageView.vue"; // <-- Import MyPageView
import { useAuthStore } from "../store/auth.js"; // Removed testExport

const routes = [
  {
    path: "/",
    name: "home",
    component: HomeView,
    meta: { requiresAuth: true }, // 新增，首页需要登录
  },
  {
    path: "/login",
    name: "login",
    component: LoginView,
  },
  {
    path: "/register",
    name: "register",
    component: RegisterView,
  },
  {
    path: "/forgot-password",
    name: "forgot-password",
    component: ForgotPasswordView,
  },
  {
    path: "/vehicles",
    name: "vehicle-list",
    component: VehicleListView,
    meta: { requiresAuth: true }, // 标记此路由需要认证
  },
  {
    path: "/vehicles/add",
    name: "vehicle-add",
    component: VehicleFormView,
    meta: { requiresAuth: true },
  },
  {
    path: "/vehicles/edit/:id", // :id 是动态路由参数
    name: "vehicle-edit",
    component: VehicleFormView,
    meta: { requiresAuth: true },
  },
  {
    path: "/maintenance",
    name: "maintenance",
    component: MaintenanceView,
    meta: { requiresAuth: true },
  },
  // TODO: 添加保养组件添加/编辑的路由
  // {
  //   path: '/maintenance/add',
  //   name: 'maintenance-add',
  //   component: () => import('../views/MaintenanceFormView.vue'),
  //   meta: { requiresAuth: true }
  // },
  // {
  //   path: '/maintenance/edit/:id',
  //   name: 'maintenance-edit',
  //   component: () => import('../views/MaintenanceFormView.vue'),
  //   meta: { requiresAuth: true }
  // },
  // 后续可以添加更多路由，例如车辆列表、保养页面等
  // {
  //   path: '/vehicles',
  //   name: 'vehicles',
  //   // route level code-splitting
  //   // this generates a separate chunk (vehicles.[hash].js) for this route
  //   // which is lazy-loaded when the route is visited.
  //   component: () => import(/* webpackChunkName: "vehicles" */ '../views/VehicleListView.vue')
  // }
  {
    path: "/donate",
    name: "donate",
    component: DonateView,
    meta: { requiresAuth: false }, // 不需要认证即可访问
  },
  {
    path: "/profile",
    name: "my-page",
    component: MyPageView,
    meta: { requiresAuth: true }, // 需要认证才能访问
  },
];

const router = createRouter({
  history: createWebHashHistory(),
  routes,
});

// 全局前置守卫
router.beforeEach((to, from, next) => {
  // 检查 URL 中是否有 token 参数 (来自小程序 web-view)
  const tokenFromUrl = to.query.token;

  try {
    const authStore = useAuthStore();

    if (tokenFromUrl && typeof tokenFromUrl === "string") {
      console.log("Router Guard: Found token in URL:", tokenFromUrl);
      authStore.setAuthData(tokenFromUrl, null);

      // eslint-disable-next-line no-unused-vars
      const { token: _, ...queryWithoutToken } = to.query;
      next({ ...to, query: queryWithoutToken, hash: to.hash, replace: true });
      return;
    }

    // 原有的调试日志和认证检查逻辑
    // console.log("Router Guard - authModule:", authModule);
    // console.log(
    //   "Router Guard - typeof useAuthStore:",
    //   typeof useAuthStore,
    //   useAuthStore,
    // );
    // console.log(
    //   "Router Guard - typeof testExport:",
    //   typeof testExport,
    //   testExport,
    // );

    // if (typeof testExport === "function") {
    //   try {
    //     testExport();
    //   } catch (e) {
    //     console.error("Router Guard - Error calling testExport:", e);
    //   }
    // } else {
    //   console.warn("Router Guard - testExport is not a function");
    // }

    if (to.meta.requiresAuth && !authStore.isAuthenticated) {
      next({ name: "login", query: { redirect: to.fullPath } });
    } else {
      next();
    }
  } catch (e) {
    console.error(
      "Router Guard - Error calling useAuthStore() or processing token:",
      e,
    );
    next({ name: "login" }); // 出现错误时，跳转到登录页
  }
});

export default router;
