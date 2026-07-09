import { WorkflowInstance } from '../workflows/workflow.model.js';

export const getStats = async () => {
  const [total, pending, completed, rejected] = await Promise.all([
    WorkflowInstance.countDocuments(),
    WorkflowInstance.countDocuments({ status: { $in: ['pending', 'in_progress'] } }),
    WorkflowInstance.countDocuments({ status: 'completed' }),
    WorkflowInstance.countDocuments({ status: 'rejected' }),
  ]);

  return {
    totalSubmissions: total,
    pendingApprovals: pending,
    completedThisMonth: completed,
    rejectedCount: rejected,
  };
};
