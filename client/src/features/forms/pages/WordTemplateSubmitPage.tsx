import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Button, Card, Upload, message, Space, Spin, Alert } from 'antd';
import { ArrowLeftOutlined, DownloadOutlined, SendOutlined, UploadOutlined } from '@ant-design/icons';
import type { UploadFile } from 'antd';
import { PageHeader } from '@/shared/components/ui/PageHeader';
import { wordTemplatesApi } from '../services/formsApi';
import type { ImportedForm } from '../types/forms.types';
import { useAppSelector } from '@/store/hooks';

const ACCEPT =
  '.docx,.pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/pdf';

export function WordTemplateSubmitPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const user = useAppSelector((state) => state.auth.user);
  const [template, setTemplate] = useState<ImportedForm | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [fileList, setFileList] = useState<UploadFile[]>([]);

  useEffect(() => {
    if (!id) return;
    wordTemplatesApi
      .get(id)
      .then((res) => setTemplate(res.data.data))
      .catch(() => message.error('Không tải được mẫu'))
      .finally(() => setLoading(false));
  }, [id]);

  const handleDownload = async () => {
    if (!template) return;
    try {
      await wordTemplatesApi.downloadTemplate(
        template._id,
        template.originalFileName || `${template.tenDon}.docx`,
      );
    } catch {
      message.error('Không tải được mẫu');
    }
  };

  const handleSubmit = async () => {
    if (!template || fileList.length === 0) {
      message.warning('Vui lòng chọn file đã điền (.docx hoặc .pdf)');
      return;
    }
    const raw = fileList[0] as UploadFile;
    const file = (raw.originFileObj || raw) as File;
    setSubmitting(true);
    try {
      await wordTemplatesApi.submitFilled(template._id, file, user?.fullName);
      message.success('Nộp đơn thành công!');
      navigate('/requests');
    } catch (error: unknown) {
      const err = error as { response?: { data?: { message?: string } } };
      message.error(err.response?.data?.message || 'Nộp đơn thất bại');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: 48 }}>
        <Spin size="large" />
      </div>
    );
  }

  if (!template) {
    return <Alert type="error" message="Không tìm thấy mẫu" />;
  }

  return (
    <div>
      <PageHeader
        title={`Nộp: ${template.tenDon}`}
        subtitle="Tải mẫu Word, điền offline, rồi upload file đã hoàn thành"
      />
      <Button
        type="link"
        icon={<ArrowLeftOutlined />}
        onClick={() => navigate('/forms')}
        style={{ marginBottom: 16, padding: 0 }}
      >
        Quay lại danh sách
      </Button>

      <Card>
        <Space direction="vertical" size="large" style={{ width: '100%' }}>
          <Alert
            type="info"
            showIcon
            message="Các bước"
            description={
              <ol style={{ margin: '8px 0 0', paddingLeft: 20 }}>
                <li>Tải mẫu Word gốc</li>
                <li>Mở bằng Word trên máy tính hoặc điện thoại</li>
                <li>Điền đầy đủ thông tin và lưu file</li>
                <li>Upload file .docx hoặc .pdf đã điền bên dưới</li>
              </ol>
            }
          />

          <Button icon={<DownloadOutlined />} onClick={() => void handleDownload()}>
            Tải mẫu Word gốc
          </Button>

          <Upload
            accept={ACCEPT}
            maxCount={1}
            fileList={fileList}
            beforeUpload={(file) => {
              setFileList([file as unknown as UploadFile]);
              return false;
            }}
            onRemove={() => setFileList([])}
          >
            <Button icon={<UploadOutlined />}>Chọn file đã điền (.docx / .pdf)</Button>
          </Upload>

          <Button
            type="primary"
            size="large"
            icon={<SendOutlined />}
            loading={submitting}
            disabled={fileList.length === 0}
            onClick={() => void handleSubmit()}
          >
            Nộp đơn
          </Button>
        </Space>
      </Card>
    </div>
  );
}
