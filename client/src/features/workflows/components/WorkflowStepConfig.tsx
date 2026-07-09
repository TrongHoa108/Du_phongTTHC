import { useCallback, useEffect, useState } from 'react';

import { Button, Card, Select, Space, message, Input } from 'antd';

import { PlusOutlined, DeleteOutlined, ArrowUpOutlined, ArrowDownOutlined, SaveOutlined } from '@ant-design/icons';

import { workflowsApi } from '../services/workflowsApi';

import type { ApproverRoleOption, WorkflowStep } from '../types/workflows.types';

export function WorkflowStepConfig() {
  const [steps, setSteps] = useState<WorkflowStep[]>([]);
  const [roleOptions, setRoleOptions] = useState<ApproverRoleOption[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const loadConfig = useCallback(async () => {
    setLoading(true);
    try {
      const [rolesRes, configRes] = await Promise.all([
        workflowsApi.getApproverRoles(),
        workflowsApi.getDefaultConfig(),
      ]);
      setRoleOptions(rolesRes.data.data);
      setSteps(configRes.data.data.steps || []);
    } catch {
      message.error('Không thể tải cấu hình quy trình');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadConfig();
  }, [loadConfig]);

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
        action: 'approve',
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
      await workflowsApi.updateDefaultConfig(steps);
      message.success('Đã lưu quy trình mặc định');
      await loadConfig();
    } catch (error: unknown) {
      const err = error as { response?: { data?: { message?: string } } };
      message.error(err.response?.data?.message || 'Lưu quy trình thất bại');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card
      title="Cấu hình quy trình mặc định"
      loading={loading}
      className="mb-6"
      extra={
        <Space>
          <Button icon={<PlusOutlined />} onClick={addStep}>
            Thêm bước
          </Button>
          <Button type="primary" icon={<SaveOutlined />} loading={saving} onClick={handleSave}>
            Lưu quy trình
          </Button>
        </Space>
      }
    >
      <p className="text-slate-500 text-sm mb-4">
        Thiết lập các bước duyệt/ký mặc định cho hồ sơ trong hệ thống.
      </p>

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
