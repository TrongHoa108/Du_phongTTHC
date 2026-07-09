import type { ReactNode } from 'react';
import {
  DashboardOutlined,
  UserOutlined,
  FileTextOutlined,
  PartitionOutlined,
  CheckCircleOutlined,
  FolderOpenOutlined,
  BellOutlined,
  AreaChartOutlined,
  HistoryOutlined,
  SettingOutlined,
  ApartmentOutlined,
  TeamOutlined,
  ReadOutlined,
  SafetyOutlined,
  IdcardOutlined,
} from '@ant-design/icons';
import { ROLES, type Role } from './roles';
import { isAdmin, isStaff, isStudent } from './roleGroups';

export type SidebarMenuItem = {
  key: string;
  icon: ReactNode;
  label: string;
};

const pendingLabel = (role?: string) => {
  if (isAdmin(role)) return 'Quản lý quy trình';
  return 'Hồ sơ chờ ký';
};

const portalSubtitle = (role?: string) => {
  if (isAdmin(role)) return 'Admin Management';
  if (isStudent(role)) return 'Student Portal';
  return 'Staff Portal';
};

export const getPortalSubtitle = portalSubtitle;

/** Trả về menu sidebar theo vai trò đăng nhập */
export function getSidebarMenuItems(role?: Role | string): SidebarMenuItem[] {
  const r = role as Role | undefined;

  if (isAdmin(r)) {
    return [
      { key: '/dashboard', icon: <DashboardOutlined />, label: 'Tổng quan' },
      { key: '/users', icon: <UserOutlined />, label: 'Quản lý người dùng' },
      { key: '/organization/khoa-bo-mon', icon: <ApartmentOutlined />, label: 'Khoa & Bộ môn' },
      { key: '/organization/lop-sinh-vien', icon: <TeamOutlined />, label: 'Lớp & Sinh viên' },
      { key: '/organization/giang-vien', icon: <ReadOutlined />, label: 'Giảng viên' },
      { key: '/organization/quyen', icon: <SafetyOutlined />, label: 'Quản lý quyền' },
      { key: '/forms', icon: <FileTextOutlined />, label: 'Mẫu Word gốc' },
      { key: '/manual-forms/admin', icon: <FileTextOutlined />, label: 'Biểu mẫu nhập tay' },
      { key: '/workflows/pending', icon: <PartitionOutlined />, label: pendingLabel(r) },
      { key: '/requests', icon: <FolderOpenOutlined />, label: 'Danh sách yêu cầu' },
      { key: '/notifications', icon: <BellOutlined />, label: 'Thông báo' },
      { key: '/reports', icon: <AreaChartOutlined />, label: 'Báo cáo & Thống kê' },
      { key: '/audit-logs', icon: <HistoryOutlined />, label: 'Nhật ký hệ thống' },
      { key: '/settings', icon: <SettingOutlined />, label: 'Cài đặt hệ thống' },
    ];
  }

  if (isStudent(r)) {
    return [
      { key: '/dashboard', icon: <DashboardOutlined />, label: 'Tổng quan' },
      { key: '/forms', icon: <FileTextOutlined />, label: 'Mẫu Word thủ tục' },
      { key: '/manual-forms', icon: <FileTextOutlined />, label: 'Biểu mẫu điện tử' },
      { key: '/requests', icon: <FolderOpenOutlined />, label: 'Đơn của tôi' },
      { key: '/notifications', icon: <BellOutlined />, label: 'Thông báo' },
      { key: '/account', icon: <IdcardOutlined />, label: 'Tài khoản' },
    ];
  }

  if (isStaff(r)) {
    return [
      { key: '/dashboard', icon: <DashboardOutlined />, label: 'Tổng quan' },
      { key: '/workflows/pending', icon: <PartitionOutlined />, label: pendingLabel(r) },
      { key: '/workflows/processed', icon: <CheckCircleOutlined />, label: 'Hồ sơ đã ký / đã xử lý' },
      { key: '/requests', icon: <FolderOpenOutlined />, label: 'Danh sách yêu cầu' },
      { key: '/notifications', icon: <BellOutlined />, label: 'Thông báo' },
      { key: '/account', icon: <IdcardOutlined />, label: 'Tài khoản & chữ ký số' },
    ];
  }

  return [{ key: '/dashboard', icon: <DashboardOutlined />, label: 'Tổng quan' }];
}

/** Route chỉ admin */
export const ADMIN_ONLY_PATHS = [
  '/users',
  '/organization/khoa-bo-mon',
  '/organization/lop-sinh-vien',
  '/organization/giang-vien',
  '/organization/quyen',
  '/audit-logs',
  '/settings',
  '/manual-forms/admin',
];

/** Route chỉ cán bộ ký/duyệt (không gồm sinh viên) */
export const STAFF_ONLY_PATHS = ['/workflows/pending', '/workflows/processed'];

export function canAccessPath(path: string, role?: string): boolean {
  if (!role) return path === '/dashboard';

  if (ADMIN_ONLY_PATHS.some((p) => path.startsWith(p))) {
    return role === ROLES.ADMIN;
  }

  if (STAFF_ONLY_PATHS.some((p) => path.startsWith(p))) {
    return isStaff(role) || role === ROLES.ADMIN;
  }

  if (path.startsWith('/settings')) {
    return role === ROLES.ADMIN;
  }

  if (path.startsWith('/account')) {
    return true;
  }

  if (path.startsWith('/reports')) {
    return role === ROLES.ADMIN;
  }

  if (path.startsWith('/requests')) {
    return role === ROLES.ADMIN || isStaff(role) || role === ROLES.STUDENT;
  }

  if (path.startsWith('/forms') && role !== ROLES.ADMIN && role !== ROLES.STUDENT) {
    return false;
  }

  if (path.startsWith('/manual-forms/admin')) {
    return role === ROLES.ADMIN;
  }

  if (path.startsWith('/manual-forms') && role !== ROLES.ADMIN && role !== ROLES.STUDENT) {
    return false;
  }

  return true;
}
