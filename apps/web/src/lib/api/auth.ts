import { apiClient } from './client';

export const authApi = {
  login: async (email: string, password: string) => {
    const { data } = await apiClient.post('/auth/login', { email, password });
    return data;
  },
  me: async () => {
    const { data } = await apiClient.get('/auth/me');
    return data.data;
  },
  refresh: async (refresh_token: string) => {
    const { data } = await apiClient.post('/auth/refresh', { refresh_token });
    return data;
  },
};
