import { apiClient } from './client';

export const ordersApi = {
  getAll: async (status?: string) => {
    const { data } = await apiClient.get('/orders', { params: status ? { status } : {} });
    return data;
  },
  getOne: async (id: string) => {
    const { data } = await apiClient.get(`/orders/${id}`);
    return data;
  },
  getNextCode: async () => {
    const { data } = await apiClient.get('/orders/next-code');
    return data;
  },
  create: async (payload: any) => {
    const { data } = await apiClient.post('/orders', payload);
    return data;
  },
  update: async (id: string, payload: any) => {
    const { data } = await apiClient.patch(`/orders/${id}`, payload);
    return data;
  },
  cancel: async (id: string) => {
    const { data } = await apiClient.delete(`/orders/${id}`);
    return data;
  },
  remove: async (id: string) => {
    const { data } = await apiClient.delete(`/orders/${id}`);
    return data;
  },
};
