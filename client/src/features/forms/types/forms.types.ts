import type { SubmissionStatus } from '@/shared/constants/submissionStatus';

export interface FormField {
  name: string;
  label: string;
  type: 'text' | 'number' | 'date' | 'select' | 'file' | 'textarea';
  required: boolean;
  options?: string[];
}

export interface FormTemplate {
  _id: string;
  code: string;
  name: string;
  description: string;
  fields: FormField[];
  isActive: boolean;
}

export interface Submission {
  _id: string;
  submissionCode: string;
  formId: string;
  submittedBy: string;
  formData: Record<string, unknown>;
  status: SubmissionStatus;
  createdAt: string;
}

//Import Form
export interface ImportedFormDetail {
  moTa: string;
  placeHolder: string;
  _id: string;
}

export interface ImportedForm {
  _id: string;
  tenDon: string;
  templateFile: string;
  chiTiet: ImportedFormDetail[];
  createdAt: string;
  updatedAt: string;
}
