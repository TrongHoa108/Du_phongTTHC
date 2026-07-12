// [ADMIN-PORTAL] Cấu hình quy trình theo biểu mẫu
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Alert, Button, Card, Select, Space, message, Input, Tag } from 'antd';
import {
  PlusOutlined,
  DeleteOutlined,
  ArrowUpOutlined,
  ArrowDownOutlined,
  SaveOutlined,
} from '@ant-design/icons';
import { DEFAULT_WORKFLOW_KEY, workflowsApi } from '../services/workflowsApi';
import type { ApproverRoleOption, FormWorkflowOption, WorkflowStep } from '../types/workflows.types';

export function WorkflowStepConfig() {
  const [searchParams] = useSearchParams();
  const requestedFormId = searchParams.get('formId');
  const requestedFormType = searchParams.get('formType');

  const [selectedKey, setSelectedKey] = useState<string>(DEFAULT_WORKFLOW_KEY);
  const [formOptions, setFormOptions] = useState<FormWorkflowOption[]>([]);
  const [steps, setSteps] = useState<WorkflowStep[]>([]);
  const [roleOptions, setRoleOptions] = useState<ApproverRoleOption[]>([]);
  const [isUsingDefault, setIsUsingDefault] = useState(false);
  const [selectedFormName, setSelectedFormName] = useState('');
  const [selectedFormType, setSelectedFormType] = useState<'word' | 'manual' | null>(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const loadFormList = useCallback(async () => {
    const res = await workflowsApi.listFormConfigs();
    setFormOptions(res.data.data);
  }, []);

  const requestedTarget = useMemo(
    () =>
      formOptions.find(
        (item) =>
          item.formId === requestedFormId &&
          (!requestedFormType || item.formType === requestedFormType),
      ),
    [formOptions, requestedFormId, requestedFormType],
  );

  const loadConfig = useCallback(
    async (key: string) => {
      setLoading(true);
      try {
        const rolesRes = await workflowsApi.getApproverRoles();
        setRoleOptions(rolesRes.data.data);

        if (key === DEFAULT_WORKFLOW_KEY) {
          const configRes = await workflowsApi.getDefaultConfig();
          setSteps(configRes.data.data.steps || []);
          setIsUsingDefault(false);
          setSelectedFormName('');
          setSelectedFormType(null);
        } else {
          const target = formOptions.find((item) => item.formId === key);
          if (!target) throw new Error('Không tìm thấy biểu mẫu');

          const configRes = await workflowsApi.getFormConfig(target.formType, target.formId);
          const data = configRes.data.data;
          setSteps(data.workflow?.steps || []);
          setIsUsingDefault(data.isUsingDefault);
          setSelectedFormName(data.formName);
          setSelectedFormType(data.formType);
        }
      } catch {
        message.error('Không thể tải cấu hình quy trình');
      } finally {
        setLoading(false);
      }
    },
    [formOptions],
  );

  useEffect(() => {
    loadFormList().catch(() => message.error('Không thể tải danh sách biểu mẫu'));
  }, [loadFormList]);

  useEffect(() => {
    if (requestedTarget && selectedKey !== requestedTarget.formId) {
      setSelectedKey(requestedTarget.formId);
    }
  }, [requestedTarget, selectedKey]);

  useEffect(() => {
    if (selectedKey !== DEFAULT_WORKFLOW_KEY && formOptions.length === 0) return;
    void loadConfig(selectedKey);
  }, [selectedKey, loadConfig, formOptions.length]);

  const updateStep = (index: number, patch: Partial<WorkflowStep>) => {
    setSteps((prev) =>
      prev.map((step, i) => {
        if (i !== index) return step;
        const next = { ...step, ...patch };
        if (patch.role) {
          const label = roleOptions.find((r) => r.value === patch.role)?.label;
          if (label) next.stepName = label;
        }
        return next;
      }),
    );
  };

  const moveStep = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= steps.length) return;
    setSteps((prev) => {
      const copy = [...prev];
      [copy[index], copy[target]] = [copy[target], copy[index]];
      return copy.map((step, i) => ({ ...step, stepOrder: i + 1 }));
    });
  };

  const addStep = () => {
    const firstRole = roleOptions[0];
    if (!firstRole) return;
    setSteps((prev) => [
      ...prev,
      {
        stepOrder: prev.length + 1,
        stepName: firstRole.label,
        role: firstRole.value,
        isRequired: true,
      },
    ]);
  };

  const removeStep = (index: number) => {
    setSteps((prev) =>
      prev.filter((_, i) => i !== index).map((step, i) => ({ ...step, stepOrder: i + 1 })),
    );
  };

  const handleSave = async () => {
    if (steps.length === 0) {
      message.warning('Cần ít nhất một bước trong quy trình');
      return;
    }
    setSaving(true);
    try {
      if (selectedKey === DEFAULT_WORKFLOW_KEY) {
        await workflowsApi.updateDefaultConfig(steps);
        message.success('Đã lưu quy trình mặc định');
      } else {
        const target = formOptions.find((item) => item.formId === selectedKey);
        if (!target) throw new Error('Không tìm thấy biểu mẫu');
        await workflowsApi.updateFormConfig(target.formType, target.formId, steps);
        message.success(`Đã lưu quy trình cho biểu mẫu "${selectedFormName}"`);
        await loadFormList();
      }
      await loadConfig(selectedKey);
    } catch (error: unknown) {
      const err = error as { response?: { data?: { message?: string } } };
      message.error(err.response?.data?.message || 'Lưu quy trình thất bại');
    } finally {
      setSaving(false);
    }
  };

  const selectOptions = [
    {
      value: DEFAULT_WORKFLOW_KEY,
      label: 'Quy trình mặc định (biểu mẫu chưa cấu hình riêng)',
    },
    ...formOptions.map((f) => ({
      value: f.formId,
      label: (
        <span>
          {f.formType === 'word' ? '[Word] ' : '[Manual] '}
          {f.formName}
          {f.hasCustomWorkflow ? (
            <Tag color="green" className="ml-2">
              {f.stepsCount} bước
            </Tag>
          ) : (
            <Tag className="ml-2">dùng mặc định</Tag>
          )}
        </span>
      ),
      searchLabel: `${f.formName} ${f.formType}`,
    })),
  ];

  return (
    <Card
      title="Cấu hình quy trình theo biểu mẫu"
      loading={loading}
      className="mb-6"
      extra={
        <Space>
          <Button icon={<PlusOutlined />} onClick={addStep}>
            Thêm bước
          </Button>
          <Button type="primary" icon={<SaveOutlined />} loading={saving} onClick={() => void handleSave()}>
            Lưu quy trình
          </Button>
        </Space>
      }
    >
      <div className="mb-4">
        <label className="block text-xs font-bold text-slate-600 mb-2 uppercase tracking-wide">
          Chọn biểu mẫu
        </label>
        <Select
          className="w-full max-w-xl"
          value={selectedKey}
          options={selectOptions}
          onChange={setSelectedKey}
          placeholder="Chọn biểu mẫu để cấu hình quy trình"
          showSearch
          filterOption={(input, option) => {
            if (option?.value === DEFAULT_WORKFLOW_KEY) {
              return 'mặc định'.includes(input.toLowerCase());
            }
            const searchLabel = (option as { searchLabel?: string })?.searchLabel || '';
            return searchLabel.toLowerCase().includes(input.toLowerCase());
          }}
        />
      </div>

      {selectedKey !== DEFAULT_WORKFLOW_KEY && isUsingDefault && (
        <Alert
          type="info"
          showIcon
          className="mb-4"
          message={`Biểu mẫu "${selectedFormName}" đang dùng quy trình mặc định`}
          description="Chỉnh sửa các bước bên dưới và bấm Lưu để tạo quy trình riêng cho biểu mẫu này."
        />
      )}
      {selectedKey !== DEFAULT_WORKFLOW_KEY && selectedFormType && (
        <Alert
          type="success"
          showIcon
          className="mb-4"
          message={`Đang cấu hình cho ${selectedFormType === 'word' ? 'mẫu Word' : 'biểu mẫu nhập tay'}`}
        />
      )}

      <p className="text-slate-500 text-sm mb-4">
        Admin chỉ cấu hình vai trò và thứ tự bước. Khi xử lý hồ sơ, tài khoản nội bộ tự chọn hình
        thức <strong>Duyệt</strong> hoặc <strong>Ký số</strong>. Mỗi biểu mẫu có thể có quy trình
        riêng (hoặc dùng mặc định nếu chưa cấu hình).
      </p>

      <div className="flex items-center gap-3 p-3 mb-4 border border-dashed border-blue-300 rounded-lg bg-blue-50">
        <span className="font-bold text-blue-600 w-8">#0</span>
        <span className="font-medium text-slate-700">Sinh viên — soạn và gửi đơn</span>
        <span className="text-slate-400 text-sm">(bước khởi tạo, không cấu hình)</span>
      </div>

      <Space direction="vertical" size="middle" className="w-full">
        {steps.map((step, index) => (
          <div
            key={`${step.role}-${index}`}
            className="flex flex-wrap items-center gap-3 p-3 border border-slate-200 rounded-lg bg-slate-50"
          >
            <span className="font-bold text-slate-600 w-8">#{index + 1}</span>
            <Select
              className="min-w-[220px]"
              value={step.role}
              options={roleOptions.map((r) => ({ value: r.value, label: r.label }))}
              onChange={(role) => updateStep(index, { role })}
            />
            <Input
              className="min-w-[200px] flex-1"
              value={step.stepName}
              placeholder="Tên bước"
              onChange={(e) => updateStep(index, { stepName: e.target.value })}
            />
            <Space>
              <Button size="small" icon={<ArrowUpOutlined />} onClick={() => moveStep(index, -1)} />
              <Button size="small" icon={<ArrowDownOutlined />} onClick={() => moveStep(index, 1)} />
              <Button
                size="small"
                danger
                icon={<DeleteOutlined />}
                onClick={() => removeStep(index)}
                disabled={steps.length <= 1}
              />
            </Space>
          </div>
        ))}
      </Space>
    </Card>
  );
}
