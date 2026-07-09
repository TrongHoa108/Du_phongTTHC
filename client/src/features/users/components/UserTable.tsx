import { ResponsiveTable } from '@/shared/components/ui/ResponsiveTable';
import { Tag, Switch, Button, Dropdown, Popconfirm } from 'antd';
import {
  EyeOutlined,
  EditOutlined,
  KeyOutlined,
  LockOutlined,
  UnlockOutlined,
  DeleteOutlined,
  MoreOutlined
} from '@ant-design/icons';
import { ROLE_LABELS, ROLES, type Role } from '@/shared/constants/roles';
import type { UserListItem } from '../types/users.types';

interface UserTableProps {
  users: UserListItem[];
  loading: boolean;
  onEdit: (user: UserListItem) => void;
  onDelete: (id: string) => void;
  onViewDetails: (user: UserListItem) => void;
  onToggleStatus: (user: UserListItem) => void;
  onResetPassword: (user: UserListItem) => void;
}

// Function to generate avatar initials
const getInitials = (name: string) => {
  if (!name) return 'U';
  const parts = name.trim().split(' ');
  if (parts.length === 1) return parts[0].charAt(0).toUpperCase();
  return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase();
};

// Map role to gradient color for avatar background
const getRoleAvatarBg = (role: Role) => {
  switch (role) {
    case 'admin':
      return 'from-rose-500 to-red-600';
    case 'principal':
      return 'from-amber-400 to-amber-600';
    case 'vice_principal':
      return 'from-orange-400 to-orange-600';
    case 'department_head':
    case 'deputy_department_head':
      return 'from-fuchsia-500 to-pink-600';
    case 'faculty_manager':
    case 'deputy_faculty_manager':
      return 'from-purple-500 to-indigo-600';
    case 'department_chair':
    case 'deputy_department_chair':
    case 'faculty_assistant':
      return 'from-blue-500 to-blue-700';
    case 'academic_advisor':
      return 'from-cyan-500 to-teal-600';
    case 'student_affairs':
      return 'from-orange-400 to-orange-600';
    case 'student':
      return 'from-emerald-400 to-emerald-600';
    default:
      return 'from-slate-400 to-slate-600';
  }
};

const getRoleTagColor = (role: Role) => {
  switch (role) {
    case 'admin': return 'red';
    case 'principal': return 'gold';
    case 'vice_principal': return 'orange';
    case 'department_head': return 'magenta';
    case 'deputy_department_head': return 'pink';
    case 'faculty_manager': return 'purple';
    case 'deputy_faculty_manager': return 'geekblue';
    case 'department_chair':
    case 'faculty_assistant': return 'blue';
    case 'deputy_department_chair': return 'cyan';
    case 'academic_advisor': return 'green';
    case 'student_affairs': return 'orange';
    case 'student': return 'success';
    default: return 'default';
  }
};

export function UserTable({
  users,
  loading,
  onEdit,
  onDelete,
  onViewDetails,
  onToggleStatus,
  onResetPassword
}: UserTableProps) {

  const columns = [
    {
      title: 'Hồ sơ',
      key: 'avatar',
      width: 65,
      render: (_: any, record: UserListItem) => {
        const bgGradient = getRoleAvatarBg(record.role);
        return (
          <div className={`w-9 h-9 rounded-full bg-gradient-to-br ${bgGradient} text-white flex items-center justify-center font-bold text-xs shadow-sm`}>
            {getInitials(record.fullName)}
          </div>
        );
      }
    },
    {
      title: 'Họ và tên',
      dataIndex: 'fullName',
      key: 'fullName',
      sorter: (a: UserListItem, b: UserListItem) => a.fullName.localeCompare(b.fullName),
      render: (text: string) => (
        <div className="font-semibold text-slate-800">
          {text}
        </div>
      )
    },
    {
      title: 'Địa chỉ Email',
      dataIndex: 'email',
      key: 'email',
      sorter: (a: UserListItem, b: UserListItem) => a.email.localeCompare(b.email),
      render: (text: string) => (
        <span className="text-slate-600 font-mono text-xs">{text}</span>
      )
    },
    {
      title: 'Vai trò',
      dataIndex: 'role',
      key: 'role',
      filters: Object.entries(ROLE_LABELS).map(([key, label]) => ({ text: label, value: key })),
      onFilter: (value: any, record: UserListItem) => record.role === value,
      render: (role: Role) => (
        <Tag color={getRoleTagColor(role)} className="rounded-full px-2.5 py-0.5 border-none font-semibold uppercase tracking-wider text-[10px]">
          {ROLE_LABELS[role]}
        </Tag>
      ),
    },
    {
      title: 'Đơn vị / Khoa',
      key: 'department',
      render: (_: any, record: UserListItem) => (
        <span className="text-slate-600 dark:text-slate-400 font-medium text-xs">
          {(record as any).department || (record as any).faculty || 'Hệ thống'}
        </span>
      )
    },
    {
      title: 'Ngày tạo',
      dataIndex: 'createdAt',
      key: 'createdAt',
      sorter: (a: UserListItem, b: UserListItem) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
      render: (dateStr: string) => {
        try {
          const d = new Date(dateStr);
          return <span className="text-slate-400 dark:text-slate-500 text-xs font-semibold">{d.toLocaleDateString('vi-VN')}</span>;
        } catch {
          return <span className="text-slate-400 text-xs font-semibold">{dateStr}</span>;
        }
      }
    },
    {
      title: 'Trạng thái',
      dataIndex: 'isActive',
      key: 'isActive',
      width: 120,
      render: (active: boolean, record: UserListItem) => {
        if (record.role === ROLES.ADMIN) {
          return (
            <span className="text-xs font-bold text-emerald-500">Hoạt động</span>
          );
        }

        return (
          <div className="flex items-center space-x-2">
            <Switch
              size="small"
              checked={active}
              onChange={() => onToggleStatus(record)}
              className="bg-slate-300 dark:bg-slate-700"
            />
            <span className={`text-xs font-bold ${active ? 'text-emerald-500' : 'text-rose-500'}`}>
              {active ? 'Hoạt động' : 'Bị khóa'}
            </span>
          </div>
        );
      },
    },
    {
      title: 'Thao tác',
      key: 'actions',
      width: 80,
      render: (_: any, record: UserListItem) => {
        const actionMenuItems = [
          {
            key: 'view',
            icon: <EyeOutlined className="text-blue-500" />,
            label: 'Xem chi tiết',
            onClick: () => onViewDetails(record)
          },
          {
            key: 'edit',
            icon: <EditOutlined className="text-amber-500" />,
            label: 'Chỉnh sửa',
            onClick: () => onEdit(record)
          },
          {
            key: 'reset',
            icon: <KeyOutlined className="text-cyan-500" />,
            label: 'Đặt lại mật khẩu',
            onClick: () => onResetPassword(record)
          },
          ...(record.role !== ROLES.ADMIN
            ? [{
                key: 'status',
                icon: record.isActive ? <LockOutlined className="text-rose-500" /> : <UnlockOutlined className="text-emerald-500" />,
                label: record.isActive ? 'Khóa tài khoản' : 'Kích hoạt tài khoản',
                onClick: () => onToggleStatus(record)
              }]
            : []),
          { type: 'divider' as const },
          {
            key: 'delete',
            icon: <DeleteOutlined className="text-red-500" />,
            label: (
              <Popconfirm
                title="Xóa tài khoản?"
                description="Hồ sơ tài khoản sẽ bị gỡ bỏ vĩnh viễn khỏi danh sách."
                onConfirm={() => onDelete(record._id)}
                okText="Đồng ý xóa"
                cancelText="Hủy"
                okButtonProps={{ danger: true, className: 'bg-red-500 font-bold text-xs' }}
              >
                <span className="text-red-500 font-semibold">Xóa tài khoản</span>
              </Popconfirm>
            )
          }
        ];

        return (
          <Dropdown
            menu={{ items: actionMenuItems }}
            trigger={['click']}
            placement="bottomRight"
            overlayClassName="shadow-lg border border-slate-100 dark:border-slate-800"
          >
            <Button type="text" shape="circle" icon={<MoreOutlined />} className="text-slate-500" />
          </Dropdown>
        );
      }
    }
  ];

  return (
    <ResponsiveTable
      columns={columns}
      dataSource={users}
      loading={loading}
      rowKey="_id"
      pagination={{
        pageSize: 7,
        showSizeChanger: false,
        className: 'pt-4 px-2 dark:text-slate-300'
      }}
      className="border border-slate-200 rounded-xl overflow-hidden shadow-sm bg-white"
    />
  );
}
