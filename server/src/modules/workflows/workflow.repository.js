import { Workflow, WorkflowInstance } from './workflow.model.js';
import { Submission } from '../forms/form.model.js';
import GeneratedFile from '../convertFileAndSubmit/GeneratedFile.model.js';
import LoaiDon from '../importForms/LoaiDon.model.js';
import { FormTemplate } from '../forms/form.model.js';

export const findDefaultWorkflow = () => Workflow.findOne({ isDefault: true });

export const findWorkflowByLoaiDonId = (loaiDonId) =>
  Workflow.findOne({ loaiDonId, isDefault: { $ne: true } });

export const findWorkflowByFormId = (formId) =>
  Workflow.findOne({ formId, isDefault: { $ne: true } });

export const findAllFormWorkflows = () =>
  Workflow.find({ loaiDonId: { $exists: true, $ne: null } }).populate('loaiDonId', 'tenDon');

export const findAllManualFormWorkflows = () =>
  Workflow.find({ formId: { $exists: true, $ne: null } }).populate('formId', 'name code');

export const findWorkflowById = (id) => Workflow.findById(id);

export const findLoaiDonById = (id) => LoaiDon.findById(id);

export const findAllLoaiDon = () => LoaiDon.find().sort({ tenDon: 1 });

export const updateLoaiDonWorkflow = (id, workflowId) =>
  LoaiDon.findByIdAndUpdate(id, { workflowId: workflowId || null }, { new: true });

export const findFormTemplateById = (id) => FormTemplate.findById(id);

export const findAllFormTemplates = () =>
  FormTemplate.find().select('name code workflowId isActive').sort({ name: 1 });

export const updateFormTemplateWorkflow = (id, workflowId) =>
  FormTemplate.findByIdAndUpdate(id, { workflowId: workflowId || null }, { new: true });

export const createWorkflow = (data) => Workflow.create(data);

export const findInstancesHandledByUser = (userId) =>
  WorkflowInstance.find({ 'steps.handledBy': userId })
    .populate('generatedFileId')
    .populate({
      path: 'submissionId',
      populate: [{ path: 'formId' }, { path: 'submittedBy', select: 'fullName' }],
    })
    .populate('workflowId')
    .sort({ updatedAt: -1 })
    .limit(100);

export const findActiveInstances = () =>
  WorkflowInstance.find({ status: { $in: ['pending', 'in_progress'] } })
    .populate('generatedFileId')
    .populate({
      path: 'submissionId',
      populate: [{ path: 'formId' }, { path: 'submittedBy', select: 'fullName' }],
    })
    .populate('workflowId')
    .sort({ updatedAt: -1 })
    .limit(100);

export const findInstanceByGeneratedFile = (generatedFileId) =>
  WorkflowInstance.findOne({ generatedFileId })
    .populate('workflowId')
    .populate('generatedFileId');

export const findInstanceBySubmission = (submissionId) =>
  WorkflowInstance.findOne({ submissionId })
    .populate('workflowId')
    .populate({
      path: 'submissionId',
      populate: [{ path: 'formId' }, { path: 'submittedBy', select: 'fullName' }],
    });

export const findInstanceById = (id) =>
  WorkflowInstance.findById(id).populate('workflowId');

export const createInstance = (data) => WorkflowInstance.create(data);

export const updateSubmissionStatus = (submissionId, status) =>
  Submission.findByIdAndUpdate(submissionId, { status }, { new: true });

export const updateGeneratedFileStatus = (generatedFileId, trangThai, extra = {}) =>
  GeneratedFile.findByIdAndUpdate(generatedFileId, { trangThai, ...extra }, { new: true });
