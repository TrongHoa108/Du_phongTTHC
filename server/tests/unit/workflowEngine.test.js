import { getNextStep } from '../../src/modules/workflows/engines/workflowEngine.js';

describe('workflowEngine', () => {
  const workflow = {
    steps: [
      { stepOrder: 1, stepName: 'Bước 1', role: 'staff' },
      { stepOrder: 2, stepName: 'Bước 2', role: 'admin' },
    ],
  };

  test('getNextStep returns next step on approve', () => {
    const instance = { currentStepOrder: 1 };
    const next = getNextStep(workflow, instance, 'approve');
    expect(next.stepOrder).toBe(2);
  });

  test('getNextStep returns null on reject', () => {
    const instance = { currentStepOrder: 1 };
    expect(getNextStep(workflow, instance, 'reject')).toBeNull();
  });
});
