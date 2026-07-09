import { useEffect, useState } from 'react';
import { Modal, Form, Input, Select, Switch } from 'antd';
import { ROLES, USER_ROLE_OPTIONS } from '@/shared/constants/roles';
import { ctutEmailRule, standardEmailRule } from '@/shared/utils/ctutEmail';
import { normalizePhoneInput, optionalPhoneRule, PHONE_MAX_LENGTH } from '@/shared/utils/phoneInput';
import { organizationApi } from '@/features/organization/services/organizationApi';
import type { BoMon, Khoa, Lop } from '@/features/organization/types/organization.types';
import type { UserListItem } from '../types/users.types';

interface UserFormModalProps {
  open: boolean;
  onCancel: () => void;
  onSave: (values: any) => void;
  editingUser: UserListItem | null;
  submitting: boolean;
}

export function UserFormModal({ open, onCancel, onSave, editingUser, submitting }: UserFormModalProps) {
  const [form] = Form.useForm();
  const selectedRole = Form.useWatch('role', form);
  const khoaId = Form.useWatch('khoaId', form);
  const boMonId = Form.useWatch('boMonId', form);
  const [khoas, setKhoas] = useState<Khoa[]>([]);
  const [boMons, setBoMons] = useState<BoMon[]>([]);
  const [lops, setLops] = useState<Lop[]>([]);

  useEffect(() => {
    if (open) organizationApi.khoas.all().then((r) => setKhoas(r.data.data));
  }, [open]);

  useEffect(() => {
    if (!khoaId) { setBoMons([]); return; }
    organizationApi.boMons.list({ khoaId, limit: 200 }).then((r) => setBoMons(r.data.data));
  }, [khoaId]);

  useEffect(() => {
    if (!boMonId) { setLops([]); return; }
    organizationApi.lops.list({ boMonId, limit: 200 }).then((r) => setLops(r.data.data));
  }, [boMonId]);

  useEffect(() => {
    if (open) {
      if (editingUser) {
        form.setFieldsValue({
          fullName: editingUser.fullName,
          email: editingUser.email,
          role: editingUser.role,
          department: editingUser.department || '',
          faculty: editingUser.faculty || '',
          khoaId: editingUser.khoaId,
          boMonId: editingUser.boMonId,
          lopId: editingUser.lopId,
          studentId: editingUser.studentId || '',
          phone: editingUser.phone || '',
          isActive: editingUser.isActive,
        });
      } else {
        form.resetFields();
        form.setFieldsValue({ isActive: true, role: ROLES.STUDENT });
      }
    }
  }, [open, editingUser, form]);

  const handleSubmit = () => {
    form
      .validateFields()
      .then((values) => {
        onSave(values);
      })
      .catch((info) => {
        console.log('Validate Failed:', info);
      });
  };

  const isStudent = selectedRole === ROLES.STUDENT;
  const emailRules = [
    { required: true, message: 'Vui lòng nhập Email' },
    { type: 'email' as const, message: 'Email không đúng định dạng' },
    isStudent ? ctutEmailRule : standardEmailRule,
  ];

  return (
    <Modal
      open={open}
      title={
        <span className="text-base font-extrabold text-slate-800 dark:text-slate-100 uppercase tracking-wide">
          {editingUser ? 'Cập nhật tài khoản' : 'Thêm tài khoản mới'}
        </span>
      }
      okText={editingUser ? 'Cập nhật' : 'Thêm mới'}
      cancelText="Hủy bỏ"
      onCancel={onCancel}
      onOk={handleSubmit}
      confirmLoading={submitting}
      destroyOnClose
      okButtonProps={{ className: 'bg-blue-600 font-bold' }}
      cancelButtonProps={{ className: 'font-semibold' }}
      className="dark:bg-slate-900"
      width={520}
    >
      <Form
        form={form}
        layout="vertical"
        name="userForm"
        className="pt-4"
        initialValues={{ isActive: true, role: ROLES.STUDENT }}
      >
        <Form.Item
          name="fullName"
          label={<span className="text-slate-600 dark:text-slate-300 font-bold text-xs">Họ và tên</span>}
          rules={[{ required: true, message: 'Vui lòng nhập họ và tên' }]}
        >
          <Input 
            placeholder="Ví dụ: Nguyễn Văn A" 
            className="h-10 rounded-lg dark:bg-slate-800 dark:border-slate-700 dark:text-white"
          />
        </Form.Item>

        <Form.Item
          name="email"
          label={<span className="text-slate-600 dark:text-slate-300 font-bold text-xs">Địa chỉ Email</span>}
          rules={emailRules}
        >
          <Input 
            placeholder={isStudent ? 'vidu@student.ctuet.edu.vn' : 'vidu@gmail.com'} 
            disabled={!!editingUser}
            className="h-10 rounded-lg dark:bg-slate-800 dark:border-slate-700 dark:text-white"
          />
        </Form.Item>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Form.Item
            name="role"
            label={<span className="text-slate-600 dark:text-slate-300 font-bold text-xs">Vai trò hệ thống</span>}
            rules={[{ required: true, message: 'Vui lòng chọn vai trò' }]}
          >
            <Select 
              placeholder="Chọn vai trò" 
              className="h-10 rounded-lg"
              options={USER_ROLE_OPTIONS}
            />
          </Form.Item>

          <Form.Item
            name="phone"
            label={<span className="text-slate-600 dark:text-slate-300 font-bold text-xs">Số điện thoại</span>}
            normalize={normalizePhoneInput}
            rules={[optionalPhoneRule]}
          >
            <Input 
              placeholder="0901234567"
              maxLength={PHONE_MAX_LENGTH}
              inputMode="numeric"
              className="h-10 rounded-lg dark:bg-slate-800 dark:border-slate-700 dark:text-white"
            />
          </Form.Item>
        </div>

        {isStudent && (
          <Form.Item
            name="studentId"
            label={<span className="text-slate-600 dark:text-slate-300 font-bold text-xs">Mã sinh viên</span>}
            rules={[{ required: isStudent, message: 'Vui lòng nhập mã sinh viên' }]}
          >
            <Input 
              placeholder="Ví dụ: SV20260001" 
              className="h-10 rounded-lg dark:bg-slate-800 dark:border-slate-700 dark:text-white"
            />
          </Form.Item>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Form.Item name="khoaId" label={<span className="text-slate-600 dark:text-slate-300 font-bold text-xs">Khoa</span>}>
            <Select allowClear placeholder="Chọn khoa" options={khoas.map((k) => ({ value: k._id, label: k.name }))}
              onChange={() => { form.setFieldValue('boMonId', undefined); form.setFieldValue('lopId', undefined); }} />
          </Form.Item>
          <Form.Item name="boMonId" label={<span className="text-slate-600 dark:text-slate-300 font-bold text-xs">Bộ môn</span>}>
            <Select allowClear placeholder="Chọn bộ môn" disabled={!khoaId} options={boMons.map((b) => ({ value: b._id, label: b.name }))}
              onChange={() => form.setFieldValue('lopId', undefined)} />
          </Form.Item>
        </div>
        {isStudent && (
          <Form.Item name="lopId" label={<span className="text-slate-600 dark:text-slate-300 font-bold text-xs">Lớp</span>}>
            <Select allowClear placeholder="Chọn lớp" disabled={!boMonId} options={lops.map((l) => ({ value: l._id, label: l.name }))} />
          </Form.Item>
        )}

        <Form.Item
          name="isActive"
          label={<span className="text-slate-600 dark:text-slate-300 font-bold text-xs">Trạng thái hoạt động</span>}
          valuePropName="checked"
          className="mb-0"
        >
          <Switch checkedChildren="Hoạt động" unCheckedChildren="Bị khóa" className="bg-slate-300 dark:bg-slate-700" />
        </Form.Item>
      </Form>
    </Modal>
  );
}
