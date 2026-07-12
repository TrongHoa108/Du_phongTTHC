export interface WorkflowStep {
  stepOrder: number;
  stepName: string;
  role: string;
  action?: 'review' | 'approve' | 'sign' | 'forward';
  isRequired?: boolean;
  allowReject?: boolean;
  allowReturn?: boolean;
}

export interface WorkflowConfig {
  _id: string;
  name: string;
  isDefault?: boolean;
  loaiDonId?: string;
  formId?: string;
  steps: WorkflowStep[];
}

export interface FormWorkflowOption {
  formType: 'word' | 'manual';
  formId: string;
  formName: string;
  hasCustomWorkflow: boolean;
  stepsCount: number;
  code?: string;
  isActive?: boolean;
  sourceType?: string;
}

export interface FormWorkflowConfigResponse {
  formType: 'word' | 'manual';
  formId: string;
  formName: string;
  isUsingDefault: boolean;
  workflow: WorkflowConfig;
}

export interface ApproverRoleOption {
  value: string;
  label: string;
}

export interface PendingTask {
  _id: string;
  submissionId: string;
  submissionCode: string;
  formName: string;
  submittedBy: string;
  fileUrl?: string;
  fileMimeType?: string;
  currentStep: string;
  currentStepRole?: string;
  currentStepAction?: 'review' | 'approve' | 'sign' | 'forward';
  requiresSignature?: boolean;
  submittedAt: string;
}

export interface ProcessedTask extends PendingTask {
  myAction: string;
  myActionAt: string;
  instanceStatus: string;
}

/** Hình thức xử lý do tài khoản nội bộ chọn khi duyệt hồ sơ */
export type StaffProcessMode = 'approve' | 'sign' | 'handwritten';

/** Vị trí & kích thước khung chữ ký người dùng chọn trên preview (tỉ lệ theo trang, gốc góc trên-trái) */
export interface SignaturePlacement {
  page: number;
  xRatio: number;
  yRatio: number;
  widthRatio: number;
  heightRatio: number;
}

export interface WorkflowAction {
  /** approve = duyệt thường; sign = ký số; handwritten = ký tay */
  action?: StaffProcessMode;
  comment?: string;
  signature?: {
    provider: string;
    pin?: string;
    smartCaUsername?: string;
    stampImageUrl?: string;
    placement?: SignaturePlacement;
  };
}
