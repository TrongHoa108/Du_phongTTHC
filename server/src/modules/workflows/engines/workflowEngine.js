export const getCurrentStepDef = (workflow, currentStepOrder) =>
  workflow?.steps?.find((s) => s.stepOrder === currentStepOrder) ?? null;

export const getNextStep = (workflow, instance, action) => {
  if (action === 'reject' || action === 'return') return null;
  const nextOrder = instance.currentStepOrder + 1;
  const next = workflow?.steps?.find((s) => s.stepOrder === nextOrder);
  return next ? { stepOrder: nextOrder, step: next } : null;
};

export const canHandleStep = (stepRole, userRole) =>
  stepRole === userRole || userRole === 'admin';

export const isLastStep = (workflow, currentStepOrder) =>
  !workflow?.steps?.some((s) => s.stepOrder === currentStepOrder + 1);
