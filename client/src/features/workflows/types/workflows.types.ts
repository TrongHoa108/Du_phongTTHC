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
  steps: WorkflowStep[];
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
  currentStep: string;
  currentStepRole?: string;
  submittedAt: string;
}

export interface ProcessedTask extends PendingTask {
  myAction: string;
  myActionAt: string;
  instanceStatus: string;
}

export interface WorkflowAction {
  comment?: string;
}
