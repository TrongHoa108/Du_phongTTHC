import { Typography } from 'antd';

interface PageHeaderProps {
  title: string;
  subtitle?: string;
}

export function PageHeader({ title, subtitle }: PageHeaderProps) {
  return (
    <div className="mb-4 sm:mb-6">
      <Typography.Title level={3} className="!mb-1 !text-lg sm:!text-2xl">
        {title}
      </Typography.Title>
      {subtitle && (
        <Typography.Text type="secondary" className="text-xs sm:text-sm">
          {subtitle}
        </Typography.Text>
      )}
    </div>
  );
}
