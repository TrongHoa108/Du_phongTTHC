import { useState, useEffect } from 'react';
import { Row, Col, Button, Upload, message, Space, Card, Popconfirm, Alert, Tag } from 'antd';
import { ResponsiveTable } from '@/shared/components/ui/ResponsiveTable';
import {
  ImportOutlined,
  SendOutlined,
  DeleteOutlined,
  DownloadOutlined,
  UploadOutlined,
} from '@ant-design/icons';
import type { UploadFile } from 'antd';
import { useNavigate } from 'react-router-dom';
import { PageHeader } from '@/shared/components/ui/PageHeader';
import { EmptyState } from '@/shared/components/ui/EmptyState';
import { wordTemplatesApi } from '../services/formsApi';
import type { ImportedForm } from '../types/forms.types';
import { useAppSelector } from '@/store/hooks';
import { ROLES } from '@/shared/constants/roles';
import { workflowsApi } from '@/features/workflows/services/workflowsApi';
import type { FormWorkflowOption } from '@/features/workflows/types/workflows.types';

const isDocxFile = (file: File) =>
  file.name.toLowerCase().endsWith('.docx') ||
  file.type === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';

export function FormsListPage() {
  const navigate = useNavigate();
  const user = useAppSelector((state) => state.auth.user);
  const isAdmin = user?.role === ROLES.ADMIN;
  const [fileList, setFileList] = useState<UploadFile[]>([]);
  const [uploading, setUploading] = useState(false);
  const [templates, setTemplates] = useState<ImportedForm[]>([]);
  const [loading, setLoading] = useState(false);
  const [workflowMap, setWorkflowMap] = useState<Record<string, FormWorkflowOption>>({});

  const fetchTemplates = async () => {
    setLoading(true);
    try {
      const response = await wordTemplatesApi.list();
      if (response.data.success) {
        setTemplates(response.data.data);
      }
      if (isAdmin) {
        const workflowRes = await workflowsApi.listFormConfigs();
        const wordConfigs = (workflowRes.data.data || []).filter((item) => item.formType === 'word');
        setWorkflowMap(Object.fromEntries(wordConfigs.map((item) => [item.formId, item])));
      }
    } catch {
      message.error('Không thể tải danh sách mẫu Word');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void fetchTemplates();
  }, [isAdmin]);

  const handleImport = async () => {
    if (fileList.length === 0) {
      message.warning('Vui lòng chọn file Word (.docx)');
      return;
    }
    const raw = fileList[0] as UploadFile;
    const file = (raw.originFileObj || raw) as File;
    if (!isDocxFile(file)) {
      message.error('Chỉ chấp nhận file .docx');
      return;
    }
    setUploading(true);
    try {
      await wordTemplatesApi.importTemplate(file, file.name.replace(/\.docx$/i, ''));
      message.success('Đã lưu mẫu Word gốc. Sinh viên sẽ tải về, điền và nộp lại.');
      setFileList([]);
      await fetchTemplates();
    } catch (error: unknown) {
      const err = error as { response?: { data?: { message?: string } } };
      message.error(err.response?.data?.message || 'Import thất bại');
    } finally {
      setUploading(false);
    }
  };

  const handleDownload = async (record: ImportedForm) => {
    try {
      await wordTemplatesApi.downloadTemplate(
        record._id,
        record.originalFileName || `${record.tenDon}.docx`,
      );
    } catch {
      message.error('Không tải được mẫu');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await wordTemplatesApi.delete(id);
      message.success('Đã xóa mẫu');
      await fetchTemplates();
    } catch {
      message.error('Xóa thất bại');
    }
  };

  const uploadProps = {
    accept: '.docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    onRemove: () => setFileList([]),
    beforeUpload: (file: File) => {
      if (!isDocxFile(file)) {
        message.error('Chỉ chấp nhận file .docx');
        return Upload.LIST_IGNORE;
      }
      setFileList([file as unknown as UploadFile]);
      return false;
    },
    fileList,
  };

  const adminColumns = [
    {
      title: 'STT',
      key: 'index',
      width: 70,
      render: (_: unknown, __: unknown, index: number) => index + 1,
    },
    {
      title: 'Tên mẫu',
      dataIndex: 'tenDon',
      key: 'tenDon',
      render: (text: string) => <span style={{ fontWeight: 600 }}>{text}</span>,
    },
    {
      title: 'File gốc',
      dataIndex: 'originalFileName',
      key: 'originalFileName',
      render: (text: string, record: ImportedForm) => text || record.templateFile?.split('/').pop(),
    },
    {
      title: 'Quy trình',
      key: 'workflow',
      width: 160,
      render: (record: ImportedForm) => {
        const config = workflowMap[record._id];
        return config?.hasCustomWorkflow ? (
          <Tag color="green">{config.stepsCount} bước riêng</Tag>
        ) : (
          <Tag>dùng mặc định</Tag>
        );
      },
    },
    {
      title: 'Ngày tạo',
      dataIndex: 'createdAt',
      key: 'createdAt',
      render: (text: string) => new Date(text).toLocaleString('vi-VN'),
    },
    {
      title: 'Hành động',
      key: 'action',
      width: 280,
      render: (record: ImportedForm) => (
        <Space wrap>
          <Button type="link" icon={<DownloadOutlined />} onClick={() => void handleDownload(record)}>
            Tải mẫu
          </Button>
          <Button
            type="link"
            onClick={() => navigate(`/workflows/pending?formType=word&formId=${record._id}`)}
          >
            Cấu hình quy trình
          </Button>
          <Popconfirm title="Xóa mẫu này?" onConfirm={() => void handleDelete(record._id)}>
            <Button type="link" danger icon={<DeleteOutlined />}>
              Xóa
            </Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  const studentColumns = [
    {
      title: 'Tên mẫu',
      dataIndex: 'tenDon',
      key: 'tenDon',
      render: (text: string) => <span style={{ fontWeight: 600 }}>{text}</span>,
    },
    {
      title: 'Mô tả',
      dataIndex: 'description',
      key: 'description',
      render: (text: string) => text || '—',
    },
    {
      title: 'Thao tác',
      key: 'action',
      width: 280,
      render: (record: ImportedForm) => (
        <Space wrap>
          <Button icon={<DownloadOutlined />} onClick={() => void handleDownload(record)}>
            Tải mẫu Word
          </Button>
          <Button
            type="primary"
            icon={<UploadOutlined />}
            onClick={() => navigate(`/forms/word/${record._id}/submit`)}
          >
            Nộp file đã điền
          </Button>
        </Space>
      ),
    },
  ];

  if (!isAdmin) {
    return (
      <div>
        <PageHeader
          title="Mẫu Word thủ tục"
          subtitle="Tải mẫu về, điền bằng Word trên máy/điện thoại, rồi nộp lại file đã điền"
        />
        <Alert
          className="mb-3"
          type="info"
          showIcon
          message="Hướng dẫn"
          description="Bấm Tải mẫu Word → mở bằng Microsoft Word / WPS / Google Docs → điền đầy đủ → lưu file → Nộp file đã điền (.docx hoặc .pdf)."
        />
        {templates.length === 0 && !loading ? (
          <EmptyState description="Chưa có mẫu Word. Liên hệ admin." />
        ) : (
          <ResponsiveTable
            dataSource={templates}
            columns={studentColumns}
            rowKey="_id"
            loading={loading}
            pagination={{ pageSize: 10 }}
          />
        )}
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        title="Mẫu Word thủ tục"
        subtitle="Upload file Word gốc — hệ thống giữ nguyên nội dung, sinh viên tải về và nộp lại"
      />
      <Row gutter={[16, 16]}>
        <Col span={24}>
          <Alert
            className="mb-3"
            type="info"
            showIcon
            message="Luồng mẫu Word gốc"
            description="Không cần chỉnh placeholder trong file. Admin upload mẫu hành chính bất kỳ; sinh viên tải về, điền offline và upload lại."
          />
          <Card size="small" style={{ marginBottom: 16 }}>
            <Space wrap>
              <Upload {...uploadProps} maxCount={1}>
                <Button icon={<ImportOutlined />}>Chọn file .docx</Button>
              </Upload>
              <Button
                type="primary"
                icon={<SendOutlined />}
                disabled={fileList.length === 0}
                loading={uploading}
                onClick={() => void handleImport()}
              >
                Upload mẫu Word
              </Button>
            </Space>
          </Card>
        </Col>
        <Col span={24}>
          {templates.length === 0 && !loading ? (
            <EmptyState description="Chưa có mẫu Word nào." />
          ) : (
            <ResponsiveTable
              dataSource={templates}
              columns={adminColumns}
              rowKey="_id"
              loading={loading}
              pagination={{ pageSize: 10 }}
            />
          )}
        </Col>
      </Row>
    </div>
  );
}
