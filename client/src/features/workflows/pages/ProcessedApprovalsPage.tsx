import { useCallback, useEffect, useState } from 'react';
import { Button, Space, Tag, message } from 'antd';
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

  const handleView = async (task: ProcessedTask) => {
    if (!task.fileUrl) {
      message.warning('Hồ sơ này chưa có file đính kèm để xem');
      return;
    }
    try {
      const blob = await workflowsApi.viewSubmissionFile(task.fileUrl);
      const fileUrl = URL.createObjectURL(blob);
      window.open(fileUrl, '_blank', 'noopener,noreferrer');
      setTimeout(() => URL.revokeObjectURL(fileUrl), 60_000);
    } catch (error: unknown) {
      const err = error as { response?: { data?: { message?: string } } };
      message.error(err.response?.data?.message || 'Không thể mở file hồ sơ');
    }
  };

  const columns = [
    { title: 'Mã hồ sơ', dataIndex: 'submissionCode', key: 'submissionCode' },
    { title: 'Hồ sơ', dataIndex: 'formName', key: 'formName' },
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
    {
      title: 'Thao tác',
      key: 'actions',
      render: (_: unknown, record: ProcessedTask) => (
        <Space>
          <Button size="small" onClick={() => handleView(record)} disabled={!record.fileUrl}>
            Xem đơn
          </Button>
        </Space>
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
