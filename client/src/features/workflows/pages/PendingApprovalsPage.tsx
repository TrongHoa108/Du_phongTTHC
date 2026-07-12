import { useCallback, useEffect, useState } from 'react';
import { message, Modal, Input } from 'antd';
import { PageHeader } from '@/shared/components/ui/PageHeader';
import { PendingTasksTable } from '../components/PendingTasksTable';
import { SignApproveModal, type SignApprovePayload } from '../components/SignApproveModal';
import { WorkflowStepConfig } from '../components/WorkflowStepConfig';
import { workflowsApi } from '../services/workflowsApi';
import type { PendingTask, StaffProcessMode } from '../types/workflows.types';
import { useAppSelector } from '@/store/hooks';
import { ROLES } from '@/shared/constants/roles';
import { isStaff } from '@/shared/constants/roleGroups';

export function PendingApprovalsPage() {
  const user = useAppSelector((state) => state.auth.user);
  const isAdmin = user?.role === ROLES.ADMIN;
  const isStaffUser = isStaff(user?.role);

  const pageTitle = isAdmin ? 'Quản lý quy trình' : 'Hồ sơ chờ ký';

  const pageSubtitle = isAdmin
    ? 'Cấu hình thứ tự duyệt; tài khoản nội bộ tự chọn Duyệt / Ký số / Ký tay khi xử lý'
    : 'Các đơn đang ở bước vai trò của bạn — chọn Duyệt, Ký số hoặc Ký tay khi xử lý';

  const [tasks, setTasks] = useState<PendingTask[]>([]);
  const [loading, setLoading] = useState(false);
  const [approving, setApproving] = useState(false);
  const [signModalOpen, setSignModalOpen] = useState(false);
  const [selectedTask, setSelectedTask] = useState<PendingTask | null>(null);
  const [processMode, setProcessMode] = useState<StaffProcessMode>('approve');

  const fetchPending = useCallback(async () => {
    setLoading(true);
    try {
      const response = await workflowsApi.getPending();
      setTasks(response.data.data);
    } catch {
      message.error('Không thể tải danh sách hồ sơ chờ duyệt');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPending();
  }, [fetchPending]);

  const promptComment = (title: string): Promise<string | null> =>
    new Promise((resolve) => {
      let comment = '';
      Modal.confirm({
        title,
        content: (
          <Input.TextArea
            rows={3}
            placeholder="Ghi chú (tuỳ chọn)"
            onChange={(e) => {
              comment = e.target.value;
            }}
          />
        ),
        onOk: () => resolve(comment || null),
        onCancel: () => resolve(null),
      });
    });

  const handleProcessClick = (fileId: string, mode: StaffProcessMode) => {
    const task = tasks.find((item) => item.submissionId === fileId) || null;
    setSelectedTask(task);
    setProcessMode(mode);
    setSignModalOpen(true);
  };

  const handleConfirmApprove = async (payload: SignApprovePayload) => {
    if (!selectedTask) return;
    try {
      setApproving(true);
      await workflowsApi.approve(selectedTask.submissionId, {
        action: payload.action,
        comment: payload.comment,
        signature: payload.signature,
      });
      message.success(
        payload.action === 'handwritten'
          ? 'Đã ký tay và duyệt hồ sơ — PDF đã được dán chữ ký'
          : payload.action === 'sign'
            ? 'Đã ký số và duyệt hồ sơ — PDF đã được dán chữ ký'
            : 'Đã duyệt hồ sơ — chuyển sang bước tiếp theo',
      );
      setSignModalOpen(false);
      setSelectedTask(null);
      fetchPending();
    } catch (error: unknown) {
      const err = error as {
        response?: { data?: { message?: string; error?: { message?: string } } };
      };
      message.error(
        err.response?.data?.error?.message ||
          err.response?.data?.message ||
          'Duyệt / ký số thất bại',
      );
    } finally {
      setApproving(false);
    }
  };

  const handleReject = async (fileId: string) => {
    const comment = await promptComment('Xác nhận từ chối hồ sơ');
    if (comment === null) return;
    try {
      await workflowsApi.reject(fileId, { comment: comment || undefined });
      message.warning('Đã từ chối hồ sơ');
      fetchPending();
    } catch (error: unknown) {
      const err = error as { response?: { data?: { message?: string } } };
      message.error(err.response?.data?.message || 'Từ chối hồ sơ thất bại');
    }
  };

  const handleView = async (task: PendingTask) => {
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

  return (
    <div>
      <PageHeader title={pageTitle} subtitle={pageSubtitle} />

      {isAdmin && <WorkflowStepConfig />}

      {isAdmin || isStaffUser ? (
        <>
          {isAdmin && (
            <PageHeader
              title="Hồ sơ chờ xử lý"
              subtitle="Tài khoản nội bộ chọn Duyệt, Ký số hoặc Ký tay khi xử lý từng hồ sơ"
            />
          )}
          <PendingTasksTable
            tasks={tasks}
            loading={loading}
            onView={handleView}
            onProcess={handleProcessClick}
            onReject={handleReject}
          />
        </>
      ) : null}

      <SignApproveModal
        open={signModalOpen}
        task={selectedTask}
        mode={processMode}
        loading={approving}
        onCancel={() => {
          setSignModalOpen(false);
          setSelectedTask(null);
        }}
        onConfirm={handleConfirmApprove}
      />
    </div>
  );
}
