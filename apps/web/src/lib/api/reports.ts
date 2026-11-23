import { apiClient } from './client';

export const reportsApi = {
  getOrderReport: async (from: string, to: string) => {
    const { data } = await apiClient.get('/reports/orders', { params: { from, to } });
    return data;
  },
  getTechnicianReport: async (from: string, to: string) => {
    const { data } = await apiClient.get('/reports/technicians', { params: { from, to } });
    return data;
  },
  getFinancialReport: async (from: string, to: string) => {
    const { data } = await apiClient.get('/reports/financial', { params: { from, to } });
    return data;
  },
  getStockReport: async () => {
    const { data } = await apiClient.get('/reports/stock');
    return data;
  },
  getExportOrdersCsvUrl: (from: string, to: string) => {
    const base = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';
    return `${base}/reports/export/orders-csv?from=${from}&to=${to}`;
  },
};
