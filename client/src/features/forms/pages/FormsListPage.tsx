import { useState, useEffect } from 'react';
import { Row, Col, Button, Upload, message, Space, Table, Tag, Card, Popconfirm, Modal, Spin } from 'antd';
import { ImportOutlined, SendOutlined, DeleteOutlined, EyeOutlined } from '@ant-design/icons';
import { renderAsync } from 'docx-preview';
import type { UploadFile } from 'antd';
import { PageHeader } from '@/shared/components/ui/PageHeader';
import { EmptyState } from '@/shared/components/ui/EmptyState';
import { formsApi } from '../services/formsApi';
import type { ImportedForm } from '../types/forms.types';

export function FormsListPage() {
  const [fileList, setFileList] = useState<UploadFile[]>([]);
  const [uploading, setUploading] = useState(false);
  const [importedForms, setImportedForms] = useState<ImportedForm[]>([]);
  const [loading, setLoading] = useState(false);
  const [previewModalVisible, setPreviewModalVisible] = useState(false);
  const [previewTitle, setPreviewTitle] = useState<string>('');
  const [isPreviewGenerating, setIsPreviewGenerating] = useState(false);

  const fetchImportedForms = async () => {
    setLoading(true);
    try {
      const response = await formsApi.getImportedForms();
      if (response.data.success) {
        setImportedForms(response.data.data);
      }
    } catch (error: unknown) {
      console.error('Lỗi khi tải danh sách biểu mẫu:', error);
      message.error('Không thể tải danh sách biểu mẫu!');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchImportedForms();
  }, []);

  const handleUpload = async () => {
    if (fileList.length === 0) {
      message.warning('Vui lòng chọn file để import!');
      return;
    }

    const file = fileList[0] as unknown as File;
    setUploading(true);

    try {
      await formsApi.importForms(file);
      message.success('Import biểu mẫu thành công!');
      setFileList([]);
      await fetchImportedForms();
    } catch (error: unknown) {
      const err = error as { response?: { data?: { message?: string } } };
      message.error(err.response?.data?.message || 'Import thất bại, vui lòng thử lại!');
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await formsApi.deleteImportedForm(id);
      message.success('Xóa biểu mẫu thành công!');
      await fetchImportedForms();
    } catch (error: unknown) {
      const err = error as { response?: { data?: { message?: string } } };
      message.error(err.response?.data?.message || 'Xóa thất bại, vui lòng thử lại!');
    }
  };

  const handlePreview = async (record: ImportedForm) => {
    setPreviewTitle(record.tenDon);
    setPreviewModalVisible(true);
    setIsPreviewGenerating(true);

    try {
      const payload = {
        url: record.templateFile
      };

      const API_BASE_URL = import.meta.env.VITE_API_BASE_URL;
      const response = await fetch(`${API_BASE_URL}/import-forms/preview`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        throw new Error("Không tạo được file");
      }

      const blob = await response.blob();
      
      // Chờ một chút để Modal render container xong
      setTimeout(async () => {
        const container = document.getElementById("preview-container");
        if (container) {
          container.innerHTML = "";
          await renderAsync(blob, container, undefined, {
             className: "docx",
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
    } catch (err: any) {
      console.error(err);
      message.error(err.message || 'Lỗi khi tạo bản xem trước');
    } finally {
      setIsPreviewGenerating(false);
    }
  };

  const uploadProps = {
    onRemove: () => {
      setFileList([]);
    },
    beforeUpload: (file: File) => {
      setFileList([file as unknown as UploadFile]);
      return false; // Prevent automatic upload
    },
    fileList,
  };

  const columns = [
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
      render: (text: string) => {
        const filename = text ? text.split(/[\\/]/).pop() : '';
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
      title: 'Ngày tạo',
      dataIndex: 'createdAt',
      key: 'createdAt',
      render: (text: string) => new Date(text).toLocaleString('vi-VN'),
    },
    {
      title: 'Hành động',
      key: 'action',
      width: 180,
      render: (record: ImportedForm) => (
        <Space>
          <Button
            type="link"
            icon={<EyeOutlined />}
            onClick={() => handlePreview(record)}
          >
            Xem
          </Button>
          <Popconfirm
            title="Bạn có chắc chắn muốn xóa biểu mẫu này không?"
            onConfirm={() => handleDelete(record._id)}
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

  return (
    <div>
      <PageHeader title="Biểu mẫu thủ tục" subtitle="Danh sách biểu mẫu điện tử" />
      <Row gutter={[16, 16]}>
        <Col span={24}>
          <Card size="small" style={{ marginBottom: 16 }}>
            <Space size="middle" align="center">
              <Upload {...uploadProps} maxCount={1}>
                <Button icon={<ImportOutlined />}>Import</Button>
              </Upload>
              <Button
                type="primary"
                onClick={handleUpload}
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
          {importedForms.length === 0 && !loading ? (
            <EmptyState description="Chưa có biểu mẫu nào" />
          ) : (
            <Table
              dataSource={importedForms}
              columns={columns}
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

      <Modal
        title={`Xem trước: ${previewTitle}`}
        open={previewModalVisible}
        onCancel={() => {
          setPreviewModalVisible(false);
          const container = document.getElementById("preview-container");
          if (container) container.innerHTML = "";
        }}
        footer={null}
        width={1000}
        style={{ top: 20 }}
        destroyOnClose
      >
        <div style={{ position: 'relative', height: '80vh', width: '100%', overflow: 'auto', background: '#f5f5f5', padding: '16px' }}>
          {isPreviewGenerating && (
            <div style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, display: 'flex', justifyContent: 'center', alignItems: 'center', background: 'rgba(255,255,255,0.7)', zIndex: 10 }}>
              <Spin tip="Đang tải tài liệu..." size="large" />
            </div>
          )}
          <div id="preview-container" style={{ background: '#fff', minHeight: '100%', padding: '20px', borderRadius: '4px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }} />
        </div>
      </Modal>
    </div>
  );
}
