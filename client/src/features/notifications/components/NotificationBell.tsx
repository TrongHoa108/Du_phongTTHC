import { Badge } from 'antd';
import { BellOutlined } from '@ant-design/icons';
import { useAppSelector } from '@/store/hooks';

export function NotificationBell() {
  const { unreadCount } = useAppSelector((state) => state.notifications);

  return (
    <Badge count={unreadCount} size="small">
      <BellOutlined className="text-lg cursor-pointer" />
    </Badge>
  );
}
