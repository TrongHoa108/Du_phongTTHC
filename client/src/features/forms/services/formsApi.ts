import { axiosInstance } from '@/services/api/axiosInstance';
import { API_ENDPOINTS } from '@/shared/constants/apiEndpoints';
import type { ApiResponse, PaginatedResponse } from '@/shared/types/api.types';
import type { FormTemplate, Submission, ImportedForm } from '../types/forms.types';

export const formsApi = {
  getTemplates: () =>
    axiosInstance.get<ApiResponse<FormTemplate[]>>(API_ENDPOINTS.FORMS),

  getTemplate: (id: string) =>
    axiosInstance.get<ApiResponse<FormTemplate>>(`${API_ENDPOINTS.FORMS}/${id}`),

  getSubmissions: (params?: Record<string, unknown>) =>
    axiosInstance.get<PaginatedResponse<Submission>>(API_ENDPOINTS.SUBMISSIONS, {
      params,
    }),

  createSubmission: (data: Partial<Submission>) =>
    axiosInstance.post<ApiResponse<Submission>>(API_ENDPOINTS.SUBMISSIONS, data),

  submitForm: (id: string) =>
    axiosInstance.post(`${API_ENDPOINTS.SUBMISSIONS}/${id}/submit`),

  //Import Form
  importForms: (file: File) => {
    const formData = new FormData();
    formData.append('file', file);
    return axiosInstance.post(API_ENDPOINTS.IMPORT_FORMS, formData);
  },

  getImportedForms: () =>
    axiosInstance.get<ApiResponse<ImportedForm[]>>(API_ENDPOINTS.IMPORT_FORMS),

  deleteImportedForm: (id: string) =>
    axiosInstance.delete<ApiResponse<void>>(`${API_ENDPOINTS.IMPORT_FORMS}/${id}`),
};
