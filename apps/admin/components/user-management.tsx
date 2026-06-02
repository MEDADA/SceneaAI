"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ProCard, ProTable, type ProColumns } from "@ant-design/pro-components";
import { Button, Form, Input, InputNumber, Modal, Space, Tag, Typography, message } from "antd";
import { AdminShell } from "@/components/admin-shell";

export type AdminUserRow = {
  id: string;
  email: string | null;
  name: string | null;
  role: string;
  credits: number;
  taskCount: number;
  projectCount: number;
  assetCount: number;
  transactionCount: number;
  auditLogCount: number;
  createdAt: string;
  updatedAt: string;
};

type AdjustmentForm = { amount: number; reason: string };

export function UserManagement({ users }: { users: AdminUserRow[] }) {
  const router = useRouter();
  const [activeUser, setActiveUser] = useState<AdminUserRow | null>(null);
  const [saving, setSaving] = useState(false);
  const [form] = Form.useForm<AdjustmentForm>();

  async function submitAdjustment() {
    if (!activeUser) return;
    const values = await form.validateFields();
    setSaving(true);
    const response = await fetch("/api/credits/adjust", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId: activeUser.id, ...values }),
    });
    const data = await response.json().catch(() => ({}));
    setSaving(false);

    if (!response.ok || !data.ok) {
      message.error(data.error || "积分调整失败");
      return;
    }

    message.success(`积分已调整，当前余额 ${data.user.credits}`);
    setActiveUser(null);
    form.resetFields();
    router.refresh();
  }

  const columns: ProColumns<AdminUserRow>[] = [
    {
      title: "用户",
      dataIndex: "name",
      width: 240,
      render: (_, row) => (
        <Space direction="vertical" size={2}>
          <Typography.Text strong>{row.name || row.email || row.id}</Typography.Text>
          <Typography.Text type="secondary" className="admin-table-subtext">{row.email || row.id}</Typography.Text>
        </Space>
      ),
    },
    { title: "角色", dataIndex: "role", width: 100, render: (_, row) => <Tag color={row.role === "ADMIN" ? "purple" : "default"}>{row.role}</Tag> },
    { title: "积分余额", dataIndex: "credits", width: 120, sorter: (a, b) => a.credits - b.credits, render: (_, row) => <Typography.Text strong>{row.credits}</Typography.Text> },
    { title: "任务", dataIndex: "taskCount", width: 90, search: false },
    { title: "项目", dataIndex: "projectCount", width: 90, search: false },
    { title: "素材", dataIndex: "assetCount", width: 90, search: false },
    { title: "流水", dataIndex: "transactionCount", width: 90, search: false },
    { title: "审计记录", dataIndex: "auditLogCount", width: 100, search: false },
    { title: "更新时间", dataIndex: "updatedAt", width: 180, search: false, render: (_, row) => new Date(row.updatedAt).toLocaleString("zh-CN") },
    {
      title: "操作",
      valueType: "option",
      width: 120,
      render: (_, row) => [
        <Button key="adjust" type="link" onClick={() => { setActiveUser(row); form.resetFields(); }}>
          调整积分
        </Button>,
      ],
    },
  ];

  return (
    <AdminShell title="用户管理" description="查询用户余额和创作数据，人工调整积分时必须填写原因并写入审计日志。">
      <ProCard className="admin-management-card" bordered={false}>
        <ProTable<AdminUserRow>
          rowKey="id"
          columns={columns}
          dataSource={users}
          search={{ labelWidth: "auto" }}
          pagination={{ pageSize: 12, showSizeChanger: true }}
          scroll={{ x: 1200 }}
          toolbar={{ title: "用户与余额" }}
        />
      </ProCard>

      <Modal
        title={`调整积分 · ${activeUser?.name || activeUser?.email || ""}`}
        open={Boolean(activeUser)}
        okText="确认调整"
        cancelText="取消"
        confirmLoading={saving}
        onCancel={() => setActiveUser(null)}
        onOk={submitAdjustment}
      >
        <Form form={form} layout="vertical">
          <Typography.Paragraph type="secondary">当前余额：{activeUser?.credits ?? "-"}</Typography.Paragraph>
          <Form.Item name="amount" label="积分变动" rules={[{ required: true, message: "请输入积分变动" }]}>
            <InputNumber className="admin-full-input" min={-100000} max={100000} precision={0} placeholder="增加填正数，扣减填负数" />
          </Form.Item>
          <Form.Item name="reason" label="操作原因" rules={[{ required: true, min: 4, message: "请填写至少 4 个字的原因" }]}>
            <Input.TextArea rows={3} placeholder="例如：补偿图片生成异常扣费" />
          </Form.Item>
        </Form>
      </Modal>
    </AdminShell>
  );
}
