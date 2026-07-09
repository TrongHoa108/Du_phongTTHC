import { getWorkflowAggregates } from './aggregators/workflowStats.js';

export const getWorkflowPerformance = (query) => getWorkflowAggregates(query);

export const exportReport = async (query) => {
  const stats = await getWorkflowAggregates(query);
  const header = 'Status,Count\n';
  const rows = stats.byStatus.map((s) => `${s.status},${s.count}`).join('\n');
  return header + rows;
};
