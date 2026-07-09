import { axiosInstance } from '@/services/api/axiosInstance';
import { API_ENDPOINTS } from '@/shared/constants/apiEndpoints';
import type { ApiResponse } from '@/shared/types/api.types';
import type {
  ExportedDocumentResult,
  ImportedForm,
  ManualForm,
  ManualSubmission,
} from '../types/forms.types';

const parseFileName = (contentDisposition?: string, fallback = 'tai-lieu') => {
  if (!contentDisposition) return fallback;
  const utf8Match = contentDisposition.match(/filename\*=UTF-8''([^;]+)/i);
  if (utf8Match?.[1]) {
    return decodeURIComponent(utf8Match[1]);
  }
  const basicMatch = contentDisposition.match(/filename="?([^"]+)"?/i);
  return basicMatch?.[1] || fallback;
};

export const wordTemplatesApi = {
  importTemplate: (file: File, tenDon?: string, description?: string) => {
    const formData = new FormData();
    formData.append('file', file);
    const name = (tenDon || file.name.replace(/\.docx$/i, '')).trim();
    if (name) formData.append('tenDon', name);
    if (description) formData.append('description', description);
    return axiosInstance.post(API_ENDPOINTS.IMPORT_FORMS, formData);
  },

  list: () => axiosInstance.get<ApiResponse<ImportedForm[]>>(API_ENDPOINTS.IMPORT_FORMS),

  get: (id: string) =>
    axiosInstance.get<ApiResponse<ImportedForm>>(`${API_ENDPOINTS.IMPORT_FORMS}/${id}`),

  downloadTemplate: async (id: string, filename?: string) => {
    const response = await axiosInstance.get(`${API_ENDPOINTS.IMPORT_FORMS}/${id}/download`, {
      responseType: 'blob',
    });
    const blob = response.data as Blob;
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename || 'mau-bieu-mau.docx';
    a.click();
    URL.revokeObjectURL(url);
  },

  submitFilled: (loaiDonId: string, file: File, tenNguoiGui?: string) => {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('loaiDonId', loaiDonId);
    if (tenNguoiGui) formData.append('tenNguoiGui', tenNguoiGui);
    return axiosInstance.post('/convert-file-and-submit/submit-filled', formData);
  },

  delete: (id: string) =>
    axiosInstance.delete<ApiResponse<void>>(`${API_ENDPOINTS.IMPORT_FORMS}/${id}`),

  viewFile: async (fileUrl: string): Promise<ExportedDocumentResult> => {
    const response = await axiosInstance.get('/convert-file-and-submit/view-file', {
      params: { url: fileUrl },
      responseType: 'blob',
    });
    return {
      blob: response.data as Blob,
      fileName: parseFileName(response.headers['content-disposition'], 'tai-lieu'),
      contentType: response.headers['content-type'] || response.data.type || 'application/octet-stream',
    };
  },

  listSubmissions: () =>
    axiosInstance.get('/convert-file-and-submit', { params: { limit: 100 } }),
};

export const manualFormsApi = {
  list: (admin = false) =>
    axiosInstance.get<ApiResponse<ManualForm[]>>(API_ENDPOINTS.FORMS, {
      params: admin ? { all: '1' } : undefined,
    }),

  get: (id: string) =>
    axiosInstance.get<ApiResponse<ManualForm>>(`${API_ENDPOINTS.FORMS}/${id}`),

  create: (data: Partial<ManualForm>) =>
    axiosInstance.post<ApiResponse<ManualForm>>(API_ENDPOINTS.FORMS, data),

  update: (id: string, data: Partial<ManualForm>) =>
    axiosInstance.put<ApiResponse<ManualForm>>(`${API_ENDPOINTS.FORMS}/${id}`, data),

  delete: (id: string) =>
    axiosInstance.delete<ApiResponse<void>>(`${API_ENDPOINTS.FORMS}/${id}`),

  createSubmission: (formId: string, formData: Record<string, unknown>) =>
    axiosInstance.post<ApiResponse<ManualSubmission>>(`${API_ENDPOINTS.SUBMISSIONS}`, {
      formId,
      formData,
    }),

  updateSubmission: (id: string, formData: Record<string, unknown>) =>
    axiosInstance.put<ApiResponse<ManualSubmission>>(`${API_ENDPOINTS.SUBMISSIONS}/${id}`, {
      formData,
    }),

  submit: (id: string, exportFormat: 'docx' | 'pdf' = 'docx') =>
    axiosInstance.post<ApiResponse<ManualSubmission>>(
      `${API_ENDPOINTS.SUBMISSIONS}/${id}/submit`,
      { exportFormat },
    ),

  export: async (id: string, format: 'docx' | 'pdf' = 'docx'): Promise<ExportedDocumentResult> => {
    const response = await axiosInstance.get(
      `${API_ENDPOINTS.SUBMISSIONS}/${id}/export`,
      { params: { format }, responseType: 'blob' },
    );
    return {
      blob: response.data as Blob,
      fileName: parseFileName(response.headers['content-disposition'], `don.${format}`),
      contentType: response.headers['content-type'] || response.data.type || 'application/octet-stream',
    };
  },

  mySubmissions: () =>
    axiosInstance.get<ApiResponse<ManualSubmission[]>>(`${API_ENDPOINTS.SUBMISSIONS}/my`),

  listSubmissions: () =>
    axiosInstance.get<ApiResponse<ManualSubmission[]>>(`${API_ENDPOINTS.SUBMISSIONS}/list`),
};

/** @deprecated use wordTemplatesApi */
export const formsApi = wordTemplatesApi;
