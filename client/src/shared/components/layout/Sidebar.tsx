import { Layout } from 'antd';
import { useTheme } from '@/app/providers/ThemeProvider';
import { SidebarNav } from './SidebarNav';

const { Sider } = Layout;

export function Sidebar() {
  const { isDark } = useTheme();

  return (
    <Sider
      theme={isDark ? 'dark' : 'light'}
      width={260}
      breakpoint="lg"
      collapsedWidth={0}
      className="!hidden lg:!block border-r border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-sm transition-colors duration-300"
    >
      <SidebarNav className="h-screen" />
    </Sider>
  );
}
