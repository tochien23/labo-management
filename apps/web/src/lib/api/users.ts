import { apiClient } from './client';

export const usersApi = {
  getAll: async () => {
    const { data } = await apiClient.get('/users');
    return data;
  },
  create: async (data: any) => {
    const { data: res } = await apiClient.post('/users', data);
    return res;
  },
  update: async (id: string, data: any) => {
    const { data: res } = await apiClient.patch(`/users/${id}`, data);
    return res;
  },
  delete: async (id: string) => {
    const { data: res } = await apiClient.delete(`/users/${id}`);
    return res;
  },
};

