import { axiosInstance } from '@/services/api/axiosInstance';
import { API_ENDPOINTS } from '@/shared/constants/apiEndpoints';
import type { ApiResponse } from '@/shared/types/api.types';
import type {
  ApproverRoleOption,
  FormWorkflowConfigResponse,
  FormWorkflowOption,
  PendingTask,
  ProcessedTask,
  WorkflowAction,
  WorkflowConfig,
  WorkflowStep,
} from '../types/workflows.types';

export const DEFAULT_WORKFLOW_KEY = '__default__';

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

  listFormConfigs: () =>
    axiosInstance.get<ApiResponse<FormWorkflowOption[]>>(
      `${API_ENDPOINTS.WORKFLOWS}/config/forms`,
    ),

  getFormConfig: (formType: string, formId: string) =>
    axiosInstance.get<ApiResponse<FormWorkflowConfigResponse>>(
      `${API_ENDPOINTS.WORKFLOWS}/config/forms/${formType}/${formId}`,
    ),

  updateFormConfig: (formType: string, formId: string, steps: WorkflowStep[]) =>
    axiosInstance.put<ApiResponse<FormWorkflowConfigResponse>>(
      `${API_ENDPOINTS.WORKFLOWS}/config/forms/${formType}/${formId}`,
      { steps },
    ),

  getPending: () =>
    axiosInstance.get<ApiResponse<PendingTask[]>>(`${API_ENDPOINTS.WORKFLOWS}/pending`),

  getProcessed: () =>
    axiosInstance.get<ApiResponse<ProcessedTask[]>>(`${API_ENDPOINTS.WORKFLOWS}/processed`),

  viewSubmissionFile: async (fileUrl: string) => {
    const response = await axiosInstance.get('/convert-file-and-submit/view-file', {
      params: { url: fileUrl },
      responseType: 'blob',
    });
    return response.data as Blob;
  },

  approve: (fileId: string, data?: WorkflowAction) =>
    axiosInstance.post(`${API_ENDPOINTS.WORKFLOWS}/${fileId}/approve`, data),

  reject: (fileId: string, data: WorkflowAction) =>
    axiosInstance.post(`${API_ENDPOINTS.WORKFLOWS}/${fileId}/reject`, data),

  returnToStudent: (fileId: string, data: WorkflowAction) =>
    axiosInstance.post(`${API_ENDPOINTS.WORKFLOWS}/${fileId}/return`, data),
};
