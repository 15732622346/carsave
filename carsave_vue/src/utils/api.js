import axios from "axios";
import { useAuthStore } from "../store/auth"; // Adjust path if your auth store is elsewhere

// Define the base URL for your API
// const API_BASE_URL = "http://localhost:3000/api"; // Or from an environment variable

// Create an Axios instance
const apiClient = axios.create({
  baseURL: process.env.VUE_APP_API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

// Request interceptor to add JWT to headers
apiClient.interceptors.request.use(
  (config) => {
    // console.log(
    //   `API Request: ${config.method.toUpperCase()} ${config.url}`,
    // );
    // if (config.params) {
    //   console.log("API Request Params:", config.params);
    // }
    // if (config.data) {
    //   console.log("API Request Data (Body):", config.data);
    // }

    const authStore = useAuthStore();
    const token = authStore.token;
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
      // console.log("API Client: Authorization header added.");
    } else {
      // console.log(
      //   "API Client: No token found, request will be sent without Authorization header.",
      // );
    }
    return config;
  },
  (error) => {
    // Log request error
    console.error("API Request Error:", error);
    return Promise.reject(error);
  },
);

// Optional: Response interceptor for global error handling
apiClient.interceptors.response.use(
  (response) => {
    // console.log(
    //   `API Response: ${response.status} from ${response.config.method.toUpperCase()} ${response.config.url}`,
    // );
    // console.log("API Response Data:", response.data); // Can be very verbose
    return response;
  },
  (error) => {
    // Log error response details
    if (error.response) {
      console.error(
        `API Error Response: ${error.response.status} ${error.response.config.method?.toUpperCase()} ${error.response.config.url}`,
        error.response.data,
      );
      // console.error("API Error Response Data:", error.response.data); // This line would be redundant if above is fixed
    } else if (error.request) {
      // The request was made but no response was received
      console.error(
        "API Error: No response received for request",
        error.request,
      );
    } else {
      // Something happened in setting up the request that triggered an Error
      console.error("API Error: Error setting up request", error.message);
    }
    // Any status codes that falls outside the range of 2xx cause this function to trigger
    // You can handle global errors here, e.g., redirect to login on 401
    if (error.response && error.response.status === 401) {
      const authStore = useAuthStore();
      authStore.logout(); // Or a more specific action like 'handleUnauthorized'
      // Potentially redirect to login page
      // console.error('Unauthorized, logging out or redirecting...');
      // Example: window.location.href = '/login'; (This might not work directly in all uni-app contexts)
    }
    return Promise.reject(error);
  },
);

export default apiClient;
