import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Button,
  Card,
  Form,
  Input,
  InputNumber,
  DatePicker,
  Select,
  Space,
  Spin,
  message,
  Alert,
} from 'antd';
import { ArrowLeftOutlined, DownloadOutlined, SendOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import { PageHeader } from '@/shared/components/ui/PageHeader';
import { manualFormsApi } from '../services/formsApi';
import type { ManualForm, ManualFormField } from '../types/forms.types';
import { useAppSelector } from '@/store/hooks';
import { getErrorMessage } from '@/shared/utils/errorHandler';

const { TextArea } = Input;

const openBlobDownload = (blob: Blob, filename: string) => {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
};

export function ManualFormFillPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const user = useAppSelector((state) => state.auth.user);
  const [formDef, setFormDef] = useState<ManualForm | null>(null);
  const [submissionId, setSubmissionId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [form] = Form.useForm();

  useEffect(() => {
    if (!id) return;
    manualFormsApi
      .get(id)
      .then(async (res) => {
        const tpl = res.data.data;
        setFormDef(tpl);
        const defaults: Record<string, string> = {};
        for (const f of tpl.fields || []) {
          if (f.name === 'HO_TEN' && user?.fullName) defaults.HO_TEN = user.fullName;
          if (f.name === 'MSSV' && user?.studentId) defaults.MSSV = user.studentId;
          if (f.name === 'EMAIL' && user?.email) defaults.EMAIL = user.email;
        }
        form.setFieldsValue(defaults);
        const sub = await manualFormsApi.createSubmission(id, defaults);
        setSubmissionId(sub.data.data._id);
      })
      .catch(() => message.error('Không tải được biểu mẫu'))
      .finally(() => setLoading(false));
  }, [id, form, user]);

  const renderField = (field: ManualFormField) => {
    const rules = field.required ? [{ required: true, message: `Nhập ${field.label}` }] : [];
    switch (field.type) {
      case 'textarea':
        return (
          <Form.Item key={field.name} name={field.name} label={field.label} rules={rules}>
            <TextArea rows={4} />
          </Form.Item>
        );
      case 'number':
        return (
          <Form.Item key={field.name} name={field.name} label={field.label} rules={rules}>
            <InputNumber style={{ width: '100%' }} />
          </Form.Item>
        );
      case 'date':
        return (
          <Form.Item key={field.name} name={field.name} label={field.label} rules={rules}>
            <DatePicker style={{ width: '100%' }} format="DD/MM/YYYY" placeholder="Chọn ngày/tháng/năm" />
          </Form.Item>
        );
      case 'select':
        return (
          <Form.Item key={field.name} name={field.name} label={field.label} rules={rules}>
            <Select
              options={(field.options || []).map((o) => ({ value: o, label: o }))}
              allowClear
            />
          </Form.Item>
        );
      default:
        return (
          <Form.Item key={field.name} name={field.name} label={field.label} rules={rules}>
            <Input />
          </Form.Item>
        );
    }
  };

  const collectFormData = async () => {
    const values = await form.validateFields();
    const payload: Record<string, string | number> = {};
    for (const [k, v] of Object.entries(values)) {
      if (v === undefined || v === null || v === '') continue;
      if (dayjs.isDayjs(v)) {
        payload[k] = v.format('DD/MM/YYYY');
      } else {
        payload[k] = v as string | number;
      }
    }
    return payload;
  };

  const handleExport = async (format: 'docx' | 'pdf') => {
    if (!submissionId) return;
    setExporting(true);
    try {
      const payload = await collectFormData();
      await manualFormsApi.updateSubmission(submissionId, payload);
      const result = await manualFormsApi.export(submissionId, format);
      openBlobDownload(result.blob, result.fileName || `${formDef?.code || 'don'}.${format}`);
      if (format === 'pdf' && !result.contentType.includes('pdf')) {
        message.warning('Máy chủ đã trả về file khác PDF. Vui lòng kiểm tra file tải xuống.');
      }
    } catch (error: unknown) {
      message.error(getErrorMessage(error) || 'Xuất file thất bại');
    } finally {
      setExporting(false);
    }
  };

  const handleSubmit = async (exportFormat: 'docx' | 'pdf') => {
    if (!submissionId) return;
    setSubmitting(true);
    try {
      const payload = await collectFormData();
      await manualFormsApi.updateSubmission(submissionId, payload);
      await manualFormsApi.submit(submissionId, exportFormat);
      message.success('Nộp biểu mẫu thành công!');
      navigate('/requests');
    } catch (error: unknown) {
      message.error(getErrorMessage(error) || 'Nộp thất bại');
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

  if (!formDef) {
    return <Alert type="error" message="Không tìm thấy biểu mẫu" />;
  }

  return (
    <div>
      <PageHeader title={formDef.name} subtitle={formDef.description || 'Điền thông tin và nộp'} />
      <Button
        type="link"
        icon={<ArrowLeftOutlined />}
        onClick={() => navigate('/manual-forms')}
        style={{ marginBottom: 16, padding: 0 }}
      >
        Quay lại
      </Button>

      <Card>
        <Form form={form} layout="vertical">
          {(formDef.fields || []).map(renderField)}
        </Form>

        <Space wrap style={{ marginTop: 24 }}>
          <Button icon={<DownloadOutlined />} loading={exporting} onClick={() => void handleExport('docx')}>
            Xem trước Word
          </Button>
          <Button loading={exporting} onClick={() => void handleExport('pdf')}>
            Xem trước PDF
          </Button>
          <Button
            type="primary"
            icon={<SendOutlined />}
            loading={submitting}
            onClick={() => void handleSubmit('docx')}
          >
            Nộp (Word)
          </Button>
          <Button loading={submitting} onClick={() => void handleSubmit('pdf')}>
            Nộp (PDF)
          </Button>
        </Space>
      </Card>
    </div>
  );
}
