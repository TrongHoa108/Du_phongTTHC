import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button, Card, Tag } from 'antd';
import { FormOutlined } from '@ant-design/icons';
import { PageHeader } from '@/shared/components/ui/PageHeader';
import { ResponsiveTable } from '@/shared/components/ui/ResponsiveTable';
import { EmptyState } from '@/shared/components/ui/EmptyState';
import { manualFormsApi } from '../services/formsApi';
import type { ManualForm } from '../types/forms.types';

export function ManualFormsListPage() {
  const navigate = useNavigate();
  const [forms, setForms] = useState<ManualForm[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setLoading(true);
    manualFormsApi
      .list()
      .then((res) => setForms(res.data.data || []))
      .finally(() => setLoading(false));
  }, []);

  const columns = useMemo(
    () => [
      { title: 'Mã', dataIndex: 'code', key: 'code', width: 140 },
      { title: 'Tên biểu mẫu', dataIndex: 'name', key: 'name' },
      {
        title: 'Số trường',
        key: 'fields',
        width: 100,
        render: (r: ManualForm) => <Tag color="blue">{r.fields?.length || 0} trường</Tag>,
      },
      {
        title: '',
        key: 'action',
        render: (r: ManualForm) => (
          <Button
            type="primary"
            icon={<FormOutlined />}
            onClick={() => navigate(`/manual-forms/fill/${r._id}`)}
          >
            Điền & nộp
          </Button>
        ),
      },
    ],
    [navigate],
  );

  return (
    <div>
      <PageHeader
        title="Biểu mẫu điện tử"
        subtitle="Điền trực tiếp trên web — hệ thống xuất Word/PDF khi nộp"
      />
      {forms.length === 0 && !loading ? (
        <EmptyState description="Chưa có biểu mẫu điện tử. Liên hệ admin." />
      ) : (
        <Card>
          <ResponsiveTable
            dataSource={forms}
            columns={columns}
            rowKey="_id"
            loading={loading}
            pagination={{ pageSize: 10 }}
          />
        </Card>
      )}
    </div>
  );
}
