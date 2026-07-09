import { useCallback, useEffect, useState, type KeyboardEvent } from 'react';
import { Card, Button, Input, Space, Modal, Form, message, Row, Col } from 'antd';
import { ResponsiveTable } from '@/shared/components/ui/ResponsiveTable';
import { PlusOutlined, EditOutlined, DeleteOutlined, SearchOutlined } from '@ant-design/icons';
import { PageHeader } from '@/shared/components/ui/PageHeader';
import { getApiErrorMessage } from '@/shared/utils/getApiErrorMessage';
import { noWhitespaceOnlyRule } from '@/shared/utils/formInput';
import { khoaCodePatternRule, khoaNamePatternRule, createKhoaCodeDuplicateRule, KHOA_CODE_MAX_LENGTH, KHOA_FIELD_MAX_LENGTH, khoaCodeMaxLengthRule, khoaMaxLengthRule } from '../constants/khoaValidation';
import { organizationApi } from '../services/organizationApi';
import { ImportExcelButton } from '../components/ImportExcelButton';
import type { BoMon, Khoa } from '../types/organization.types';

export function KhoaBoMonPage() {
  const [khoas, setKhoas] = useState<Khoa[]>([]);
  const [boMons, setBoMons] = useState<BoMon[]>([]);
  const [selectedKhoa, setSelectedKhoa] = useState<Khoa | null>(null);
  const [loadingKhoa, setLoadingKhoa] = useState(false);
  const [loadingBoMon, setLoadingBoMon] = useState(false);
  const [khoaModal, setKhoaModal] = useState<{ open: boolean; editing?: Khoa }>({ open: false });
  const [boMonModal, setBoMonModal] = useState<{ open: boolean; editing?: BoMon }>({ open: false });
  const [khoaForm] = Form.useForm();
  const [boMonForm] = Form.useForm();
  const [searchKhoa, setSearchKhoa] = useState('');
  const [searchBoMon, setSearchBoMon] = useState('');
  const [allKhoaCodes, setAllKhoaCodes] = useState<string[]>([]);
  const trimmedSearchKhoa = searchKhoa.trim();

  const loadKhoas = useCallback(async () => {
    setLoadingKhoa(true);
    try {
      const res = await organizationApi.khoas.list({ search: trimmedSearchKhoa || undefined, limit: 200 });
      setKhoas(res.data.data);
    } finally {
      setLoadingKhoa(false);
    }
  }, [trimmedSearchKhoa]);

  const loadBoMons = useCallback(async () => {
    if (!selectedKhoa) { setBoMons([]); return; }
    setLoadingBoMon(true);
    try {
      const res = await organizationApi.boMons.list({
        khoaId: selectedKhoa._id,
        search: searchBoMon || undefined,
        limit: 200,
      });
      setBoMons(res.data.data);
    } finally {
      setLoadingBoMon(false);
    }
  }, [selectedKhoa, searchBoMon]);

  useEffect(() => { loadKhoas(); }, [loadKhoas]);
  useEffect(() => { loadBoMons(); }, [loadBoMons]);

  const loadAllKhoaCodes = useCallback(async () => {
    const res = await organizationApi.khoas.list({ limit: 500, isActive: 'all' });
    setAllKhoaCodes(res.data.data.map((k) => k.code.toUpperCase()));
  }, []);

  const openCreateKhoaModal = () => {
    khoaForm.resetFields();
    void loadAllKhoaCodes();
    setKhoaModal({ open: true });
  };

  const handleSaveKhoa = async (values: { code: string; name: string; description?: string }) => {
    try {
      const payload = {
        ...values,
        code: String(values.code).trim().toUpperCase(),
        name: String(values.name).trim(),
      };
      if (khoaModal.editing) {
        await organizationApi.khoas.update(khoaModal.editing._id, payload);
        message.success('Cập nhật khoa thành công');
      } else {
        await organizationApi.khoas.create(payload);
        message.success('Thêm khoa thành công');
      }
      setKhoaModal({ open: false });
      loadKhoas();
    } catch (err) {
      if ((err as { errorFields?: unknown }).errorFields) {
        throw err;
      }
      message.error(getApiErrorMessage(err, 'Không thể lưu thông tin khoa'));
      throw err;
    }
  };

  const confirmSaveKhoa = () =>
    khoaForm
      .validateFields()
      .then(handleSaveKhoa)
      .catch((err) => Promise.reject(err));

  const handleKhoaEnterSave = (event: KeyboardEvent<HTMLInputElement>) => {
    event.preventDefault();
    void confirmSaveKhoa();
  };

  const handleSaveBoMon = async (values: { code: string; name: string; description?: string }) => {
    if (!selectedKhoa) return;
    try {
      const payload = { ...values, khoaId: selectedKhoa._id };
      if (boMonModal.editing) {
        await organizationApi.boMons.update(boMonModal.editing._id, payload);
        message.success('Cập nhật bộ môn thành công');
      } else {
        await organizationApi.boMons.create(payload);
        message.success('Thêm bộ môn thành công');
      }
      setBoMonModal({ open: false });
      loadBoMons();
    } catch (err) {
      if ((err as { errorFields?: unknown }).errorFields) {
        throw err;
      }
      message.error(getApiErrorMessage(err, 'Không thể lưu thông tin bộ môn'));
      throw err;
    }
  };

  const confirmSaveBoMon = () =>
    boMonForm
      .validateFields()
      .then(handleSaveBoMon)
      .catch((err) => Promise.reject(err));

  const handleBoMonEnterSave = (event: KeyboardEvent<HTMLInputElement>) => {
    event.preventDefault();
    void confirmSaveBoMon();
  };

  return (
    <div>
      <PageHeader title="Quản lý Khoa & Bộ môn" subtitle="Cơ cấu tổ chức theo khoa và bộ môn" />
      <Row gutter={16}>
        <Col xs={24} lg={11}>
          <Card
            title="Danh sách Khoa"
            extra={
              <Space>
                <ImportExcelButton onImport={organizationApi.khoas.import} onDone={loadKhoas} />
                <Button type="primary" icon={<PlusOutlined />} onClick={openCreateKhoaModal}>
                  Thêm
                </Button>
              </Space>
            }
          >
            <p className="text-xs text-gray-500 mb-3">
              Import Excel: dòng 1 là tiêu đề cột — <strong>Mã/Mã khoa</strong> và <strong>Tên/Tên khoa</strong> (có thể có dòng tiêu đề phía trên).
            </p>
            <Input
              prefix={<SearchOutlined />}
              placeholder="Tìm khoa..."
              className="mb-3"
              value={searchKhoa}
              onChange={(e) => setSearchKhoa(e.target.value)}
              onBlur={() => setSearchKhoa((s) => s.trim())}
              allowClear
            />
            <ResponsiveTable
              rowKey="_id"
              size="small"
              loading={loadingKhoa}
              dataSource={khoas}
              pagination={false}
              rowSelection={{
                type: 'radio',
                selectedRowKeys: selectedKhoa ? [selectedKhoa._id] : [],
                onChange: (_, rows) => setSelectedKhoa(rows[0] ?? null),
              }}
              columns={[
                { title: 'Mã', dataIndex: 'code', width: 80 },
                { title: 'Tên khoa', dataIndex: 'name' },
                {
                  title: '',
                  width: 90,
                  render: (_, r) => (
                    <Space>
                      <Button size="small" icon={<EditOutlined />} onClick={() => { khoaForm.setFieldsValue(r); setKhoaModal({ open: true, editing: r }); }} />
                      <Button size="small" danger icon={<DeleteOutlined />} onClick={() => Modal.confirm({
                        title: 'Xóa khoa?',
                        content: 'Chỉ xóa được khi khoa chưa có bộ môn.',
                        okText: 'Xóa',
                        okButtonProps: { danger: true },
                        onOk: async () => {
                          try {
                            await organizationApi.khoas.remove(r._id);
                            message.success('Đã xóa khoa');
                            if (selectedKhoa?._id === r._id) setSelectedKhoa(null);
                            loadKhoas();
                          } catch (err) {
                            message.info(getApiErrorMessage(err, 'Không thể xóa khoa'));
                          }
                        },
                      })} />
                    </Space>
                  ),
                },
              ]}
            />
          </Card>
        </Col>
        <Col xs={24} lg={13}>
          <Card
            title={selectedKhoa ? `Bộ môn — ${selectedKhoa.name}` : 'Bộ môn (chọn khoa)'}
            extra={selectedKhoa && (
              <Space>
                <ImportExcelButton
                  onImport={(file) => organizationApi.boMons.import(file, { khoaId: selectedKhoa._id })}
                  onDone={loadBoMons}
                />
                <Button type="primary" icon={<PlusOutlined />} onClick={() => { boMonForm.resetFields(); setBoMonModal({ open: true }); }}>
                  Thêm
                </Button>
              </Space>
            )}
          >
            <Input
              prefix={<SearchOutlined />}
              placeholder="Tìm bộ môn..."
              className="mb-3"
              value={searchBoMon}
              onChange={(e) => setSearchBoMon(e.target.value)}
              allowClear
              disabled={!selectedKhoa}
            />
            <p className="text-xs text-gray-500 mb-2">
              Import bộ môn: cần cột <strong>Mã bộ môn</strong> + <strong>Tên bộ môn</strong>. Khoa lấy từ dòng đang chọn bên trái.
            </p>
            <ResponsiveTable
              rowKey="_id"
              size="small"
              loading={loadingBoMon}
              dataSource={boMons}
              pagination={false}
              locale={{ emptyText: selectedKhoa ? 'Chưa có bộ môn' : 'Chọn khoa bên trái' }}
              columns={[
                { title: 'Mã', dataIndex: 'code', width: 80 },
                { title: 'Tên bộ môn', dataIndex: 'name' },
                {
                  title: '',
                  width: 90,
                  render: (_, r) => (
                    <Space>
                      <Button size="small" icon={<EditOutlined />} onClick={() => { boMonForm.setFieldsValue(r); setBoMonModal({ open: true, editing: r }); }} />
                      <Button size="small" danger icon={<DeleteOutlined />} onClick={() => Modal.confirm({
                        title: 'Xóa bộ môn?',
                        content: 'Chỉ xóa được khi bộ môn chưa có lớp hoặc giảng viên.',
                        okText: 'Xóa',
                        okButtonProps: { danger: true },
                        onOk: async () => {
                          try {
                            await organizationApi.boMons.remove(r._id);
                            message.success('Đã xóa bộ môn');
                            loadBoMons();
                          } catch (err) {
                            message.info(getApiErrorMessage(err, 'Không thể xóa bộ môn'));
                          }
                        },
                      })} />
                    </Space>
                  ),
                },
              ]}
            />
          </Card>
        </Col>
      </Row>

      <Modal
        open={khoaModal.open}
        title={khoaModal.editing ? 'Sửa khoa' : 'Thêm khoa'}
        onCancel={() => setKhoaModal({ open: false })}
        onOk={confirmSaveKhoa}
        okText="Lưu"
        keyboard={false}
      >
        <Form form={khoaForm} layout="vertical">
          <Form.Item
            name="code"
            label="Mã khoa"
            rules={[
              { required: true, message: 'Vui lòng nhập mã khoa' },
              noWhitespaceOnlyRule,
              khoaCodeMaxLengthRule,
              khoaCodePatternRule,
              createKhoaCodeDuplicateRule(allKhoaCodes, !!khoaModal.editing),
            ]}
          >
            <Input
              disabled={!!khoaModal.editing}
              maxLength={KHOA_CODE_MAX_LENGTH}
              onPressEnter={handleKhoaEnterSave}
            />
          </Form.Item>
          <Form.Item
            name="name"
            label="Tên khoa"
            rules={[
              { required: true, message: 'Vui lòng nhập tên khoa' },
              noWhitespaceOnlyRule,
              khoaMaxLengthRule,
              khoaNamePatternRule,
            ]}
          >
            <Input maxLength={KHOA_FIELD_MAX_LENGTH} onPressEnter={handleKhoaEnterSave} />
          </Form.Item>
          <Form.Item name="description" label="Mô tả"><Input.TextArea rows={2} /></Form.Item>
        </Form>
      </Modal>

      <Modal
        open={boMonModal.open}
        title={boMonModal.editing ? 'Sửa bộ môn' : 'Thêm bộ môn'}
        onCancel={() => setBoMonModal({ open: false })}
        onOk={confirmSaveBoMon}
        okText="Lưu"
        keyboard={false}
      >
        <Form form={boMonForm} layout="vertical">
          <Form.Item name="code" label="Mã bộ môn" rules={[{ required: true }]}>
            <Input disabled={!!boMonModal.editing} onPressEnter={handleBoMonEnterSave} />
          </Form.Item>
          <Form.Item name="name" label="Tên bộ môn" rules={[{ required: true }]}>
            <Input onPressEnter={handleBoMonEnterSave} />
          </Form.Item>
          <Form.Item name="description" label="Mô tả"><Input.TextArea rows={2} /></Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
