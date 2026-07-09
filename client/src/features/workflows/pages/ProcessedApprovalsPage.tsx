import { useCallback, useEffect, useState } from 'react';
import { Tag, message } from 'antd';
import { ResponsiveTable } from '@/shared/components/ui/ResponsiveTable';
import { PageHeader } from '@/shared/components/ui/PageHeader';
import { workflowsApi } from '../services/workflowsApi';
import type { ProcessedTask } from '../types/workflows.types';

const statusColor: Record<string, string> = {
  in_progress: 'processing',
  completed: 'success',
  rejected: 'error',
  pending: 'default',
};

const statusLabel: Record<string, string> = {
  in_progress: 'Đang xử lý',
  completed: 'Hoàn tất',
  rejected: 'Từ chối',
  pending: 'Chờ gửi lại',
};

export function ProcessedApprovalsPage() {
  const [tasks, setTasks] = useState<ProcessedTask[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchProcessed = useCallback(async () => {
    setLoading(true);
    try {
      const response = await workflowsApi.getProcessed();
      setTasks(response.data.data);
    } catch {
      message.error('Không thể tải danh sách hồ sơ đã xử lý');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchProcessed();
  }, [fetchProcessed]);

  const columns = [
    { title: 'Mã hồ sơ', dataIndex: 'submissionCode', key: 'submissionCode' },
    { title: 'Biểu mẫu', dataIndex: 'formName', key: 'formName' },
    { title: 'Người nộp', dataIndex: 'submittedBy', key: 'submittedBy' },
    {
      title: 'Hành động của bạn',
      dataIndex: 'myAction',
      key: 'myAction',
      render: (action: string) => <Tag color="blue">{action}</Tag>,
    },
    {
      title: 'Thời gian xử lý',
      dataIndex: 'myActionAt',
      key: 'myActionAt',
      render: (date: string) => (date ? new Date(date).toLocaleString('vi-VN') : '—'),
    },
    {
      title: 'Trạng thái hồ sơ',
      dataIndex: 'instanceStatus',
      key: 'instanceStatus',
      render: (status: string) => (
        <Tag color={statusColor[status] || 'default'}>{statusLabel[status] || status}</Tag>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Hồ sơ đã xử lý"
        subtitle="Các đơn bạn đã duyệt, ký hoặc trả về"
      />
      <ResponsiveTable columns={columns} dataSource={tasks} loading={loading} rowKey="_id" />
    </div>
  );
}
