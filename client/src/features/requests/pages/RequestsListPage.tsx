import { useEffect, useMemo, useState } from 'react';
import { Button, Space, Tag, message } from 'antd';
import { DownloadOutlined } from '@ant-design/icons';
import { ResponsiveTable } from '@/shared/components/ui/ResponsiveTable';
import { PageHeader } from '@/shared/components/ui/PageHeader';
import { manualFormsApi, wordTemplatesApi } from '@/features/forms/services/formsApi';
import type { GeneratedFileRow, ManualSubmission } from '@/features/forms/types/forms.types';
import { useAppSelector } from '@/store/hooks';
import { ROLES } from '@/shared/constants/roles';
import { isStaff } from '@/shared/constants/roleGroups';

type RequestSource = 'word' | 'manual';

interface UnifiedRequestRow {
  id: string;
  source: RequestSource;
  tenDon: string;
  tenNguoiGui: string;
  trangThai: string;
  createdAt: string;
  fileRef?: string;
}

const STATUS_MAP: Record<string, { label: string; color: string }> = {
  nhap: { label: 'Nháp', color: 'default' },
  cho_duyet: { label: 'Chờ duyệt', color: 'processing' },
  da_duyet: { label: 'Đã duyệt', color: 'success' },
  tu_choi: { label: 'Từ chối', color: 'error' },
  draft: { label: 'Nháp', color: 'default' },
  submitted: { label: 'Đã nộp', color: 'processing' },
  in_review: { label: 'Chờ duyệt', color: 'processing' },
  approved: { label: 'Đã duyệt', color: 'success' },
  rejected: { label: 'Từ chối', color: 'error' },
  returned: { label: 'Trả lại', color: 'warning' },
  completed: { label: 'Hoàn tất', color: 'success' },
  cancelled: { label: 'Đã hủy', color: 'default' },
};

const SOURCE_LABEL: Record<RequestSource, string> = {
  word: 'Mẫu Word',
  manual: 'Biểu mẫu điện tử',
};

const downloadBlob = (blob: Blob, filename: string) => {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
};

const mapWordRow = (row: GeneratedFileRow): UnifiedRequestRow => ({
  id: row._id,
  source: 'word',
  tenDon: row.tenDon,
  tenNguoiGui: row.tenNguoiGui,
  trangThai: row.trangThai,
  createdAt: row.createdAt,
  fileRef: row.duongDanFile,
});

const mapManualRow = (row: ManualSubmission, fallbackName?: string): UnifiedRequestRow => {
  const form = typeof row.formId === 'object' ? row.formId : null;
  const submitter =
    typeof row.submittedBy === 'object' ? row.submittedBy.fullName : fallbackName;
  return {
    id: row._id,
    source: 'manual',
    tenDon: form?.name || row.submissionCode,
    tenNguoiGui: submitter || '—',
    trangThai: row.status,
    createdAt: row.submittedAt || row.createdAt || '',
    fileRef: row.exportedFilePath,
  };
};

export function RequestsListPage() {
  const user = useAppSelector((state) => state.auth.user);
  const isStudent = user?.role === ROLES.STUDENT;
  const canViewAll = user?.role === ROLES.ADMIN || isStaff(user?.role);

  const [rows, setRows] = useState<UnifiedRequestRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [openingId, setOpeningId] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const [wordRes, manualRes] = await Promise.all([
          wordTemplatesApi.listSubmissions(),
          canViewAll
            ? manualFormsApi.listSubmissions()
            : manualFormsApi.mySubmissions(),
        ]);

        const wordRows = (wordRes.data.data || []).map(mapWordRow);
        const manualRows = (manualRes.data.data || [])
          .filter((s: ManualSubmission) => s.status !== 'draft')
          .map((s: ManualSubmission) => mapManualRow(s, user?.fullName));

        const merged = [...wordRows, ...manualRows].sort(
          (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
        );
        setRows(merged);
      } catch {
        message.error('Không thể tải danh sách yêu cầu');
      } finally {
        setLoading(false);
      }
    };
    void load();
  }, [canViewAll, user?.fullName]);

  const handleViewFile = async (row: UnifiedRequestRow) => {
    if (!row.fileRef) {
      message.warning('Đơn này chưa có file đính kèm');
      return;
    }
    setOpeningId(row.id);
    try {
      const result = await wordTemplatesApi.viewFile(row.fileRef);
      downloadBlob(result.blob, result.fileName || `${row.tenDon}.docx`);
    } catch {
      message.error('Không mở được file đơn');
    } finally {
      setOpeningId(null);
    }
  };

  const columns = useMemo(
    () => [
      {
        title: 'Mã',
        key: 'code',
        width: 90,
        render: (_: unknown, r: UnifiedRequestRow) => String(r.id).slice(-6).toUpperCase(),
      },
      {
        title: 'Nguồn',
        dataIndex: 'source',
        key: 'source',
        width: 140,
        render: (s: RequestSource) => <Tag>{SOURCE_LABEL[s]}</Tag>,
      },
      { title: 'Tên đơn', dataIndex: 'tenDon', key: 'tenDon' },
      { title: 'Người nộp', dataIndex: 'tenNguoiGui', key: 'tenNguoiGui' },
      {
        title: 'Trạng thái',
        dataIndex: 'trangThai',
        key: 'trangThai',
        render: (s: string) => {
          const info = STATUS_MAP[s] || { label: s, color: 'default' };
          return <Tag color={info.color}>{info.label}</Tag>;
        },
      },
      {
        title: 'Ngày nộp',
        dataIndex: 'createdAt',
        key: 'createdAt',
        render: (d: string) => (d ? new Date(d).toLocaleString('vi-VN') : '—'),
      },
      {
        title: '',
        key: 'actions',
        width: 120,
        render: (_: unknown, row: UnifiedRequestRow) => (
          <Button
            type="link"
            icon={<DownloadOutlined />}
            loading={openingId === row.id}
            disabled={!row.fileRef}
            onClick={() => void handleViewFile(row)}
          >
            Tải file
          </Button>
        ),
      },
    ],
    [openingId],
  );

  return (
    <div>
      <PageHeader
        title={isStudent ? 'Đơn của tôi' : 'Danh sách yêu cầu'}
        subtitle={
          isStudent
            ? 'Theo dõi đơn từ mẫu Word và biểu mẫu điện tử'
            : 'Tra cứu hồ sơ thủ tục đã nộp trong hệ thống'
        }
      />
      <Space className="mb-3">
        <Tag color="blue">{rows.length} đơn</Tag>
      </Space>
      <ResponsiveTable columns={columns} dataSource={rows} loading={loading} rowKey="id" />
    </div>
  );
}
