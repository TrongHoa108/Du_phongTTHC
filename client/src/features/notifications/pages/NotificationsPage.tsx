import { PageHeader } from '@/shared/components/ui/PageHeader';
import { NotificationList } from '../components/NotificationList';

export function NotificationsPage() {
  return (
    <div>
      <PageHeader title="Thông báo" subtitle="Danh sách thông báo hệ thống" />
      <NotificationList notifications={[]} />
    </div>
  );
}
