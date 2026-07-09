import * as workflowRepository from './workflow.repository.js';
import {
  getCurrentStepDef,
  getNextStep,
  canHandleStep,
} from './engines/workflowEngine.js';
import { NotFoundError, ForbiddenError, ValidationError } from '../../shared/errors/AppError.js';
import { WORKFLOW_APPROVER_ROLES, DEFAULT_WORKFLOW_STEPS } from './workflow.constants.js';

const normalizeSteps = (steps) => {
  if (!Array.isArray(steps) || steps.length === 0) {
    throw new ValidationError('Quy trình phải có ít nhất một bước duyệt');
  }

  const allowedRoles = new Set(WORKFLOW_APPROVER_ROLES.map((r) => r.value));

  return steps.map((step, index) => {
    if (!allowedRoles.has(step.role)) {
      throw new ValidationError(`Vai trò không hợp lệ: ${step.role}`);
    }
    const label = WORKFLOW_APPROVER_ROLES.find((r) => r.value === step.role)?.label;
    return {
      stepOrder: index + 1,
      stepName: step.stepName?.trim() || label,
      role: step.role,
      action: step.action || 'approve',
      isRequired: step.isRequired !== false,
      allowReject: step.allowReject !== false,
      allowReturn: step.allowReturn !== false,
    };
  });
};

export const getDefaultWorkflow = async () => {
  let workflow = await workflowRepository.findDefaultWorkflow();
  if (!workflow) {
    workflow = await workflowRepository.createWorkflow({
      name: 'Quy trình mặc định',
      isDefault: true,
      isActive: true,
      steps: DEFAULT_WORKFLOW_STEPS,
    });
  }
  return workflow;
};

export const updateDefaultWorkflow = async (steps) => {
  const workflow = await getDefaultWorkflow();
  workflow.steps = normalizeSteps(steps);
  await workflow.save();
  return workflow;
};

const assertCanHandle = (workflow, instance, user) => {
  const currentStep = getCurrentStepDef(workflow, instance.currentStepOrder);
  if (!currentStep) {
    throw new ValidationError('Không xác định được bước quy trình hiện tại');
  }
  if (!canHandleStep(currentStep.role, user.role)) {
    throw new ForbiddenError('Bạn không có quyền xử lý bước này trong quy trình');
  }
  return currentStep;
};

const mapInstanceToTask = (instance, workflow) => {
  const currentStep = getCurrentStepDef(workflow, instance.currentStepOrder);

  return {
    _id: instance._id,
    submissionId: String(instance._id),
    submissionCode: String(instance._id).slice(-6).toUpperCase(),
    formName: 'Hồ sơ',
    submittedBy: '—',
    currentStep: currentStep?.stepName || `Bước ${instance.currentStepOrder}`,
    currentStepRole: currentStep?.role,
    submittedAt: instance.startedAt || instance.createdAt,
  };
};

export const getPendingTasks = async (user) => {
  const instances = await workflowRepository.findActiveInstances();
  const tasks = [];

  for (const instance of instances) {
    const workflow = instance.workflowId || (await workflowRepository.findWorkflowById(instance.workflowId));
    if (!workflow) continue;

    const currentStep = getCurrentStepDef(workflow, instance.currentStepOrder);
    if (!currentStep) continue;

    if (!canHandleStep(currentStep.role, user.role)) continue;

    tasks.push(mapInstanceToTask(instance, workflow));
  }

  return tasks;
};

const ACTION_LABELS = {
  approved: 'Đã duyệt',
  rejected: 'Đã từ chối',
  returned: 'Đã trả về',
};

export const getProcessedTasks = async (user) => {
  const instances = await workflowRepository.findInstancesHandledByUser(user.id);
  const tasks = [];
  const seen = new Set();

  for (const instance of instances) {
    const workflow = instance.workflowId;
    if (!workflow) continue;

    const mySteps = instance.steps
      .filter((s) => s.handledBy?.toString() === user.id)
      .sort((a, b) => new Date(b.handledAt) - new Date(a.handledAt));

    const latest = mySteps[0];
    if (!latest) continue;

    const dedupeKey = String(instance._id);
    if (seen.has(dedupeKey)) continue;
    seen.add(dedupeKey);

    tasks.push({
      ...mapInstanceToTask(instance, workflow),
      myAction: ACTION_LABELS[latest.action] || latest.action,
      myActionAt: latest.handledAt,
      instanceStatus: instance.status,
    });
  }

  return tasks;
};

const resolveInstance = async (instanceId) => {
  const instance = await workflowRepository.findInstanceById(instanceId);
  if (!instance) throw new NotFoundError('Không tìm thấy quy trình cho hồ sơ này');
  return instance;
};

export const approve = async (instanceId, user, { comment }) => {
  const instance = await resolveInstance(instanceId);
  const workflow = instance.workflowId || (await workflowRepository.findWorkflowById(instance.workflowId));
  if (!workflow) throw new NotFoundError('Workflow not found');

  const currentStep = assertCanHandle(workflow, instance, user);

  instance.steps.push({
    stepOrder: instance.currentStepOrder,
    stepName: currentStep.stepName,
    assignedRole: currentStep.role,
    handledBy: user.id,
    action: 'approved',
    comment,
    handledAt: new Date(),
  });

  const nextStep = getNextStep(workflow, instance, 'approve');

  if (nextStep) {
    instance.currentStepOrder = nextStep.stepOrder;
    instance.status = 'in_progress';
  } else {
    instance.status = 'completed';
    instance.completedAt = new Date();
  }

  await instance.save();
  return instance;
};

export const reject = async (instanceId, user, { comment }) => {
  const instance = await resolveInstance(instanceId);
  const workflow = instance.workflowId;
  const currentStep = assertCanHandle(workflow, instance, user);

  instance.status = 'rejected';
  instance.steps.push({
    stepOrder: instance.currentStepOrder,
    stepName: currentStep.stepName,
    assignedRole: currentStep.role,
    handledBy: user.id,
    action: 'rejected',
    comment,
    handledAt: new Date(),
  });

  await instance.save();
  return instance;
};

export const returnToStudent = async (instanceId, user, { comment }) => {
  const instance = await resolveInstance(instanceId);
  const workflow = instance.workflowId;
  const currentStep = assertCanHandle(workflow, instance, user);

  instance.currentStepOrder = 0;
  instance.status = 'pending';
  instance.steps.push({
    stepOrder: instance.currentStepOrder,
    stepName: currentStep.stepName,
    assignedRole: currentStep.role,
    handledBy: user.id,
    action: 'returned',
    comment,
    handledAt: new Date(),
  });

  await instance.save();
  return instance;
};

export const getHistory = async (instanceId) => {
  const instance = await resolveInstance(instanceId);
  return instance.steps;
};

export const getApproverRoleOptions = () => WORKFLOW_APPROVER_ROLES;
