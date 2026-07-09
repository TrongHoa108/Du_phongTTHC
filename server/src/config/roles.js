export const ROLES = {

  STUDENT: 'student',

  PRINCIPAL: 'principal',

  VICE_PRINCIPAL: 'vice_principal',

  DEPARTMENT_HEAD: 'department_head',

  DEPUTY_DEPARTMENT_HEAD: 'deputy_department_head',

  FACULTY_MANAGER: 'faculty_manager',

  DEPUTY_FACULTY_MANAGER: 'deputy_faculty_manager',

  DEPARTMENT_CHAIR: 'department_chair',

  DEPUTY_DEPARTMENT_CHAIR: 'deputy_department_chair',

  ACADEMIC_ADVISOR: 'academic_advisor',

  LECTURER: 'lecturer',

  /** @deprecated dùng department_chair */

  FACULTY_ASSISTANT: 'faculty_assistant',

  /** @deprecated */

  STUDENT_AFFAIRS: 'student_affairs',

  /** @deprecated */

  OFFICE_STAFF: 'office_staff',

  ADMIN: 'admin',

};



export const ROLE_LABELS = {

  [ROLES.STUDENT]: 'Sinh viên',

  [ROLES.PRINCIPAL]: 'Hiệu trưởng',

  [ROLES.VICE_PRINCIPAL]: 'Phó Hiệu trưởng',

  [ROLES.DEPARTMENT_HEAD]: 'Trưởng phòng',

  [ROLES.DEPUTY_DEPARTMENT_HEAD]: 'Phó phòng',

  [ROLES.FACULTY_MANAGER]: 'Trưởng khoa',

  [ROLES.DEPUTY_FACULTY_MANAGER]: 'Phó Trưởng khoa',

  [ROLES.DEPARTMENT_CHAIR]: 'Trưởng bộ môn',

  [ROLES.DEPUTY_DEPARTMENT_CHAIR]: 'Phó Trưởng bộ môn',

  [ROLES.ACADEMIC_ADVISOR]: 'Cố vấn học tập',

  [ROLES.LECTURER]: 'Giảng viên',

  [ROLES.FACULTY_ASSISTANT]: 'Trưởng bộ môn',

  [ROLES.STUDENT_AFFAIRS]: 'Phòng công tác sinh viên',

  [ROLES.OFFICE_STAFF]: 'Nhân viên văn phòng',

  [ROLES.ADMIN]: 'Quản trị viên',

};



/** Thứ tự hiển thị trong form quản lý người dùng */

export const USER_SELECTABLE_ROLES = [

  ROLES.STUDENT,

  ROLES.PRINCIPAL,

  ROLES.VICE_PRINCIPAL,

  ROLES.DEPARTMENT_HEAD,

  ROLES.DEPUTY_DEPARTMENT_HEAD,

  ROLES.FACULTY_MANAGER,

  ROLES.DEPUTY_FACULTY_MANAGER,

  ROLES.DEPARTMENT_CHAIR,

  ROLES.DEPUTY_DEPARTMENT_CHAIR,

  ROLES.ACADEMIC_ADVISOR,

  ROLES.LECTURER,

  ROLES.ADMIN,

];



export const ROLE_LIST = Object.values(ROLES);



export const PERMISSIONS = {

  SUBMISSION_CREATE: 'submission:create',

  SUBMISSION_VIEW_OWN: 'submission:view:own',

  SUBMISSION_VIEW_ALL: 'submission:view:all',

  WORKFLOW_APPROVE: 'workflow:approve',

  WORKFLOW_REJECT: 'workflow:reject',

  SIGNATURE_SIGN: 'signature:sign',

  USER_MANAGE: 'user:manage',

  REPORT_VIEW: 'report:view',

  AUDIT_VIEW: 'audit:view',

  SETTINGS_MANAGE: 'settings:manage',

};



const STAFF_WORKFLOW = [
  PERMISSIONS.WORKFLOW_APPROVE,
  PERMISSIONS.WORKFLOW_REJECT,
  PERMISSIONS.SIGNATURE_SIGN,
];

export const ROLE_PERMISSIONS = {

  [ROLES.STUDENT]: [],

  [ROLES.PRINCIPAL]: [...STAFF_WORKFLOW, PERMISSIONS.REPORT_VIEW],

  [ROLES.VICE_PRINCIPAL]: [...STAFF_WORKFLOW, PERMISSIONS.REPORT_VIEW],

  [ROLES.DEPARTMENT_HEAD]: STAFF_WORKFLOW,

  [ROLES.DEPUTY_DEPARTMENT_HEAD]: STAFF_WORKFLOW,

  [ROLES.FACULTY_MANAGER]: [...STAFF_WORKFLOW, PERMISSIONS.REPORT_VIEW],

  [ROLES.DEPUTY_FACULTY_MANAGER]: STAFF_WORKFLOW,

  [ROLES.DEPARTMENT_CHAIR]: STAFF_WORKFLOW,

  [ROLES.DEPUTY_DEPARTMENT_CHAIR]: STAFF_WORKFLOW,

  [ROLES.ACADEMIC_ADVISOR]: STAFF_WORKFLOW,

  [ROLES.LECTURER]: [],

  [ROLES.FACULTY_ASSISTANT]: STAFF_WORKFLOW,

  [ROLES.STUDENT_AFFAIRS]: [...STAFF_WORKFLOW, PERMISSIONS.REPORT_VIEW],

  [ROLES.OFFICE_STAFF]: [...STAFF_WORKFLOW, PERMISSIONS.SUBMISSION_VIEW_ALL],

  [ROLES.ADMIN]: Object.values(PERMISSIONS),

};


