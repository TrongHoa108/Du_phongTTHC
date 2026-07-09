import { List, Tag } from 'antd';
import type { Notification } from '../types/notifications.types';
import { formatDateTime } from '@/shared/utils/formatDate';

interface NotificationListProps {
  notifications: Notification[];
}

export function NotificationList({ notifications }: NotificationListProps) {
  return (
    <List
      dataSource={notifications}
      renderItem={(item) => (
        <List.Item>
          <List.Item.Meta
            title={
              <>
                {!item.isRead && <Tag color="blue">Mới</Tag>} {item.title}
              </>
            }
            description={item.message}
          />
          <span className="text-gray-400 text-sm">{formatDateTime(item.createdAt)}</span>
        </List.Item>
      )}
    />
  );
}
