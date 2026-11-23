import { apiClient } from './client';
import { StockTransactionType, OrderType } from '@labo/shared';

export const stockApi = {
  getMaterials: async () => {
    const { data } = await apiClient.get('/stock/materials');
    return data;
  },
  getLowStock: async () => {
    const { data } = await apiClient.get('/stock/materials/low-stock');
    return data;
  },
  createMaterial: async (payload: any) => {
    const { data } = await apiClient.post('/stock/materials', payload);
    return data;
  },
  createTransaction: async (payload: any) => {
    const { data } = await apiClient.post('/stock/transactions', payload);
    return data;
  },
  getHistory: async (materialId: string) => {
    const { data } = await apiClient.get(`/stock/materials/${materialId}/transactions`);
    return data;
  },
  getAllTransactions: async (params?: { type?: StockTransactionType; from?: string; to?: string }) => {
    const { data } = await apiClient.get('/stock/transactions', { params });
    return data;
  },
  deductForOrder: async (orderCode: string, orderType: OrderType, unitsCount: number) => {
    const { data } = await apiClient.post('/stock/deduct-for-order', { orderCode, orderType, unitsCount });
    return data;
  },
};
