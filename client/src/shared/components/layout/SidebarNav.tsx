import { Menu } from 'antd';
import { useNavigate, useLocation } from 'react-router-dom';
import { SafetyCertificateOutlined } from '@ant-design/icons';
import { useAppSelector } from '@/store/hooks';
import { useTheme } from '@/app/providers/ThemeProvider';
import { getPortalSubtitle, getSidebarMenuItems } from '@/shared/constants/menuConfig';

interface SidebarNavProps {
  onItemClick?: () => void;
  className?: string;
}

export function SidebarNav({ onItemClick, className }: SidebarNavProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAppSelector((state) => state.auth);
  const { isDark } = useTheme();

  const menuItems = getSidebarMenuItems(user?.role);

  return (
    <div className={`flex flex-col h-full bg-white dark:bg-slate-900 ${className ?? ''}`}>
      <div className="h-16 sm:h-20 flex items-center px-4 sm:px-6 border-b border-slate-100 dark:border-slate-700 bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-slate-800 dark:to-slate-900 shrink-0">
        <div className="w-9 h-9 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-lg flex items-center justify-center mr-3 shadow-md shadow-blue-500/25">
          <SafetyCertificateOutlined className="text-white text-base" />
        </div>
        <div className="min-w-0">
          <h1 className="text-xs font-extrabold text-blue-700 dark:text-blue-400 uppercase tracking-wider leading-tight truncate">
            CTUT e-Portal
          </h1>
          <span className="text-[9px] text-slate-500 dark:text-slate-400 font-bold tracking-widest uppercase block truncate">
            {getPortalSubtitle(user?.role)}
          </span>
        </div>
      </div>

      <Menu
        mode="inline"
        theme={isDark ? 'dark' : 'light'}
        selectedKeys={[location.pathname]}
        items={menuItems}
        onClick={({ key }) => {
          navigate(key);
          onItemClick?.();
        }}
        className="border-none pt-3 px-2 text-sm font-medium bg-transparent flex-1 overflow-y-auto"
      />
    </div>
  );
}
