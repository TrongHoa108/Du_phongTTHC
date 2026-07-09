import { PageHeader } from '@/shared/components/ui/PageHeader';
import { EmptyState } from '@/shared/components/ui/EmptyState';

export function ReportsPage() {
  return (
    <div>
      <PageHeader title="Báo cáo & Thống kê" subtitle="Phân tích dữ liệu hệ thống" />
      <EmptyState description="Chưa có dữ liệu báo cáo" />
    </div>
  );
}
