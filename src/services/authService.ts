import api from '@/lib/api';

export const authService = {
  signup: async (data: { username: string; email: string; password: string }) => {
    const response = await api.post('/auth/signup', data);
    return response.data; // Already unwrapped by interceptor
  },

  login: async (credentials: { email: string; password: string }) => {
    const response = await api.post('/auth/login', credentials);
    // response.data is now the unwrapped object with accessToken
    if (response.data?.accessToken) {
      localStorage.setItem('accessToken', response.data.accessToken);
    }
    return response.data;
  },


  logout: () => {
    localStorage.removeItem('accessToken');
  },

  refreshToken: async () => {
    const response = await api.post('/auth/refresh');
    return response.data;
  },
};
