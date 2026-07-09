import { PageHeader } from '@/shared/components/ui/PageHeader';
import { Card, Tabs } from 'antd';

export function SettingsPage() {
  const items = [
    { key: 'general', label: 'Cài đặt chung', children: <p>Cấu hình hệ thống</p> },
    { key: 'forms', label: 'Biểu mẫu', children: <p>Quản lý mẫu biểu mẫu</p> },
  ];

  return (
    <div>
      <PageHeader title="Cài đặt" subtitle="Cấu hình hệ thống" />
      <Card>
        <Tabs items={items} />
      </Card>
    </div>
  );
}
