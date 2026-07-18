import axios from 'axios';

const API_BASE_URL = 'https://carsave.lijiangtaobbd.online/api';

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

export const authApi = {
  register: async (email, password) => {
    try {
      const response = await apiClient.post('/auth/register', {
        email,
        password,
      });
      return {
        success: true,
        data: response.data,
      };
    } catch (error) {
      return {
        success: false,
        message: error.response?.data?.message || '注册失败，请稍后重试',
      };
    }
  },
};

export default authApi; 