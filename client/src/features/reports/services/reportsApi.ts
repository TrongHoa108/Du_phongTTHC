import { axiosInstance } from '@/services/api/axiosInstance';
import { API_ENDPOINTS } from '@/shared/constants/apiEndpoints';

export const reportsApi = {
  getSubmissionStats: (params?: Record<string, unknown>) =>
    axiosInstance.get(`${API_ENDPOINTS.REPORTS}/submissions`, { params }),

  exportReport: (params?: Record<string, unknown>) =>
    axiosInstance.get(`${API_ENDPOINTS.REPORTS}/export`, {
      params,
      responseType: 'blob',
    }),
};
