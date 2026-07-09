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

  /** @deprecated — giữ để hiển thị tài khoản cũ */

  FACULTY_ASSISTANT: 'faculty_assistant',

  STUDENT_AFFAIRS: 'student_affairs',

  OFFICE_STAFF: 'office_staff',

  ADMIN: 'admin',

} as const;



export type Role = (typeof ROLES)[keyof typeof ROLES];



export const ROLE_LABELS: Record<Role, string> = {

  student: 'Sinh viên',

  principal: 'Hiệu trưởng',

  vice_principal: 'Phó Hiệu trưởng',

  department_head: 'Trưởng phòng',

  deputy_department_head: 'Phó phòng',

  faculty_manager: 'Trưởng khoa',

  deputy_faculty_manager: 'Phó Trưởng khoa',

  department_chair: 'Trưởng bộ môn',

  deputy_department_chair: 'Phó Trưởng bộ môn',

  academic_advisor: 'Cố vấn học tập',

  lecturer: 'Giảng viên',

  faculty_assistant: 'Trưởng bộ môn',

  student_affairs: 'Phòng công tác sinh viên',

  office_staff: 'Nhân viên văn phòng',

  admin: 'Quản trị viên',

};



/** Thứ tự hiển thị trong trang quản lý người dùng */

export const USER_SELECTABLE_ROLES: Role[] = [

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



export const USER_ROLE_OPTIONS = USER_SELECTABLE_ROLES.map((role) => ({

  value: role,

  label: ROLE_LABELS[role],

}));


