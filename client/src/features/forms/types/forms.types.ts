export interface ImportedForm {
  _id: string;
  tenDon: string;
  templateFile: string;
  sourceType?: string;
  originalFileName?: string;
  description?: string;
  workflowId?: string;
  chiTiet?: ImportedFormDetail[];
  createdAt: string;
  updatedAt?: string;
}

export interface ImportedFormDetail {
  _id: string;
  moTa: string;
  placeHolder: string;
}

export type ManualFieldType = 'text' | 'number' | 'date' | 'select' | 'file' | 'textarea';

export interface ManualFormField {
  name: string;
  label: string;
  type: ManualFieldType;
  required?: boolean;
  options?: string[];
}

export interface ManualForm {
  _id: string;
  code: string;
  name: string;
  description?: string;
  category?: string;
  fields: ManualFormField[];
  workflowId?: string;
  isActive?: boolean;
  processingDays?: number;
  createdAt?: string;
}

export interface ManualSubmission {
  _id: string;
  submissionCode: string;
  formId: ManualForm | string;
  submittedBy: string | { _id?: string; fullName?: string; email?: string };
  formData: Record<string, string | number | boolean | null>;
  status: string;
  exportedFilePath?: string;
  exportedFileName?: string;
  exportedFileMimeType?: string;
  submittedAt?: string;
  createdAt?: string;
}

export interface ExportedDocumentResult {
  blob: Blob;
  fileName: string;
  contentType: string;
}

export interface GeneratedFileRow {
  _id: string;
  tenDon: string;
  tenNguoiGui: string;
  trangThai: string;
  duongDanFile?: string;
  sourceType?: string;
  createdAt: string;
}
