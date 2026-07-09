import { useCallback, useEffect, useState } from 'react';
import { Card, Button, Input, Space, Modal, Form, message } from 'antd';
import { ResponsiveTable } from '@/shared/components/ui/ResponsiveTable';
import { PlusOutlined, EditOutlined, DeleteOutlined, SearchOutlined } from '@ant-design/icons';
import { PageHeader } from '@/shared/components/ui/PageHeader';
import { organizationApi } from '../services/organizationApi';
import type { Quyen } from '../types/organization.types';

export function QuyenPage() {
  const [quyens, setQuyens] = useState<Quyen[]>([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [modal, setModal] = useState<{ open: boolean; editing?: Quyen }>({ open: false });
  const [form] = Form.useForm();

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await organizationApi.quyens.list({ search: search || undefined, limit: 100 });
      setQuyens(res.data.data);
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => { load(); }, [load]);

  const save = async () => {
    const values = await form.validateFields();
    if (modal.editing) {
      await organizationApi.quyens.update(modal.editing._id, values);
    } else {
      await organizationApi.quyens.create(values);
    }
    message.success('Lưu thành công');
    setModal({ open: false });
    load();
  };

  return (
    <div>
      <PageHeader title="Quản lý Quyền" subtitle="Danh mục quyền tổ chức: trưởng khoa, trưởng bộ môn, BGH..." />
      <Card>
        <Space className="mb-4">
          <Input prefix={<SearchOutlined />} placeholder="Tìm quyền..." value={search} onChange={(e) => setSearch(e.target.value)} style={{ width: 240 }} />
          <Button type="primary" icon={<PlusOutlined />} onClick={() => { form.resetFields(); setModal({ open: true }); }}>
            Thêm quyền
          </Button>
        </Space>
        <ResponsiveTable rowKey="_id" loading={loading} dataSource={quyens} pagination={false}
          columns={[
            { title: 'Mã', dataIndex: 'code', width: 160 },
            { title: 'Tên quyền', dataIndex: 'name' },
            { title: 'Mô tả', dataIndex: 'description' },
            {
              title: '',
              width: 90,
              render: (_, r) => (
                <Space>
                  <Button size="small" icon={<EditOutlined />} onClick={() => { form.setFieldsValue(r); setModal({ open: true, editing: r }); }} />
                  <Button size="small" danger icon={<DeleteOutlined />} onClick={() => Modal.confirm({
                    title: 'Xóa quyền?',
                    onOk: async () => { await organizationApi.quyens.remove(r._id); load(); },
                  })} />
                </Space>
              ),
            },
          ]} />
      </Card>
      <Modal open={modal.open} title={modal.editing ? 'Sửa quyền' : 'Thêm quyền'} onCancel={() => setModal({ open: false })} onOk={save}>
        <Form form={form} layout="vertical">
          <Form.Item name="code" label="Mã quyền" rules={[{ required: true }]}><Input disabled={!!modal.editing} placeholder="truong_khoa" /></Form.Item>
          <Form.Item name="name" label="Tên hiển thị" rules={[{ required: true }]}><Input /></Form.Item>
          <Form.Item name="description" label="Mô tả"><Input.TextArea rows={2} /></Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
