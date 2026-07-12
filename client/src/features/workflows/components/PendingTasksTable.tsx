import { Button, Space, Tag } from 'antd';
import { ResponsiveTable } from '@/shared/components/ui/ResponsiveTable';
import type { PendingTask, StaffProcessMode } from '../types/workflows.types';

interface PendingTasksTableProps {
  tasks: PendingTask[];
  loading?: boolean;
  onView: (task: PendingTask) => void;
  onProcess: (id: string, mode: StaffProcessMode) => void;
  onReject: (id: string) => void;
}

export function PendingTasksTable({
  tasks,
  loading,
  onView,
  onProcess,
  onReject,
}: PendingTasksTableProps) {
  const columns = [
    { title: 'Mã hồ sơ', dataIndex: 'submissionCode', key: 'submissionCode' },
    { title: 'Hồ sơ', dataIndex: 'formName', key: 'formName' },
    { title: 'Người nộp', dataIndex: 'submittedBy', key: 'submittedBy' },
    {
      title: 'Bước hiện tại',
      dataIndex: 'currentStep',
      key: 'currentStep',
      render: (step: string) => <Tag color="processing">{step}</Tag>,
    },
    {
      title: 'Thao tác',
      key: 'actions',
      render: (_: unknown, record: PendingTask) => (
        <Space wrap>
          <Button size="small" onClick={() => onView(record)} disabled={!record.fileUrl}>
            Xem đơn
          </Button>
          <Button type="primary" size="small" onClick={() => onProcess(record.submissionId, 'approve')}>
            Duyệt
          </Button>
          <Button size="small" onClick={() => onProcess(record.submissionId, 'sign')}>
            Ký số
          </Button>
          <Button size="small" onClick={() => onProcess(record.submissionId, 'handwritten')}>
            Ký tay
          </Button>
          <Button danger size="small" onClick={() => onReject(record.submissionId)}>
            Từ chối
          </Button>
        </Space>
      ),
    },
  ];

  return <ResponsiveTable columns={columns} dataSource={tasks} loading={loading} rowKey="_id" />;
}
