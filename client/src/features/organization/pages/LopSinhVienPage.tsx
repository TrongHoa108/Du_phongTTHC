import { useCallback, useEffect, useState, type KeyboardEvent } from 'react';

import { Card, Button, Input, Space, Modal, Form, Select, Row, Col, message, Tabs, DatePicker } from 'antd';

import { ResponsiveTable } from '@/shared/components/ui/ResponsiveTable';

import { PlusOutlined, EditOutlined, DeleteOutlined, SearchOutlined } from '@ant-design/icons';

import dayjs, { type Dayjs } from 'dayjs';

import { PageHeader } from '@/shared/components/ui/PageHeader';

import { getApiErrorMessage } from '@/shared/utils/getApiErrorMessage';
import { ctutEmailRule } from '@/shared/utils/ctutEmail';
import { createOrgEmailDuplicateRule } from '../constants/organizationValidation';
import { loadAllOrgEmails as fetchAllOrgEmails } from '../utils/orgEmails';
import { normalizePhoneInput, optionalPhoneRule, PHONE_MAX_LENGTH } from '@/shared/utils/phoneInput';

import { noWhitespaceOnlyRule, restrictDigitsInput, stripAllWhitespace } from '@/shared/utils/formInput';

import {
  ACADEMIC_YEAR_LENGTH,
  academicYearRule,
  createLopCodeDuplicateRule,
  LOP_FIELD_MAX_LENGTH,
  lopCodePatternRule,
  lopMaxLengthRule,
  lopNamePatternRule,
} from '../constants/lopValidation';
import {
  SV_CODE_MAX_LENGTH,
  SV_FIELD_MAX_LENGTH,
  createSvCodeDuplicateRule,
  svCodeMaxLengthRule,
  svCodePatternRule,
  svNameMaxLengthRule,
  svNamePatternRule,
} from '../constants/sinhVienValidation';

import { organizationApi } from '../services/organizationApi';

import { ImportExcelButton } from '../components/ImportExcelButton';

import type { BoMon, Khoa, Lop, SinhVien } from '../types/organization.types';

const toDayjs = (value?: string | null) => (value ? dayjs(value) : null);

const toIsoOrNull = (value?: Dayjs | null) => (value ? value.toISOString() : null);

const SV_DATE_FIELDS = [
  'ngayVaoTruong',
  'dateOfBirth',
  'ngayCapCCCD',
  'ngayVaoDoan',
  'ngayVaoDang',
] as const;



export function LopSinhVienPage() {

  const [khoas, setKhoas] = useState<Khoa[]>([]);

  const [boMons, setBoMons] = useState<BoMon[]>([]);

  const [lops, setLops] = useState<Lop[]>([]);

  const [sinhViens, setSinhViens] = useState<SinhVien[]>([]);

  const [khoaId, setKhoaId] = useState<string>();

  const [boMonId, setBoMonId] = useState<string>();

  const [selectedLop, setSelectedLop] = useState<Lop | null>(null);

  const [loading, setLoading] = useState(false);

  const [lopModal, setLopModal] = useState<{ open: boolean; editing?: Lop }>({ open: false });

  const [svModal, setSvModal] = useState<{ open: boolean; editing?: SinhVien }>({ open: false });

  const [lopForm] = Form.useForm();

  const [svForm] = Form.useForm();

  const [search, setSearch] = useState('');

  const [allLopCodes, setAllLopCodes] = useState<string[]>([]);

  const [allOrgEmails, setAllOrgEmails] = useState<string[]>([]);

  const [allSvCodes, setAllSvCodes] = useState<string[]>([]);



  useEffect(() => {

    organizationApi.khoas.all().then((r) => setKhoas(r.data.data));

  }, []);



  useEffect(() => {

    if (!khoaId) {

      setBoMons([]);

      return;

    }

    organizationApi.boMons.list({ khoaId, limit: 200 }).then((r) => setBoMons(r.data.data));

  }, [khoaId]);



  const handleKhoaChange = (value?: string) => {

    setKhoaId(value);

    setBoMonId(undefined);

    setSelectedLop(null);

    setLops([]);

  };



  const loadLops = useCallback(async () => {

    if (!boMonId) { setLops([]); return; }

    const res = await organizationApi.lops.list({ boMonId, limit: 200 });

    setLops(res.data.data);

  }, [boMonId]);



  const loadSinhViens = useCallback(async () => {

    if (!selectedLop) { setSinhViens([]); return; }

    setLoading(true);

    try {

      const res = await organizationApi.sinhViens.list({

        lopId: selectedLop._id,

        search: search || undefined,

        limit: 200,

      });

      setSinhViens(res.data.data);

    } finally {

      setLoading(false);

    }

  }, [selectedLop, search]);



  useEffect(() => { loadLops(); }, [loadLops]);

  useEffect(() => { loadSinhViens(); }, [loadSinhViens]);



  const loadAllLopCodes = useCallback(async () => {

    if (!boMonId) {

      setAllLopCodes([]);

      return;

    }

    const res = await organizationApi.lops.list({ boMonId, limit: 500, isActive: 'all' });

    setAllLopCodes(res.data.data.map((lop) => lop.code.toUpperCase()));

  }, [boMonId]);



  const refreshOrgEmails = useCallback(async () => {

    setAllOrgEmails(await fetchAllOrgEmails());

  }, []);



  const loadAllSvCodes = useCallback(async () => {

    const res = await organizationApi.sinhViens.list({ limit: 500, isActive: 'all' });

    setAllSvCodes(res.data.data.map((sv) => sv.maSV.toUpperCase()));

  }, []);



  const openCreateSvModal = () => {
    svForm.resetFields();
    if (selectedLop) {
      svForm.setFieldsValue({
        lopHoc: selectedLop.name,
        quocTich: 'Việt Nam',
      });
    }
    void refreshOrgEmails();
    void loadAllSvCodes();
    setSvModal({ open: true });
  };

  const openEditSvModal = (sv: SinhVien) => {
    const values: Record<string, unknown> = { ...sv };
    for (const field of SV_DATE_FIELDS) {
      values[field] = toDayjs(sv[field]);
    }
    svForm.setFieldsValue(values);
    void refreshOrgEmails();
    void loadAllSvCodes();
    setSvModal({ open: true, editing: sv });
  };

  const openCreateLopModal = () => {

    lopForm.resetFields();

    void loadAllLopCodes();

    setLopModal({ open: true });

  };



  const handleSaveLop = async (values: { code: string; name: string; academicYear?: string }) => {

    if (!khoaId || !boMonId) {

      message.warning('Vui lòng chọn khoa và bộ môn trước khi thêm lớp');

      throw new Error('missing_context');

    }

    try {

      const payload = {

        ...values,

        code: String(values.code).trim().toUpperCase(),

        name: String(values.name).trim(),

        academicYear: values.academicYear ? String(values.academicYear).trim() : '',

        khoaId,

        boMonId,

      };

      if (lopModal.editing) {

        await organizationApi.lops.update(lopModal.editing._id, payload);

        message.success('Cập nhật lớp thành công');

      } else {

        await organizationApi.lops.create(payload);

        message.success('Thêm lớp thành công');

      }

      setLopModal({ open: false });

      loadLops();

    } catch (err) {

      if ((err as { errorFields?: unknown }).errorFields) {

        throw err;

      }

      if ((err as Error).message === 'missing_context') {

        throw err;

      }

      message.error(getApiErrorMessage(err, 'Không thể lưu thông tin lớp'));

      throw err;

    }

  };



  const confirmSaveLop = () =>

    lopForm

      .validateFields()

      .then(handleSaveLop)

      .catch((err) => Promise.reject(err));



  const handleLopEnterSave = (event: KeyboardEvent<HTMLInputElement>) => {

    event.preventDefault();

    void confirmSaveLop();

  };



  const handleSaveSv = async (values: Record<string, unknown>) => {
    if (!selectedLop) return;
    try {
      const payload: Record<string, unknown> = {
        ...values,
        lopId: selectedLop._id,
        khoaId: typeof selectedLop.khoaId === 'string' ? selectedLop.khoaId : selectedLop.khoaId?._id,
        boMonId: typeof selectedLop.boMonId === 'string' ? selectedLop.boMonId : selectedLop.boMonId?._id,
      };
      for (const field of SV_DATE_FIELDS) {
        payload[field] = toIsoOrNull(values[field] as Dayjs | null | undefined);
      }
      if (svModal.editing) {
        await organizationApi.sinhViens.update(svModal.editing._id, payload);
      } else {
        await organizationApi.sinhViens.create(payload);
      }
      message.success('Lưu thành công');
      setSvModal({ open: false });
      loadSinhViens();
    } catch (err) {
      if ((err as { errorFields?: unknown }).errorFields) {
        throw err;
      }
      message.error(getApiErrorMessage(err, 'Không thể lưu thông tin sinh viên'));
      throw err;
    }
  };

  const confirmSaveSv = () =>
    svForm
      .validateFields()
      .then(handleSaveSv)
      .catch((err) => Promise.reject(err));

  const handleSvEnterSave = (event: KeyboardEvent<HTMLInputElement>) => {
    event.preventDefault();
    void confirmSaveSv();
  };



  return (

    <div>

      <PageHeader title="Quản lý Lớp & Sinh viên" subtitle="Lớp học và danh sách sinh viên theo bộ môn" />

      <Space wrap className="mb-4">

        <Select placeholder="Chọn khoa" style={{ width: 220 }} allowClear value={khoaId} onChange={handleKhoaChange}

          options={khoas.map((k) => ({ value: k._id, label: k.name }))} />

        <Select
          key={khoaId ?? 'no-khoa'}
          placeholder="Chọn bộ môn"
          style={{ width: 220 }}
          allowClear
          value={boMonId}
          onChange={setBoMonId}
          disabled={!khoaId}
          options={boMons.map((b) => ({ value: b._id, label: b.name }))}
        />

      </Space>

      <Row gutter={16}>

        <Col xs={24} lg={9}>

          <Card title="Lớp" extra={boMonId && (

            <Space>

              <ImportExcelButton

                onImport={(file) => organizationApi.lops.import(file, { khoaId, boMonId })}

                onDone={loadLops}

              />

              <Button type="primary" size="small" icon={<PlusOutlined />} onClick={openCreateLopModal}>Thêm</Button>

            </Space>

          )}>

            <p className="text-xs text-gray-500 mb-2">

              Import lớp: cần cột <strong>Mã lớp</strong> + <strong>Tên lớp</strong>. Bộ môn lấy từ bộ lọc phía trên.

            </p>

            <ResponsiveTable rowKey="_id" size="small" dataSource={lops} pagination={false}

              rowSelection={{ type: 'radio', selectedRowKeys: selectedLop ? [selectedLop._id] : [], onChange: (_, r) => setSelectedLop(r[0] ?? null) }}

              columns={[

                { title: 'Mã', dataIndex: 'code', width: 100 },

                { title: 'Tên lớp', dataIndex: 'name' },

                { title: '', width: 80, render: (_, r) => (

                  <Space>

                    <Button size="small" icon={<EditOutlined />} onClick={() => { lopForm.setFieldsValue(r); void loadAllLopCodes(); setLopModal({ open: true, editing: r }); }} />

                    <Button size="small" danger icon={<DeleteOutlined />} onClick={() => Modal.confirm({ title: 'Xóa lớp?', onOk: async () => { await organizationApi.lops.remove(r._id); loadLops(); } })} />

                  </Space>

                )},

              ]} />

          </Card>

        </Col>

        <Col xs={24} lg={15}>

          <Card title={selectedLop ? `Sinh viên — ${selectedLop.name}` : 'Sinh viên'} extra={selectedLop && (

            <Space>

              <ImportExcelButton

                onImport={(file) => organizationApi.sinhViens.import(file, { lopId: selectedLop._id })}

                onDone={loadSinhViens}

              />

              <Button type="primary" size="small" icon={<PlusOutlined />} onClick={openCreateSvModal}>Thêm</Button>

            </Space>

          )}>

            <p className="text-xs text-gray-500 mb-2">
              Import Excel SV: cần tối thiểu <strong>Mã SV</strong>/<strong>Mã Số SV</strong> + <strong>Họ tên</strong> + <strong>Email</strong>.
              Hệ thống sẽ import đúng các cột có trong file nếu khớp header (CCCD, địa chỉ, ngân hàng, gia đình...).
              Lớp lấy từ bộ lọc đang chọn; nếu chưa chọn lớp thì dùng cột <strong>Mã lớp</strong> hoặc <strong>Lớp Học</strong>.
            </p>

            <Input prefix={<SearchOutlined />} placeholder="Tìm SV..." className="mb-3" value={search} onChange={(e) => setSearch(e.target.value)} disabled={!selectedLop} />

            <ResponsiveTable rowKey="_id" size="small" loading={loading} dataSource={sinhViens} pagination={{ pageSize: 10 }}

              columns={[

                { title: 'Mã SV', dataIndex: 'maSV', width: 110 },

                { title: 'Họ tên', dataIndex: 'fullName' },

                { title: 'Email', dataIndex: 'email' },

                { title: '', width: 80, render: (_, r) => (

                  <Space>

                    <Button size="small" icon={<EditOutlined />} onClick={() => openEditSvModal(r)} />

                    <Button size="small" danger icon={<DeleteOutlined />} onClick={() => Modal.confirm({ title: 'Xóa SV?', onOk: async () => { await organizationApi.sinhViens.remove(r._id); loadSinhViens(); } })} />

                  </Space>

                )},

              ]} />

          </Card>

        </Col>

      </Row>



      <Modal

        open={lopModal.open}

        title={lopModal.editing ? 'Sửa lớp' : 'Thêm lớp'}

        onCancel={() => setLopModal({ open: false })}

        onOk={confirmSaveLop}

        okText="Lưu"

        keyboard={false}

      >

        <Form form={lopForm} layout="vertical">

          <Form.Item

            name="code"

            label="Mã lớp"

            rules={[

              { required: true, message: 'Vui lòng nhập mã lớp' },

              noWhitespaceOnlyRule,

              lopMaxLengthRule,

              lopCodePatternRule,

              createLopCodeDuplicateRule(allLopCodes, !!lopModal.editing),

            ]}

          >

            <Input

              disabled={!!lopModal.editing}

              maxLength={LOP_FIELD_MAX_LENGTH}

              onPressEnter={handleLopEnterSave}

            />

          </Form.Item>

          <Form.Item

            name="name"

            label="Tên lớp"

            rules={[

              { required: true, message: 'Vui lòng nhập tên lớp' },

              noWhitespaceOnlyRule,

              lopMaxLengthRule,

              lopNamePatternRule,

            ]}

          >

            <Input maxLength={LOP_FIELD_MAX_LENGTH} onPressEnter={handleLopEnterSave} />

          </Form.Item>

          <Form.Item
            name="academicYear"
            label="Niên khóa"
            rules={[noWhitespaceOnlyRule, academicYearRule]}
            normalize={(value) => restrictDigitsInput(value, ACADEMIC_YEAR_LENGTH)}
          >
            <Input
              placeholder="VD: 2022"
              maxLength={ACADEMIC_YEAR_LENGTH}
              inputMode="numeric"
              onPressEnter={handleLopEnterSave}
            />
          </Form.Item>

        </Form>

      </Modal>

      <Modal
        open={svModal.open}
        title={svModal.editing ? 'Sửa sinh viên' : 'Thêm sinh viên'}
        onCancel={() => setSvModal({ open: false })}
        onOk={confirmSaveSv}
        okText="Lưu"
        keyboard={false}
        width={920}
        destroyOnClose
      >
        <Form form={svForm} layout="vertical" initialValues={{ quocTich: 'Việt Nam' }}>
          <Tabs
            items={[
              {
                key: 'basic',
                label: 'Thông tin chung',
                children: (
                  <Row gutter={16}>
                    <Col xs={24} md={8}>
                      <Form.Item
                        name="maSV"
                        label="Mã SV / Mã hồ sơ học vụ"
                        normalize={stripAllWhitespace}
                        rules={[
                          { required: true, message: 'Vui lòng nhập mã SV' },
                          noWhitespaceOnlyRule,
                          svCodeMaxLengthRule,
                          svCodePatternRule,
                          createSvCodeDuplicateRule(allSvCodes, !!svModal.editing),
                        ]}
                      >
                        <Input disabled={!!svModal.editing} maxLength={SV_CODE_MAX_LENGTH} onPressEnter={handleSvEnterSave} />
                      </Form.Item>
                    </Col>
                    <Col xs={24} md={8}>
                      <Form.Item name="maHoSo" label="Mã hồ sơ">
                        <Input maxLength={50} onPressEnter={handleSvEnterSave} />
                      </Form.Item>
                    </Col>
                    <Col xs={24} md={8}>
                      <Form.Item
                        name="fullName"
                        label="Họ và tên"
                        rules={[
                          { required: true, message: 'Vui lòng nhập họ tên' },
                          noWhitespaceOnlyRule,
                          svNameMaxLengthRule,
                          svNamePatternRule,
                        ]}
                      >
                        <Input maxLength={SV_FIELD_MAX_LENGTH} onPressEnter={handleSvEnterSave} />
                      </Form.Item>
                    </Col>
                    <Col xs={24} md={8}>
                      <Form.Item name="gender" label="Giới tính">
                        <Select
                          allowClear
                          options={[
                            { value: 'male', label: 'Nam' },
                            { value: 'female', label: 'Nữ' },
                            { value: 'other', label: 'Khác' },
                          ]}
                        />
                      </Form.Item>
                    </Col>
                    <Col xs={24} md={8}>
                      <Form.Item name="status" label="Trạng thái">
                        <Input maxLength={100} placeholder="VD: Đang học" onPressEnter={handleSvEnterSave} />
                      </Form.Item>
                    </Col>
                    <Col xs={24} md={8}>
                      <Form.Item name="ngayVaoTruong" label="Ngày vào trường">
                        <DatePicker className="w-full" format="DD/MM/YYYY" />
                      </Form.Item>
                    </Col>
                    <Col xs={24} md={8}>
                      <Form.Item name="lopHoc" label="Lớp học">
                        <Input maxLength={100} onPressEnter={handleSvEnterSave} />
                      </Form.Item>
                    </Col>
                    <Col xs={24} md={8}>
                      <Form.Item name="coSo" label="Cơ sở">
                        <Input maxLength={100} onPressEnter={handleSvEnterSave} />
                      </Form.Item>
                    </Col>
                    <Col xs={24} md={8}>
                      <Form.Item name="dienDaoTao" label="Diện đào tạo">
                        <Input maxLength={100} onPressEnter={handleSvEnterSave} />
                      </Form.Item>
                    </Col>
                    <Col xs={24} md={8}>
                      <Form.Item name="loaiHinhDaoTao" label="Loại hình đào tạo">
                        <Input maxLength={100} placeholder="VD: Chính quy" onPressEnter={handleSvEnterSave} />
                      </Form.Item>
                    </Col>
                    <Col xs={24} md={8}>
                      <Form.Item name="nganh" label="Ngành">
                        <Input maxLength={150} onPressEnter={handleSvEnterSave} />
                      </Form.Item>
                    </Col>
                    <Col xs={24} md={8}>
                      <Form.Item name="chuyenNganh" label="Chuyên ngành">
                        <Input maxLength={150} onPressEnter={handleSvEnterSave} />
                      </Form.Item>
                    </Col>
                    <Col xs={24} md={8}>
                      <Form.Item name="khoaHoc" label="Khóa học">
                        <Input maxLength={50} placeholder="VD: K46" onPressEnter={handleSvEnterSave} />
                      </Form.Item>
                    </Col>
                  </Row>
                ),
              },
              {
                key: 'personal',
                label: 'Cá nhân & CCCD',
                children: (
                  <Row gutter={16}>
                    <Col xs={24} md={8}>
                      <Form.Item name="dateOfBirth" label="Ngày sinh">
                        <DatePicker className="w-full" format="DD/MM/YYYY" />
                      </Form.Item>
                    </Col>
                    <Col xs={24} md={8}>
                      <Form.Item name="danToc" label="Dân tộc">
                        <Input maxLength={50} onPressEnter={handleSvEnterSave} />
                      </Form.Item>
                    </Col>
                    <Col xs={24} md={8}>
                      <Form.Item name="tonGiao" label="Tôn giáo">
                        <Input maxLength={50} onPressEnter={handleSvEnterSave} />
                      </Form.Item>
                    </Col>
                    <Col xs={24} md={8}>
                      <Form.Item name="quocTich" label="Quốc tịch">
                        <Input maxLength={50} onPressEnter={handleSvEnterSave} />
                      </Form.Item>
                    </Col>
                    <Col xs={24} md={8}>
                      <Form.Item name="khuVuc" label="Khu vực">
                        <Input maxLength={50} onPressEnter={handleSvEnterSave} />
                      </Form.Item>
                    </Col>
                    <Col xs={24} md={8}>
                      <Form.Item name="soCCCD" label="Số CCCD" normalize={stripAllWhitespace}>
                        <Input maxLength={20} inputMode="numeric" onPressEnter={handleSvEnterSave} />
                      </Form.Item>
                    </Col>
                    <Col xs={24} md={8}>
                      <Form.Item name="ngayCapCCCD" label="Ngày cấp">
                        <DatePicker className="w-full" format="DD/MM/YYYY" />
                      </Form.Item>
                    </Col>
                    <Col xs={24} md={8}>
                      <Form.Item name="noiCapCCCD" label="Nơi cấp">
                        <Input maxLength={150} onPressEnter={handleSvEnterSave} />
                      </Form.Item>
                    </Col>
                    <Col xs={24} md={8}>
                      <Form.Item name="doiTuong" label="Đối tượng">
                        <Input maxLength={100} onPressEnter={handleSvEnterSave} />
                      </Form.Item>
                    </Col>
                    <Col xs={24} md={8}>
                      <Form.Item name="chinhSach" label="Chính sách">
                        <Input maxLength={100} onPressEnter={handleSvEnterSave} />
                      </Form.Item>
                    </Col>
                    <Col xs={24} md={8}>
                      <Form.Item name="ngayVaoDoan" label="Ngày vào Đoàn">
                        <DatePicker className="w-full" format="DD/MM/YYYY" />
                      </Form.Item>
                    </Col>
                    <Col xs={24} md={8}>
                      <Form.Item name="ngayVaoDang" label="Ngày vào Đảng">
                        <DatePicker className="w-full" format="DD/MM/YYYY" />
                      </Form.Item>
                    </Col>
                  </Row>
                ),
              },
              {
                key: 'contact',
                label: 'Liên hệ',
                children: (
                  <Row gutter={16}>
                    <Col xs={24} md={12}>
                      <Form.Item
                        name="email"
                        label="Email"
                        rules={[
                          { required: true, message: 'Vui lòng nhập Email' },
                          noWhitespaceOnlyRule,
                          { type: 'email', message: 'Email không đúng định dạng' },
                          ctutEmailRule,
                          createOrgEmailDuplicateRule(allOrgEmails, svModal.editing?.email),
                        ]}
                      >
                        <Input placeholder="vidu@student.ctuet.edu.vn" onPressEnter={handleSvEnterSave} />
                      </Form.Item>
                    </Col>
                    <Col xs={24} md={12}>
                      <Form.Item
                        name="phone"
                        label="Điện thoại"
                        normalize={normalizePhoneInput}
                        rules={[optionalPhoneRule]}
                      >
                        <Input placeholder="0901234567" maxLength={PHONE_MAX_LENGTH} inputMode="numeric" onPressEnter={handleSvEnterSave} />
                      </Form.Item>
                    </Col>
                    <Col span={24}>
                      <Form.Item name="diaChiLienHe" label="Địa chỉ liên hệ">
                        <Input.TextArea rows={2} maxLength={255} />
                      </Form.Item>
                    </Col>
                    <Col span={24}>
                      <Form.Item name="noiSinh" label="Nơi sinh">
                        <Input.TextArea rows={2} maxLength={255} />
                      </Form.Item>
                    </Col>
                    <Col span={24}>
                      <Form.Item name="diaChiThuongTru" label="Địa chỉ thường trú">
                        <Input.TextArea rows={2} maxLength={255} />
                      </Form.Item>
                    </Col>
                  </Row>
                ),
              },
              {
                key: 'bank',
                label: 'Ngân hàng',
                children: (
                  <Row gutter={16}>
                    <Col xs={24} md={12}>
                      <Form.Item name="tenNganHang" label="Tên ngân hàng">
                        <Input maxLength={100} onPressEnter={handleSvEnterSave} />
                      </Form.Item>
                    </Col>
                    <Col xs={24} md={12}>
                      <Form.Item name="tenChiNhanh" label="Tên chi nhánh">
                        <Input maxLength={150} onPressEnter={handleSvEnterSave} />
                      </Form.Item>
                    </Col>
                    <Col xs={24} md={12}>
                      <Form.Item name="tenChuTaiKhoan" label="Tên chủ tài khoản">
                        <Input maxLength={100} onPressEnter={handleSvEnterSave} />
                      </Form.Item>
                    </Col>
                    <Col xs={24} md={12}>
                      <Form.Item name="soTaiKhoan" label="Số tài khoản" normalize={stripAllWhitespace}>
                        <Input maxLength={50} inputMode="numeric" onPressEnter={handleSvEnterSave} />
                      </Form.Item>
                    </Col>
                  </Row>
                ),
              },
              {
                key: 'family',
                label: 'Gia đình',
                children: (
                  <Row gutter={16}>
                    <Col xs={24} md={12}>
                      <Form.Item name="hoTenCha" label="Họ tên cha">
                        <Input maxLength={100} onPressEnter={handleSvEnterSave} />
                      </Form.Item>
                    </Col>
                    <Col xs={24} md={12}>
                      <Form.Item name="hoTenMe" label="Họ tên mẹ">
                        <Input maxLength={100} onPressEnter={handleSvEnterSave} />
                      </Form.Item>
                    </Col>
                    <Col xs={24} md={8}>
                      <Form.Item
                        name="namSinhCha"
                        label="Năm sinh (cha)"
                        normalize={(v) => restrictDigitsInput(v, 4)}
                      >
                        <Input maxLength={4} inputMode="numeric" placeholder="VD: 1975" onPressEnter={handleSvEnterSave} />
                      </Form.Item>
                    </Col>
                    <Col xs={24} md={8}>
                      <Form.Item name="ngheNgiepCha" label="Nghề nghiệp (cha)">
                        <Input maxLength={100} onPressEnter={handleSvEnterSave} />
                      </Form.Item>
                    </Col>
                    <Col xs={24} md={8}>
                      <Form.Item
                        name="sdtCha"
                        label="SĐT cha"
                        normalize={normalizePhoneInput}
                        rules={[optionalPhoneRule]}
                      >
                        <Input maxLength={PHONE_MAX_LENGTH} inputMode="numeric" onPressEnter={handleSvEnterSave} />
                      </Form.Item>
                    </Col>
                    <Col xs={24} md={8}>
                      <Form.Item
                        name="namSinhMe"
                        label="Năm sinh (mẹ)"
                        normalize={(v) => restrictDigitsInput(v, 4)}
                      >
                        <Input maxLength={4} inputMode="numeric" placeholder="VD: 1978" onPressEnter={handleSvEnterSave} />
                      </Form.Item>
                    </Col>
                    <Col xs={24} md={8}>
                      <Form.Item name="ngheNgiepMe" label="Nghề nghiệp (mẹ)">
                        <Input maxLength={100} onPressEnter={handleSvEnterSave} />
                      </Form.Item>
                    </Col>
                    <Col xs={24} md={8}>
                      <Form.Item
                        name="sdtMe"
                        label="SĐT mẹ"
                        normalize={normalizePhoneInput}
                        rules={[optionalPhoneRule]}
                      >
                        <Input maxLength={PHONE_MAX_LENGTH} inputMode="numeric" onPressEnter={handleSvEnterSave} />
                      </Form.Item>
                    </Col>
                  </Row>
                ),
              },
            ]}
          />
        </Form>
      </Modal>

    </div>

  );

}


