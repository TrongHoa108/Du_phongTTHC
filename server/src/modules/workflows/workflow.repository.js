import { Workflow, WorkflowInstance } from './workflow.model.js';

export const findDefaultWorkflow = () => Workflow.findOne({ isDefault: true });

export const findWorkflowById = (id) => Workflow.findById(id);

export const createWorkflow = (data) => Workflow.create(data);

export const findInstancesHandledByUser = (userId) =>
  WorkflowInstance.find({ 'steps.handledBy': userId })
    .populate('workflowId')
    .sort({ updatedAt: -1 })
    .limit(100);

export const findActiveInstances = () =>
  WorkflowInstance.find({ status: { $in: ['pending', 'in_progress'] } })
    .populate('workflowId')
    .sort({ updatedAt: -1 })
    .limit(100);

export const findInstanceById = (id) => WorkflowInstance.findById(id).populate('workflowId');

export const createInstance = (data) => WorkflowInstance.create(data);
