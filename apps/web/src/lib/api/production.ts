import { apiClient } from './client';
import { TaskStatus } from '@labo/shared';

export const productionApi = {
  getTasksByOrder: async (orderId: string) => {
    const { data } = await apiClient.get(`/production/orders/${orderId}/tasks`);
    return data;
  },
  getMyTasks: async () => {
    const { data } = await apiClient.get('/production/my-tasks');
    return data;
  },
  assignTask: async (taskId: string, userId: string) => {
    const { data } = await apiClient.patch(`/production/tasks/${taskId}/assign`, { user_id: userId });
    return data;
  },
  updateTaskStatus: async (taskId: string, status: TaskStatus, qcNote?: string, qcPassed?: boolean) => {
    const { data } = await apiClient.patch(`/production/tasks/${taskId}/status`, { status, qc_note: qcNote, qc_passed: qcPassed });
    return data;
  },
  qcReject: async (taskId: string, reason: string, returnToStepOrder?: number) => {
    const { data } = await apiClient.post(`/production/tasks/${taskId}/qc-reject`, { reason, returnToStepOrder });
    return data;
  },
  recommendTechnicians: async (stepName: string) => {
    const { data } = await apiClient.get('/production/recommend-technicians', { params: { stepName } });
    return data;
  },
};
