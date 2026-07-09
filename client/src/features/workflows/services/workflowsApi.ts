import { axiosInstance } from '@/services/api/axiosInstance';
import { API_ENDPOINTS } from '@/shared/constants/apiEndpoints';
import type { ApiResponse } from '@/shared/types/api.types';
import type {
  ApproverRoleOption,
  PendingTask,
  ProcessedTask,
  WorkflowAction,
  WorkflowConfig,
  WorkflowStep,
} from '../types/workflows.types';

export const workflowsApi = {
  getDefaultConfig: () =>
    axiosInstance.get<ApiResponse<WorkflowConfig>>(`${API_ENDPOINTS.WORKFLOWS}/config/default`),

  updateDefaultConfig: (steps: WorkflowStep[]) =>
    axiosInstance.put<ApiResponse<WorkflowConfig>>(`${API_ENDPOINTS.WORKFLOWS}/config/default`, {
      steps,
    }),

  getApproverRoles: () =>
    axiosInstance.get<ApiResponse<ApproverRoleOption[]>>(
      `${API_ENDPOINTS.WORKFLOWS}/config/approver-roles`,
    ),

  getPending: () =>
    axiosInstance.get<ApiResponse<PendingTask[]>>(`${API_ENDPOINTS.WORKFLOWS}/pending`),

  getProcessed: () =>
    axiosInstance.get<ApiResponse<ProcessedTask[]>>(`${API_ENDPOINTS.WORKFLOWS}/processed`),

  approve: (fileId: string, data?: WorkflowAction) =>
    axiosInstance.post(`${API_ENDPOINTS.WORKFLOWS}/${fileId}/approve`, data),

  reject: (fileId: string, data: WorkflowAction) =>
    axiosInstance.post(`${API_ENDPOINTS.WORKFLOWS}/${fileId}/reject`, data),

  returnToStudent: (fileId: string, data: WorkflowAction) =>
    axiosInstance.post(`${API_ENDPOINTS.WORKFLOWS}/${fileId}/return`, data),
};
