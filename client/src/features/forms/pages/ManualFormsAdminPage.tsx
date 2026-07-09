import { useEffect, useState } from 'react';
import {
  Button,
  Card,
  Form,
  Input,
  Select,
  Space,
  Switch,
  Tag,
  message,
  Popconfirm,
  Modal,
  Divider,
} from 'antd';
import { PlusOutlined, DeleteOutlined, EditOutlined } from '@ant-design/icons';
import { PageHeader } from '@/shared/components/ui/PageHeader';
import { ResponsiveTable } from '@/shared/components/ui/ResponsiveTable';
import { EmptyState } from '@/shared/components/ui/EmptyState';
import { manualFormsApi } from '../services/formsApi';
import type { ManualForm, ManualFormField, ManualFieldType } from '../types/forms.types';
import { workflowsApi } from '@/features/workflows/services/workflowsApi';
import type { FormWorkflowOption } from '@/features/workflows/types/workflows.types';
import { useNavigate } from 'react-router-dom';

const { TextArea } = Input;

const FIELD_TYPES: { value: ManualFieldType; label: string }[] = [
  { value: 'text', label: 'Văn bản ngắn' },
  { value: 'textarea', label: 'Văn bản dài' },
  { value: 'number', label: 'Số' },
  { value: 'date', label: 'Ngày tháng năm' },
  { value: 'select', label: 'Chọn danh sách' },
];

export function ManualFormsAdminPage() {
  const navigate = useNavigate();
  const [forms, setForms] = useState<ManualForm[]>([]);
  const [loading, setLoading] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<ManualForm | null>(null);
  const [workflowMap, setWorkflowMap] = useState<Record<string, FormWorkflowOption>>({});
  const [form] = Form.useForm();

  const fetchForms = async () => {
    setLoading(true);
    try {
      const res = await manualFormsApi.list(true);
      setForms(res.data.data || []);
      const workflowRes = await workflowsApi.listFormConfigs();
      const manualConfigs = (workflowRes.data.data || []).filter((item) => item.formType === 'manual');
      setWorkflowMap(Object.fromEntries(manualConfigs.map((item) => [item.formId, item])));
    } catch {
      message.error('Không tải được danh sách biểu mẫu');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void fetchForms();
  }, []);

  const openCreate = () => {
    setEditing(null);
    form.resetFields();
    form.setFieldsValue({ isActive: true, fields: [{ name: 'HO_TEN', label: 'Họ và tên', type: 'text', required: true }] });
    setModalOpen(true);
  };

  const openEdit = (record: ManualForm) => {
    setEditing(record);
    form.setFieldsValue({
      code: record.code,
      name: record.name,
      description: record.description,
      category: record.category,
      isActive: record.isActive !== false,
      fields: record.fields?.length
        ? record.fields
        : [{ name: 'HO_TEN', label: 'Họ và tên', type: 'text', required: true }],
    });
    setModalOpen(true);
  };

  const handleSave = async () => {
    try {
      const values = await form.validateFields();
      const payload = {
        code: values.code,
        name: values.name,
        description: values.description,
        category: values.category,
        isActive: values.isActive,
        fields: (values.fields || []).map((f: ManualFormField) => ({
          name: f.name,
          label: f.label,
          type: f.type || 'text',
          required: Boolean(f.required),
          options: f.type === 'select' && f.options ? f.options : undefined,
        })),
      };
      if (editing) {
        await manualFormsApi.update(editing._id, payload);
        message.success('Cập nhật biểu mẫu thành công');
      } else {
        await manualFormsApi.create(payload);
        message.success('Tạo biểu mẫu thành công');
      }
      setModalOpen(false);
      await fetchForms();
    } catch {
      // validation
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await manualFormsApi.delete(id);
      message.success('Đã xóa');
      await fetchForms();
    } catch {
      message.error('Xóa thất bại');
    }
  };

  const columns = [
    { title: 'Mã', dataIndex: 'code', key: 'code', width: 120 },
    { title: 'Tên biểu mẫu', dataIndex: 'name', key: 'name' },
    {
      title: 'Số trường',
      key: 'fields',
      width: 100,
      render: (r: ManualForm) => r.fields?.length || 0,
    },
    {
      title: 'Quy trình',
      key: 'workflow',
      width: 160,
      render: (r: ManualForm) => {
        const config = workflowMap[r._id];
        return config?.hasCustomWorkflow ? (
          <Tag color="green">{config.stepsCount} bước riêng</Tag>
        ) : (
          <Tag>dùng mặc định</Tag>
        );
      },
    },
    {
      title: 'Trạng thái',
      dataIndex: 'isActive',
      key: 'isActive',
      width: 100,
      render: (v: boolean) => (v !== false ? 'Đang mở' : 'Tắt'),
    },
    {
      title: '',
      key: 'action',
      width: 240,
      render: (r: ManualForm) => (
        <Space>
          <Button type="link" icon={<EditOutlined />} onClick={() => openEdit(r)}>
            Sửa
          </Button>
          <Button
            type="link"
            onClick={() => navigate(`/workflows/pending?formType=manual&formId=${r._id}`)}
          >
            Cấu hình quy trình
          </Button>
          <Popconfirm title="Xóa biểu mẫu?" onConfirm={() => void handleDelete(r._id)}>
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
      <PageHeader
        title="Biểu mẫu nhập tay"
        subtitle="Admin tạo form với các trường dữ liệu — sinh viên điền trên web và xuất Word/PDF"
      />
      <Card size="small" style={{ marginBottom: 16 }}>
        <Button type="primary" icon={<PlusOutlined />} onClick={openCreate}>
          Tạo biểu mẫu mới
        </Button>
      </Card>

      {forms.length === 0 && !loading ? (
        <EmptyState description="Chưa có biểu mẫu nhập tay." />
      ) : (
        <ResponsiveTable
          dataSource={forms}
          columns={columns}
          rowKey="_id"
          loading={loading}
          pagination={{ pageSize: 10 }}
        />
      )}

      <Modal
        title={editing ? 'Sửa biểu mẫu' : 'Tạo biểu mẫu mới'}
        open={modalOpen}
        onCancel={() => setModalOpen(false)}
        onOk={() => void handleSave()}
        width={720}
        okText="Lưu"
      >
        <Form form={form} layout="vertical">
          <Form.Item name="code" label="Mã biểu mẫu" rules={[{ required: true }]}>
            <Input placeholder="VD: DON_XIN_NGHI_PHEP" disabled={Boolean(editing)} />
          </Form.Item>
          <Form.Item name="name" label="Tên biểu mẫu" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item name="description" label="Mô tả">
            <TextArea rows={2} />
          </Form.Item>
          <Form.Item name="category" label="Danh mục">
            <Input placeholder="VD: Hành chính" />
          </Form.Item>
          <Form.Item name="isActive" label="Đang mở cho sinh viên" valuePropName="checked">
            <Switch />
          </Form.Item>

          <Divider>Danh sách trường</Divider>
          <Form.List name="fields">
            {(fields, { add, remove }) => (
              <>
                {fields.map(({ key, name, ...rest }) => (
                  <Card key={key} size="small" style={{ marginBottom: 8 }}>
                    <Space wrap style={{ width: '100%' }} align="start">
                      <Form.Item
                        {...rest}
                        name={[name, 'name']}
                        label="Tên field (key)"
                        rules={[{ required: true }]}
                      >
                        <Input placeholder="HO_TEN" style={{ width: 140 }} />
                      </Form.Item>
                      <Form.Item
                        {...rest}
                        name={[name, 'label']}
                        label="Nhãn hiển thị"
                        rules={[{ required: true }]}
                      >
                        <Input placeholder="Ví dụ: Họ và tên / Ngày tháng năm sinh" style={{ width: 180 }} />
                      </Form.Item>
                      <Form.Item {...rest} name={[name, 'type']} label="Loại">
                        <Select options={FIELD_TYPES} style={{ width: 140 }} />
                      </Form.Item>
                      <Form.Item {...rest} name={[name, 'required']} label="Bắt buộc" valuePropName="checked">
                        <Switch />
                      </Form.Item>
                      <Button type="link" danger onClick={() => remove(name)}>
                        Xóa
                      </Button>
                    </Space>
                  </Card>
                ))}
                <Button type="dashed" onClick={() => add({ type: 'text', required: false })} block icon={<PlusOutlined />}>
                  Thêm trường
                </Button>
              </>
            )}
          </Form.List>
        </Form>
      </Modal>
    </div>
  );
}
