import { Layout, Avatar, Dropdown, Space, Input, Tag, Button } from 'antd';
import {
  UserOutlined,
  LogoutOutlined,
  SearchOutlined,
  SettingOutlined,
  KeyOutlined,
  MenuOutlined,
} from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { logoutAsync } from '@/features/auth/store/authSlice';
import { NotificationBell } from '@/features/notifications/components/NotificationBell';
import { ThemeToggle } from '@/shared/components/ui/ThemeToggle';
import { ROLE_LABELS, ROLES } from '@/shared/constants/roles';
import { useLayout } from './LayoutContext';
import { useBreakpoint } from '@/shared/hooks/useBreakpoint';

const { Header: AntHeader } = Layout;

export function Header() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { user } = useAppSelector((state) => state.auth);
  const { toggleMobileMenu } = useLayout();
  const { isMobile } = useBreakpoint();

  const handleLogout = async () => {
    await dispatch(logoutAsync());
    navigate('/auth/login');
  };

  const profilePath = '/account';
  const settingsPath = user?.role === ROLES.ADMIN ? '/settings' : '/account';

  const profileMenuItems = [
    {
      key: 'profile-info',
      label: (
        <div className="px-2 py-1.5 min-w-[200px]">
          <div className="font-bold text-slate-800 dark:text-slate-100">{user?.fullName ?? 'Họ và tên'}</div>
          <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{user?.email ?? 'email@tthc.local'}</div>
        </div>
      ),
    },
    { type: 'divider' as const },
    { key: 'profile', icon: <UserOutlined />, label: 'Thông tin cá nhân', onClick: () => navigate(profilePath) },
    { key: 'security', icon: <KeyOutlined />, label: 'Bảo mật & Chữ ký số', onClick: () => navigate(profilePath) },
    { key: 'settings', icon: <SettingOutlined />, label: 'Cài đặt tài khoản', onClick: () => navigate(settingsPath) },
    { type: 'divider' as const },
    {
      key: 'logout',
      icon: <LogoutOutlined className="text-red-500" />,
      label: <span className="text-red-500 font-semibold">Đăng xuất</span>,
      onClick: handleLogout,
    },
  ];

  return (
    <AntHeader className="bg-white dark:bg-slate-900 px-3 sm:px-4 lg:px-6 flex items-center justify-between gap-2 sm:gap-4 border-b border-slate-200 dark:border-slate-700 h-16 lg:h-20 shadow-sm transition-colors duration-300 sticky top-0 z-30">
      <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1">
        {isMobile && (
          <Button
            type="text"
            icon={<MenuOutlined className="text-lg" />}
            onClick={toggleMobileMenu}
            className="shrink-0 !w-10 !h-10 flex items-center justify-center"
            aria-label="Mở menu điều hướng"
          />
        )}

        <div className="flex-1 max-w-md hidden md:block">
          <Input
            prefix={<SearchOutlined className="text-slate-400 mr-2" />}
            suffix={
              <span className="text-[10px] font-bold bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded border border-slate-200 dark:border-slate-600 text-slate-500 dark:text-slate-400 select-none hidden lg:inline">
                Ctrl K
              </span>
            }
            placeholder="Tìm kiếm thủ tục, hồ sơ, mã sinh viên..."
            className="rounded-lg"
          />
        </div>
      </div>

      <Space size={isMobile ? 'small' : 'middle'} className="shrink-0">
        {user?.role && (
          <Tag
            color="blue"
            className="rounded-full px-2 sm:px-3 py-0.5 text-[10px] sm:text-xs font-semibold border-none bg-blue-50 dark:bg-blue-950 text-blue-700 dark:text-blue-300 uppercase tracking-wider hidden sm:inline-block max-w-[120px] lg:max-w-none truncate"
          >
            {ROLE_LABELS[user.role]}
          </Tag>
        )}

        <ThemeToggle size="sm" />

        <div className="flex items-center justify-center p-1 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-full cursor-pointer transition-colors border border-slate-100 dark:border-slate-600">
          <NotificationBell />
        </div>

        <Dropdown menu={{ items: profileMenuItems }} placement="bottomRight" trigger={['click']}>
          <Space className="cursor-pointer group">
            <Avatar
              src={user?.avatar || undefined}
              icon={<UserOutlined />}
              className="border-2 border-blue-500 shadow-sm bg-blue-50 dark:bg-blue-900 text-blue-600 dark:text-blue-300"
            />
            <div className="hidden md:flex flex-col text-left max-w-[140px] lg:max-w-none">
              <span className="text-xs font-bold text-slate-700 dark:text-slate-200 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors truncate">
                {user?.fullName ?? 'User'}
              </span>
              <span className="text-[10px] text-slate-500 dark:text-slate-400 truncate">{user?.email ?? 'email@tthc.local'}</span>
            </div>
          </Space>
        </Dropdown>
      </Space>
    </AntHeader>
  );
}
