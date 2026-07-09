import { Drawer, Layout } from 'antd';
import { Outlet } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { SidebarNav } from './SidebarNav';
import { Header } from './Header';
import { LayoutProvider, useLayout } from './LayoutContext';
import { useBreakpoint } from '@/shared/hooks/useBreakpoint';

const { Content } = Layout;

function MainLayoutContent() {
  const { isMobile } = useBreakpoint();
  const { mobileMenuOpen, closeMobileMenu } = useLayout();

  return (
    <Layout className="min-h-screen bg-[#eef2f7] dark:bg-slate-950 transition-colors duration-300">
      {!isMobile && <Sidebar />}

      {isMobile && (
        <Drawer
          placement="left"
          open={mobileMenuOpen}
          onClose={closeMobileMenu}
          width={280}
          closable={false}
          styles={{ body: { padding: 0 } }}
          className="sidebar-drawer"
        >
          <SidebarNav onItemClick={closeMobileMenu} className="min-h-full" />
        </Drawer>
      )}

      <Layout className="bg-transparent min-w-0">
        <Header />
        <Content className="m-2 sm:m-3 lg:m-5 p-3 sm:p-4 lg:p-6 bg-white dark:bg-slate-900 rounded-lg sm:rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm overflow-x-hidden overflow-y-auto min-h-[calc(100vh-4rem)] lg:min-h-[calc(100vh-5rem)] transition-colors duration-300">
          <Outlet />
        </Content>
      </Layout>
    </Layout>
  );
}

export function MainLayout() {
  return (
    <LayoutProvider>
      <MainLayoutContent />
    </LayoutProvider>
  );
}
