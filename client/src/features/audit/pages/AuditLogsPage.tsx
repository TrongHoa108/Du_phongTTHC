import { PageHeader } from '@/shared/components/ui/PageHeader';
import { EmptyState } from '@/shared/components/ui/EmptyState';

export function AuditLogsPage() {
  return (
    <div>
      <PageHeader title="Nhật ký hệ thống" subtitle="Lịch sử thao tác trên hệ thống" />
      <EmptyState description="Chưa có dữ liệu nhật ký" />
    </div>
  );
}
