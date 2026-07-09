import { useCallback, useEffect, useState, type KeyboardEvent } from 'react';
import { Card, Button, Input, Space, Modal, Form, Select, message } from 'antd';
import { ResponsiveTable } from '@/shared/components/ui/ResponsiveTable';
import { PlusOutlined, EditOutlined, DeleteOutlined, SearchOutlined, SafetyCertificateOutlined } from '@ant-design/icons';
import { PageHeader } from '@/shared/components/ui/PageHeader';
import { getApiErrorMessage } from '@/shared/utils/getApiErrorMessage';
import { ctutEmailRule } from '@/shared/utils/ctutEmail';
import { normalizePhoneInput, optionalPhoneRule, PHONE_MAX_LENGTH } from '@/shared/utils/phoneInput';
import { noWhitespaceOnlyRule, stripAllWhitespace } from '@/shared/utils/formInput';
import { organizationApi } from '../services/organizationApi';
import { ImportExcelButton } from '../components/ImportExcelButton';
import { refName, type BoMon, type GiangVien, type GiangVienQuyen, type Khoa, type Quyen } from '../types/organization.types';
import { GV_CODE_MAX_LENGTH, GV_FIELD_MAX_LENGTH, createGvCodeDuplicateRule, gvCodeMaxLengthRule, gvCodePatternRule, gvNameMaxLengthRule, gvNamePatternRule } from '../constants/giangVienValidation';
import { createOrgEmailDuplicateRule } from '../constants/organizationValidation';
import { loadAllOrgEmails as fetchAllOrgEmails } from '../utils/orgEmails';

export function GiangVienPage() {
  const [khoas, setKhoas] = useState<Khoa[]>([]);
  const [boMons, setBoMons] = useState<BoMon[]>([]);
  const [quyens, setQuyens] = useState<Quyen[]>([]);
  const [giangViens, setGiangViens] = useState<GiangVien[]>([]);
  const [gvQuyens, setGvQuyens] = useState<GiangVienQuyen[]>([]);
  const [khoaId, setKhoaId] = useState<string>();
  const [boMonId, setBoMonId] = useState<string>();
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(false);
  const [modal, setModal] = useState<{ open: boolean; editing?: GiangVien }>({ open: false });
  const [quyenModal, setQuyenModal] = useState<{ open: boolean; gv?: GiangVien }>({ open: false });
  const [form] = Form.useForm();
  const [quyenForm] = Form.useForm();
  const [allGvCodes, setAllGvCodes] = useState<string[]>([]);
  const [allOrgEmails, setAllOrgEmails] = useState<string[]>([]);

  useEffect(() => {
    organizationApi.khoas.all().then((r) => setKhoas(r.data.data));
    organizationApi.quyens.all().then((r) => setQuyens(r.data.data));
  }, []);

  useEffect(() => {
    if (!khoaId) { setBoMons([]); return; }
    organizationApi.boMons.list({ khoaId, limit: 200 }).then((r) => setBoMons(r.data.data));
  }, [khoaId]);

  const handleKhoaChange = (value?: string) => {
    setKhoaId(value);
    setBoMonId(undefined);
  };

  const loadGiangViens = useCallback(async () => {
    setLoading(true);
    try {
      const res = await organizationApi.giangViens.list({
        khoaId,
        boMonId,
        search: search || undefined,
        limit: 200,
      });
      setGiangViens(res.data.data);
    } finally {
      setLoading(false);
    }
  }, [khoaId, boMonId, search]);

  useEffect(() => { loadGiangViens(); }, [loadGiangViens]);

  const loadAllGvCodes = useCallback(async () => {
    const res = await organizationApi.giangViens.list({ limit: 500, isActive: 'all' });
    setAllGvCodes(res.data.data.map((gv) => gv.maGV.toUpperCase()));
  }, []);

  const refreshOrgEmails = useCallback(async () => {
    setAllOrgEmails(await fetchAllOrgEmails());
  }, []);

  const openCreateGvModal = () => {
    form.resetFields();
    form.setFieldsValue({ khoaId, boMonId });
    void loadAllGvCodes();
    void refreshOrgEmails();
    setModal({ open: true });
  };

  const loadGvQuyens = async (giangVienId: string) => {
    const res = await organizationApi.giangVienQuyens.list({ giangVienId, limit: 50 });
    setGvQuyens(res.data.data);
  };

  const handleSaveGv = async (values: {
    maGV: string;
    fullName: string;
    email?: string;
    phone?: string;
    khoaId?: string;
    boMonId?: string;
  }) => {
    try {
      const payload: Partial<GiangVien> = {
        ...values,
        khoaId: values.khoaId || khoaId,
        boMonId: values.boMonId || boMonId,
      };
      if (modal.editing) {
        await organizationApi.giangViens.update(modal.editing._id, payload);
      } else {
        await organizationApi.giangViens.create(payload);
      }
      message.success('Lưu thành công');
      setModal({ open: false });
      loadGiangViens();
    } catch (err) {
      if ((err as { errorFields?: unknown }).errorFields) {
        throw err;
      }
      message.error(getApiErrorMessage(err, 'Không thể lưu thông tin giảng viên'));
      throw err;
    }
  };

  const confirmSaveGv = () =>
    form
      .validateFields()
      .then(handleSaveGv)
      .catch((err) => Promise.reject(err));

  const handleGvEnterSave = (event: KeyboardEvent<HTMLInputElement>) => {
    event.preventDefault();
    void confirmSaveGv();
  };

  const assignQuyen = async () => {
    if (!quyenModal.gv) return;
    const values = await quyenForm.validateFields();
    await organizationApi.giangVienQuyens.assign({
      giangVienId: quyenModal.gv._id,
      ...values,
    });
    message.success('Gán quyền thành công');
    loadGvQuyens(quyenModal.gv._id);
    quyenForm.resetFields();
  };

  return (
    <div>
      <PageHeader title="Quản lý Giảng viên" subtitle="Danh sách giảng viên và phân quyền tổ chức" />
      <Card>
        <Space wrap className="mb-4">
          <Select placeholder="Lọc khoa" style={{ width: 200 }} allowClear value={khoaId} onChange={handleKhoaChange}
            options={khoas.map((k) => ({ value: k._id, label: k.name }))} />
          <Select
            key={khoaId ?? 'no-khoa'}
            placeholder="Lọc bộ môn"
            style={{ width: 200 }}
            allowClear
            value={boMonId}
            onChange={setBoMonId}
            disabled={!khoaId}
            options={boMons.map((b) => ({ value: b._id, label: b.name }))}
          />
          <Input prefix={<SearchOutlined />} placeholder="Tìm GV..." value={search} onChange={(e) => setSearch(e.target.value)} style={{ width: 200 }} />
          <ImportExcelButton
            onImport={(file) => organizationApi.giangViens.import(file, { khoaId, boMonId })}
            onDone={loadGiangViens}
          />
          <Button type="primary" icon={<PlusOutlined />} onClick={openCreateGvModal}>
            Thêm giảng viên
          </Button>
        </Space>
        <p className="text-xs text-gray-500 mb-3">
          Import Excel: cần cột <strong>Mã GV</strong> + <strong>Họ tên</strong>.
          Nếu file không có cột Khoa/Bộ môn, hãy <strong>chọn Khoa và Bộ môn ở bộ lọc phía trên</strong> trước khi import.
        </p>
        <ResponsiveTable rowKey="_id" loading={loading} dataSource={giangViens} pagination={{ pageSize: 10 }}
          columns={[
            { title: 'Mã GV', dataIndex: 'maGV', width: 100 },
            { title: 'Họ tên', dataIndex: 'fullName' },
            { title: 'Email', dataIndex: 'email' },
            { title: 'Khoa', render: (_, r) => refName(r.khoaId as Khoa) },
            { title: 'Bộ môn', render: (_, r) => refName(r.boMonId as BoMon) },
            {
              title: 'Thao tác',
              width: 140,
              render: (_, r) => (
                <Space>
                  <Button size="small" icon={<SafetyCertificateOutlined />} onClick={() => {
                    setQuyenModal({ open: true, gv: r });
                    quyenForm.resetFields();
                    loadGvQuyens(r._id);
                  }} />
                  <Button size="small" icon={<EditOutlined />} onClick={() => { form.setFieldsValue(r); void loadAllGvCodes(); void refreshOrgEmails(); setModal({ open: true, editing: r }); }} />
                  <Button size="small" danger icon={<DeleteOutlined />} onClick={() => Modal.confirm({
                    title: 'Xóa giảng viên?',
                    onOk: async () => { await organizationApi.giangViens.remove(r._id); loadGiangViens(); },
                  })} />
                </Space>
              ),
            },
          ]} />
      </Card>

      <Modal
        open={modal.open}
        title={modal.editing ? 'Sửa giảng viên' : 'Thêm giảng viên'}
        onCancel={() => setModal({ open: false })}
        onOk={confirmSaveGv}
        okText="Lưu"
        keyboard={false}
        width={520}
      >
        <Form form={form} layout="vertical">
          <Form.Item
            name="maGV"
            label="Mã GV"
            normalize={stripAllWhitespace}
            rules={[
              { required: true, message: 'Vui lòng nhập mã GV' },
              noWhitespaceOnlyRule,
              gvCodeMaxLengthRule,
              gvCodePatternRule,
              createGvCodeDuplicateRule(allGvCodes, !!modal.editing),
            ]}
          >
            <Input disabled={!!modal.editing} maxLength={GV_CODE_MAX_LENGTH} onPressEnter={handleGvEnterSave} />
          </Form.Item>
          <Form.Item
            name="fullName"
            label="Họ tên"
            rules={[
              { required: true, message: 'Vui lòng nhập họ tên' },
              noWhitespaceOnlyRule,
              gvNameMaxLengthRule,
              gvNamePatternRule,
            ]}
          >
            <Input maxLength={GV_FIELD_MAX_LENGTH} onPressEnter={handleGvEnterSave} />
          </Form.Item>
          <Form.Item
            name="email"
            label="Email"
            rules={[
              { required: true, message: 'Vui lòng nhập Email' },
              noWhitespaceOnlyRule,
              { type: 'email', message: 'Email không đúng định dạng' },
              ctutEmailRule,
              createOrgEmailDuplicateRule(allOrgEmails, modal.editing?.email),
            ]}
          >
            <Input placeholder="vidu@student.ctuet.edu.vn" onPressEnter={handleGvEnterSave} />
          </Form.Item>
          <Form.Item
            name="phone"
            label="SĐT"
            normalize={normalizePhoneInput}
            rules={[optionalPhoneRule]}
          >
            <Input placeholder="0901234567" maxLength={PHONE_MAX_LENGTH} inputMode="numeric" onPressEnter={handleGvEnterSave} />
          </Form.Item>
          <Form.Item name="khoaId" label="Khoa" rules={[{ required: true }]}>
            <Select options={khoas.map((k) => ({ value: k._id, label: k.name }))} onChange={(v) => {
              form.setFieldValue('khoaId', v);
              organizationApi.boMons.list({ khoaId: v, limit: 200 }).then((res) => setBoMons(res.data.data));
            }} />
          </Form.Item>
          <Form.Item name="boMonId" label="Bộ môn" rules={[{ required: true }]}>
            <Select options={boMons.map((b) => ({ value: b._id, label: b.name }))} />
          </Form.Item>
        </Form>
      </Modal>

      <Modal open={quyenModal.open} title={`Phân quyền — ${quyenModal.gv?.fullName}`} onCancel={() => setQuyenModal({ open: false })} footer={null} width={560}>
        <Form form={quyenForm} layout="inline" className="mb-4">
          <Form.Item name="quyenId" rules={[{ required: true }]}>
            <Select placeholder="Chọn quyền" style={{ width: 200 }} options={quyens.map((q) => ({ value: q._id, label: q.name }))} />
          </Form.Item>
          <Button type="primary" onClick={assignQuyen}>Gán quyền</Button>
        </Form>
        <ResponsiveTable rowKey="_id" size="small" dataSource={gvQuyens} pagination={false}
          columns={[
            { title: 'Quyền', render: (_, r) => refName(r.quyenId as Quyen) },
            { title: 'Khoa', render: (_, r) => refName(r.khoaId as Khoa) },
            { title: 'Bộ môn', render: (_, r) => refName(r.boMonId as BoMon) },
            { title: '', width: 80, render: (_, r) => (
              <Button size="small" danger onClick={async () => { await organizationApi.giangVienQuyens.revoke(r._id); if (quyenModal.gv) loadGvQuyens(quyenModal.gv._id); }}>Thu hồi</Button>
            )},
          ]} />
      </Modal>
    </div>
  );
}
