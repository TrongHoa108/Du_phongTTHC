// [ADMIN-PORTAL] Trang quản lý mẫu Word — không dùng cho sinh viên (xem repo hotrothutuchanhchinh-fe)
import { useState, useEffect } from 'react';
import {
  Row,
  Col,
  Button,
  Upload,
  message,
  Space,
  Card,
  Popconfirm,
  Tag,
  Modal,
  Spin,
  Input,
} from 'antd';
import { ResponsiveTable } from '@/shared/components/ui/ResponsiveTable';
import {
  ImportOutlined,
  SendOutlined,
  DeleteOutlined,
  DownloadOutlined,
  EyeOutlined,
  EditOutlined,
} from '@ant-design/icons';
import { renderAsync } from 'docx-preview';
import type { UploadFile } from 'antd';
import { useNavigate } from 'react-router-dom';
import { PageHeader } from '@/shared/components/ui/PageHeader';
import { EmptyState } from '@/shared/components/ui/EmptyState';
import { wordTemplatesApi } from '../services/formsApi';
import type { ImportedForm } from '../types/forms.types';
import { workflowsApi } from '@/features/workflows/services/workflowsApi';
import type { FormWorkflowOption } from '@/features/workflows/types/workflows.types';

const isDocxFile = (file: File) =>
  file.name.toLowerCase().endsWith('.docx') ||
  file.type === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';

export function FormsListPage() {
  const navigate = useNavigate();
  const [fileList, setFileList] = useState<UploadFile[]>([]);
  const [uploading, setUploading] = useState(false);
  const [templates, setTemplates] = useState<ImportedForm[]>([]);
  const [loading, setLoading] = useState(false);
  const [workflowMap, setWorkflowMap] = useState<Record<string, FormWorkflowOption>>({});
  const [previewModalVisible, setPreviewModalVisible] = useState(false);
  const [previewTitle, setPreviewTitle] = useState('');
  const [isPreviewGenerating, setIsPreviewGenerating] = useState(false);
  const [editModalVisible, setEditModalVisible] = useState(false);
  const [editingForm, setEditingForm] = useState<ImportedForm | null>(null);
  const [editTenDon, setEditTenDon] = useState('');
  const [savingName, setSavingName] = useState(false);

  const fetchTemplates = async () => {
    setLoading(true);
    try {
      const response = await wordTemplatesApi.list();
      if (response.data.success) {
        setTemplates(response.data.data);
      }
      const workflowRes = await workflowsApi.listFormConfigs();
      const wordConfigs = (workflowRes.data.data || []).filter((item) => item.formType === 'word');
      setWorkflowMap(Object.fromEntries(wordConfigs.map((item) => [item.formId, item])));
    } catch {
      message.error('Không thể tải danh sách biểu mẫu');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void fetchTemplates();
  }, []);

  const handleImport = async () => {
    if (fileList.length === 0) {
      message.warning('Vui lòng chọn file để import!');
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
      message.success('Import biểu mẫu thành công!');
      setFileList([]);
      await fetchTemplates();
    } catch (error: unknown) {
      const err = error as { response?: { data?: { message?: string } } };
      message.error(err.response?.data?.message || 'Import thất bại, vui lòng thử lại!');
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
      message.success('Xóa biểu mẫu thành công!');
      await fetchTemplates();
    } catch {
      message.error('Xóa thất bại, vui lòng thử lại!');
    }
  };

  const openEditName = (record: ImportedForm) => {
    setEditingForm(record);
    setEditTenDon(record.tenDon);
    setEditModalVisible(true);
  };

  const handleSaveName = async () => {
    if (!editingForm) return;
    const trimmed = editTenDon.trim();
    if (!trimmed) {
      message.warning('Tên đơn không được để trống');
      return;
    }
    setSavingName(true);
    try {
      await wordTemplatesApi.update(editingForm._id, { tenDon: trimmed });
      message.success('Đã cập nhật tên đơn');
      setEditModalVisible(false);
      setEditingForm(null);
      await fetchTemplates();
    } catch (error: unknown) {
      const err = error as { response?: { data?: { message?: string } } };
      message.error(err.response?.data?.message || 'Cập nhật thất bại');
    } finally {
      setSavingName(false);
    }
  };

  const handlePreview = async (record: ImportedForm) => {
    setPreviewTitle(record.tenDon);
    setPreviewModalVisible(true);
    setIsPreviewGenerating(true);

    try {
      const blob = await wordTemplatesApi.previewTemplate(record.templateFile);
      setTimeout(async () => {
        const container = document.getElementById('preview-container');
        if (container) {
          container.innerHTML = '';
          await renderAsync(blob, container, undefined, {
            className: 'docx',
            inWrapper: true,
            ignoreWidth: false,
            ignoreHeight: false,
            ignoreFonts: false,
            breakPages: true,
            useBase64URL: false,
            renderChanges: false,
            renderHeaders: true,
            renderFooters: true,
            renderFootnotes: true,
            renderEndnotes: true,
          });
        }
      }, 100);
    } catch (err: unknown) {
      const error = err as { message?: string };
      message.error(error.message || 'Lỗi khi tạo bản xem trước');
    } finally {
      setIsPreviewGenerating(false);
    }
  };

  const uploadProps = {
    accept: '.docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    onRemove: () => setFileList([]),
    beforeUpload: (file: File) => {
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
      title: 'Tên đơn',
      dataIndex: 'tenDon',
      key: 'tenDon',
      render: (text: string) => <span style={{ fontWeight: 600 }}>{text}</span>,
    },
    {
      title: 'File mẫu',
      dataIndex: 'templateFile',
      key: 'templateFile',
      render: (text: string, record: ImportedForm) => {
        const filename = text ? text.split(/[\\/]/).pop() : record.originalFileName;
        return <code style={{ color: '#eb2f96' }}>{filename}</code>;
      },
    },
    {
      title: 'Số trường dữ liệu',
      key: 'fieldsCount',
      width: 160,
      render: (record: ImportedForm) => (
        <Tag color="cyan">{record.chiTiet?.length || 0} trường</Tag>
      ),
    },
    {
      title: 'Quy trình',
      key: 'workflow',
      width: 140,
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
      width: 380,
      render: (record: ImportedForm) => (
        <Space wrap>
          <Button type="link" icon={<EyeOutlined />} onClick={() => void handlePreview(record)}>
            Xem
          </Button>
          <Button type="link" icon={<EditOutlined />} onClick={() => openEditName(record)}>
            Sửa tên
          </Button>
          <Button type="link" icon={<DownloadOutlined />} onClick={() => void handleDownload(record)}>
            Tải mẫu
          </Button>
          <Button
            type="link"
            onClick={() => navigate(`/workflows/pending?formType=word&formId=${record._id}`)}
          >
            Cấu hình quy trình
          </Button>
          <Popconfirm
            title="Bạn có chắc chắn muốn xóa biểu mẫu này không?"
            onConfirm={() => void handleDelete(record._id)}
            okText="Xóa"
            cancelText="Hủy"
            okButtonProps={{ danger: true }}
          >
            <Button type="link" danger icon={<DeleteOutlined />}>
              Xóa
            </Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  const previewModal = (
    <Modal
      title={`Xem trước: ${previewTitle}`}
      open={previewModalVisible}
      onCancel={() => {
        setPreviewModalVisible(false);
        const container = document.getElementById('preview-container');
        if (container) container.innerHTML = '';
      }}
      footer={null}
      width={1000}
      style={{ top: 20 }}
      destroyOnClose
    >
      <div
        style={{
          position: 'relative',
          height: '80vh',
          width: '100%',
          overflow: 'auto',
          background: '#f5f5f5',
          padding: '16px',
        }}
      >
        {isPreviewGenerating && (
          <div
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              display: 'flex',
              justifyContent: 'center',
              alignItems: 'center',
              background: 'rgba(255,255,255,0.7)',
              zIndex: 10,
            }}
          >
            <Spin tip="Đang tải tài liệu..." size="large" />
          </div>
        )}
        <div
          id="preview-container"
          style={{
            background: '#fff',
            minHeight: '100%',
            padding: '20px',
            borderRadius: '4px',
            boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
          }}
        />
      </div>
    </Modal>
  );

  return (
    <div>
      <PageHeader title="Biểu mẫu thủ tục" subtitle="Danh sách biểu mẫu điện tử" />
      <Row gutter={[16, 16]}>
        <Col span={24}>
          <Card size="small" style={{ marginBottom: 16 }}>
            <Space size="middle" align="center" wrap>
              <Upload {...uploadProps} maxCount={1}>
                <Button icon={<ImportOutlined />}>Import</Button>
              </Upload>
              <Button
                type="primary"
                onClick={() => void handleImport()}
                disabled={fileList.length === 0}
                loading={uploading}
                icon={<SendOutlined />}
              >
                Submit
              </Button>
            </Space>
          </Card>
        </Col>
        <Col span={24}>
          {templates.length === 0 && !loading ? (
            <EmptyState description="Chưa có biểu mẫu nào" />
          ) : (
            <ResponsiveTable
              dataSource={templates}
              columns={adminColumns}
              rowKey="_id"
              loading={loading}
              pagination={{ pageSize: 10 }}
              expandable={{
                expandedRowRender: (record: ImportedForm) => (
                  <div style={{ margin: '8px 0' }}>
                    <p style={{ fontWeight: 600, marginBottom: 8 }}>
                      Danh sách các trường dữ liệu ({record.chiTiet?.length || 0}):
                    </p>
                    <Space size={[8, 8]} wrap>
                      {record.chiTiet?.map((item) => (
                        <Tag key={item._id} color="blue" style={{ padding: '4px 8px' }}>
                          <span style={{ fontWeight: 500 }}>{item.moTa}</span>
                          {item.placeHolder && item.placeHolder !== item.moTa && (
                            <span style={{ opacity: 0.7, marginLeft: 4 }}>
                              ({item.placeHolder})
                            </span>
                          )}
                        </Tag>
                      ))}
                    </Space>
                  </div>
                ),
                rowExpandable: (record) => (record.chiTiet?.length || 0) > 0,
              }}
            />
          )}
        </Col>
      </Row>
      {previewModal}

      <Modal
        title="Sửa tên đơn"
        open={editModalVisible}
        onCancel={() => {
          setEditModalVisible(false);
          setEditingForm(null);
        }}
        onOk={() => void handleSaveName()}
        okText="Lưu"
        cancelText="Hủy"
        confirmLoading={savingName}
        destroyOnClose
      >
        <div className="py-2">
          <label className="block text-sm font-medium text-slate-600 mb-2">Tên đơn</label>
          <Input
            value={editTenDon}
            onChange={(e) => setEditTenDon(e.target.value)}
            placeholder="Nhập tên đơn / biểu mẫu"
            maxLength={200}
            onPressEnter={() => void handleSaveName()}
          />
        </div>
      </Modal>
    </div>
  );
}
