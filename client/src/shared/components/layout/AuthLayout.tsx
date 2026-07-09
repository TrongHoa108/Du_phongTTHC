import { Layout } from 'antd';
import { Outlet } from 'react-router-dom';

const { Content } = Layout;

export function AuthLayout() {
  return (
    <Layout className="min-h-screen bg-slate-50 dark:bg-slate-900 transition-colors duration-300">
      <Content className="w-full min-h-screen">
        <Outlet />
      </Content>
    </Layout>
  );
}
