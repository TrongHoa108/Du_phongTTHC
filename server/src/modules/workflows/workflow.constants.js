import { ROLES, ROLE_LABELS } from '../../config/roles.js';



/** Vai trò có thể được gán trong quy trình ký/duyệt (trừ sinh viên & admin) */

export const WORKFLOW_SIGNER_ROLE_VALUES = [

  ROLES.PRINCIPAL,

  ROLES.VICE_PRINCIPAL,

  ROLES.DEPARTMENT_HEAD,

  ROLES.DEPUTY_DEPARTMENT_HEAD,

  ROLES.FACULTY_MANAGER,

  ROLES.DEPUTY_FACULTY_MANAGER,

  ROLES.DEPARTMENT_CHAIR,

  ROLES.DEPUTY_DEPARTMENT_CHAIR,

  ROLES.ACADEMIC_ADVISOR,

  ROLES.FACULTY_ASSISTANT,

  ROLES.STUDENT_AFFAIRS,

  ROLES.OFFICE_STAFF,

];



export const WORKFLOW_APPROVER_ROLES = WORKFLOW_SIGNER_ROLE_VALUES.map((value) => ({

  value,

  label: ROLE_LABELS[value] || value,

}));



export const DEFAULT_WORKFLOW_STEPS = [

  { stepOrder: 1, stepName: 'Cố vấn học tập', role: 'academic_advisor', action: 'review', isRequired: true },

  { stepOrder: 2, stepName: 'Trưởng bộ môn', role: 'department_chair', action: 'approve', isRequired: true },

  { stepOrder: 3, stepName: 'Trưởng khoa', role: 'faculty_manager', action: 'sign', isRequired: true },

];


