import { apiClient } from './client';

export interface CustomerData {
  id?: string;
  name: string;
  clinic_name?: string;
  phone?: string;
  email?: string;
  address?: string;
  created_at?: string;
  updated_at?: string;
  orders?: any[];
}

export const customersApi = {
  getAll: async (): Promise<CustomerData[]> => {
    const { data } = await apiClient.get('/customers');
    return data;
  },
  getOne: async (id: string): Promise<CustomerData> => {
    const { data } = await apiClient.get(`/customers/${id}`);
    return data;
  },
  create: async (payload: Partial<CustomerData>): Promise<CustomerData> => {
    const { data } = await apiClient.post('/customers', payload);
    return data;
  },
  update: async (id: string, payload: Partial<CustomerData>): Promise<CustomerData> => {
    const { data } = await apiClient.patch(`/customers/${id}`, payload);
    return data;
  },
  delete: async (id: string): Promise<{ success: boolean; message: string }> => {
    const { data } = await apiClient.delete(`/customers/${id}`);
    return data;
  },
  importCsv: async (csv: string): Promise<{ importedCount: number; customers: CustomerData[] }> => {
    const { data } = await apiClient.post('/customers/import-csv', { csv });
    return data;
  },
};

