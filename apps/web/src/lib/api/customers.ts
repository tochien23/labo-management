import { apiClient } from './client';

export const customersApi = {
  getAll: async () => {
    const { data } = await apiClient.get('/customers');
    return data;
  },
  create: async (payload: any) => {
    const { data } = await apiClient.post('/customers', payload);
    return data;
  },
};
