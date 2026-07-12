import * as workflowRepository from './workflow.repository.js';
import GeneratedFile from '../convertFileAndSubmit/GeneratedFile.model.js';
import {
  getCurrentStepDef,
  getNextStep,
  canHandleStep,
} from './engines/workflowEngine.js';
import { NotFoundError, ForbiddenError, ValidationError } from '../../shared/errors/AppError.js';
import { WORKFLOW_APPROVER_ROLES, DEFAULT_WORKFLOW_STEPS } from './workflow.constants.js';
import * as workflowEmail from './workflowEmail.service.js';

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

export const resolveWorkflowForLoaiDon = async (loaiDonId) => {
  if (loaiDonId) {
    const loaiDon = await workflowRepository.findLoaiDonById(loaiDonId);
    if (loaiDon?.workflowId) {
      const linked = await workflowRepository.findWorkflowById(loaiDon.workflowId);
      if (linked?.steps?.length) return linked;
    }
    const legacy = await workflowRepository.findWorkflowByLoaiDonId(loaiDonId);
    if (legacy?.steps?.length) return legacy;
  }
  return getDefaultWorkflow();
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

export const startWorkflowForGeneratedFile = async (generatedFileId, userId) => {
  // [SHARED-BE] Khởi chạy quy trình theo mẫu đơn (admin set) khi sinh viên gửi đơn
  const existing = await workflowRepository.findInstanceByGeneratedFile(generatedFileId);
  if (existing) return existing;

  const file = await GeneratedFile.findById(generatedFileId);
  const workflow = await resolveWorkflowForLoaiDon(file?.loaiDonId);
  if (!workflow?.steps?.length) {
    throw new ValidationError('Chưa cấu hình quy trình phê duyệt');
  }

  const instance = await workflowRepository.createInstance({
    generatedFileId,
    workflowId: workflow._id,
    currentStepOrder: 1,
    status: 'in_progress',
    startedAt: new Date(),
  });

  await workflowRepository.updateGeneratedFileStatus(generatedFileId, 'cho_duyet', {
    submittedBy: userId,
    currentStepOrder: 1,
    workflowInstanceId: instance._id,
  });

  workflowEmail.queueSubmissionCreated(instance, workflow, userId);

  return instance;
};

const mapInstanceToTask = (instance, workflow) => {
  const file = instance.generatedFileId;
  const currentStep = getCurrentStepDef(workflow, instance.currentStepOrder);

  if (file) {
    return {
      _id: instance._id,
      submissionId: String(file._id),
      submissionCode: String(file._id).slice(-6).toUpperCase(),
      formName: file.tenDon,
      submittedBy: file.tenNguoiGui,
      fileUrl: file.duongDanFile,
      fileMimeType: file.fileMimeType,
      currentStep: currentStep?.stepName || `Bước ${instance.currentStepOrder}`,
      currentStepRole: currentStep?.role,
      // Giữ field cũ để tương thích FE; hình thức thực tế do cán bộ chọn khi xử lý
      currentStepAction: 'approve',
      requiresSignature: false,
      submittedAt: file.createdAt,
    };
  }

  return null;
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

    const task = mapInstanceToTask(instance, workflow);
    if (task) tasks.push(task);
  }

  return tasks;
};

const ACTION_LABELS = {
  approved: 'Đã duyệt',
  signed: 'Đã ký số',
  hand_signed: 'Đã ký tay',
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

    const base = mapInstanceToTask(instance, workflow);
    if (!base) continue;

    tasks.push({
      ...base,
      myAction: ACTION_LABELS[latest.action] || latest.action,
      myActionAt: latest.handledAt,
      instanceStatus: instance.status,
    });
  }

  return tasks;
};

const resolveInstance = async (fileOrSubmissionId) => {
  let instance = await workflowRepository.findInstanceByGeneratedFile(fileOrSubmissionId);
  if (!instance) {
    instance = await workflowRepository.findInstanceById(fileOrSubmissionId);
  }
  if (!instance) throw new NotFoundError('Không tìm thấy quy trình cho hồ sơ này');
  return instance;
};

export const approve = async (
  fileOrSubmissionId,
  user,
  { comment, signature, action: requestedAction } = {},
) => {
  const instance = await resolveInstance(fileOrSubmissionId);
  const workflow = instance.workflowId || (await workflowRepository.findWorkflowById(instance.workflowId));
  if (!workflow) throw new NotFoundError('Workflow not found');

  const currentStep = assertCanHandle(workflow, instance, user);

  // Hình thức xử lý do tài khoản nội bộ chọn (approve | sign | handwritten)
  const processAction =
    requestedAction === 'handwritten' ||
    requestedAction === 'sign' ||
    signature?.provider
      ? requestedAction === 'handwritten' || signature?.provider === 'handwritten'
        ? 'handwritten'
        : 'sign'
      : 'approve';

  let signatureResult = null;
  const requiresSignature = processAction === 'sign' || processAction === 'handwritten';

  if (requiresSignature) {
    if (!signature?.provider) {
      throw new ValidationError(
        processAction === 'handwritten'
          ? 'Bạn đã chọn ký tay. Vui lòng vẽ chữ ký hoặc dùng ảnh chữ ký đã lưu.'
          : 'Bạn đã chọn ký số. Vui lòng chọn SmartCA hoặc USB Token và xác thực trước khi duyệt.',
      );
    }
    const { signSubmission } = await import('../signatures/signature.service.js');
    signatureResult = await signSubmission(fileOrSubmissionId, user, {
      ...signature,
      comment,
    });
  }

  instance.steps.push({
    stepOrder: instance.currentStepOrder,
    stepName: currentStep.stepName,
    assignedRole: currentStep.role,
    handledBy: user.id,
    action:
      processAction === 'handwritten'
        ? 'hand_signed'
        : processAction === 'sign'
          ? 'signed'
          : 'approved',
    comment,
    handledAt: new Date(),
    signatureId: signatureResult?.signature?._id || null,
  });

  const nextStep = getNextStep(workflow, instance, 'approve');

  if (nextStep) {
    instance.currentStepOrder = nextStep.stepOrder;
    instance.status = 'in_progress';
    await instance.save();

    if (instance.generatedFileId) {
      await workflowRepository.updateGeneratedFileStatus(instance.generatedFileId, 'cho_duyet', {
        currentStepOrder: nextStep.stepOrder,
      });
    }

    workflowEmail.queueStepApproved({
      instance,
      workflow,
      actor: user,
      completedStep: currentStep,
      nextStepDef: nextStep.step,
      isFinal: false,
      comment,
    });
  } else {
    instance.status = 'completed';
    instance.completedAt = new Date();
    await instance.save();

    if (instance.generatedFileId) {
      await workflowRepository.updateGeneratedFileStatus(instance.generatedFileId, 'da_duyet', {
        currentStepOrder: instance.currentStepOrder,
      });
    }

    workflowEmail.queueStepApproved({
      instance,
      workflow,
      actor: user,
      completedStep: currentStep,
      nextStepDef: null,
      isFinal: true,
      comment,
    });
  }

  return { instance, signature: signatureResult };
};

export const reject = async (fileOrSubmissionId, user, { comment }) => {
  const instance = await resolveInstance(fileOrSubmissionId);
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

  if (instance.generatedFileId) {
    await workflowRepository.updateGeneratedFileStatus(instance.generatedFileId, 'tu_choi');
  }

  workflowEmail.queueRejected({
    instance,
    actor: user,
    completedStep: currentStep,
    comment,
  });

  return instance;
};

export const returnToStudent = async (fileOrSubmissionId, user, { comment }) => {
  const instance = await resolveInstance(fileOrSubmissionId);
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

  if (instance.generatedFileId) {
    await workflowRepository.updateGeneratedFileStatus(instance.generatedFileId, 'nhap', {
      currentStepOrder: 0,
    });
  }

  workflowEmail.queueReturned({
    instance,
    actor: user,
    completedStep: currentStep,
    comment,
  });

  return instance;
};

export const getHistory = async (fileOrSubmissionId) => {
  const instance = await resolveInstance(fileOrSubmissionId);
  return instance.steps;
};

export const getApproverRoleOptions = () => WORKFLOW_APPROVER_ROLES;

export const listFormWorkflowConfigs = async () => {
  const [wordForms, defaultWorkflow] = await Promise.all([
    workflowRepository.findAllLoaiDon(),
    getDefaultWorkflow(),
  ]);

  return Promise.all(
    wordForms.map(async (form) => {
      let workflow = form.workflowId
        ? await workflowRepository.findWorkflowById(form.workflowId)
        : null;
      if (!workflow?.steps?.length) {
        workflow = await workflowRepository.findWorkflowByLoaiDonId(form._id);
      }
      return {
        formType: 'word',
        formId: form._id,
        formName: form.tenDon,
        hasCustomWorkflow: Boolean(workflow?.steps?.length),
        stepsCount: workflow?.steps?.length ?? defaultWorkflow?.steps?.length ?? 0,
        sourceType: form.sourceType,
      };
    }),
  );
};

export const getFormWorkflowConfig = async (formType, formId) => {
  if (formType !== 'word') {
    throw new ValidationError('Chỉ hỗ trợ cấu hình quy trình cho mẫu Word');
  }

  const defaultWorkflow = await getDefaultWorkflow();
  const loaiDon = await workflowRepository.findLoaiDonById(formId);
  if (!loaiDon) throw new NotFoundError('Biểu mẫu không tồn tại');

  const workflow = loaiDon.workflowId
    ? await workflowRepository.findWorkflowById(loaiDon.workflowId)
    : null;
  const effectiveWorkflow =
    workflow?.steps?.length ? workflow : await workflowRepository.findWorkflowByLoaiDonId(formId);

  return {
    formType: 'word',
    formId: loaiDon._id,
    formName: loaiDon.tenDon,
    isUsingDefault: !effectiveWorkflow?.steps?.length,
    workflow: effectiveWorkflow?.steps?.length ? effectiveWorkflow : defaultWorkflow,
  };
};

export const updateFormWorkflowConfig = async (formType, formId, steps) => {
  if (formType !== 'word') {
    throw new ValidationError('Chỉ hỗ trợ cấu hình quy trình cho mẫu Word');
  }

  const normalized = normalizeSteps(steps);
  const loaiDon = await workflowRepository.findLoaiDonById(formId);
  if (!loaiDon) throw new NotFoundError('Biểu mẫu không tồn tại');

  let workflow = loaiDon.workflowId
    ? await workflowRepository.findWorkflowById(loaiDon.workflowId)
    : null;
  if (!workflow) {
    workflow = await workflowRepository.findWorkflowByLoaiDonId(formId);
  }

  if (workflow) {
    workflow.steps = normalized;
    workflow.name = `Quy trình — ${loaiDon.tenDon}`;
    await workflow.save();
    if (!loaiDon.workflowId || String(loaiDon.workflowId) !== String(workflow._id)) {
      await workflowRepository.updateLoaiDonWorkflow(loaiDon._id, workflow._id);
    }
  } else {
    workflow = await workflowRepository.createWorkflow({
      name: `Quy trình — ${loaiDon.tenDon}`,
      loaiDonId: loaiDon._id,
      isDefault: false,
      isActive: true,
      steps: normalized,
    });
    await workflowRepository.updateLoaiDonWorkflow(loaiDon._id, workflow._id);
  }

  return getFormWorkflowConfig(formType, formId);
};
