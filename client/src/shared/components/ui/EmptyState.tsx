import { Empty } from 'antd';

interface EmptyStateProps {
  description?: string;
}

export function EmptyState({ description = 'Không có dữ liệu' }: EmptyStateProps) {
  return (
    <div className="flex items-center justify-center min-h-[200px]">
      <Empty description={description} />
    </div>
  );
}
