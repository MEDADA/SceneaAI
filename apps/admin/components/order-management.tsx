"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ProCard, ProTable, type ProColumns } from "@ant-design/pro-components";
import { Button, Descriptions, Drawer, Form, Input, Modal, Space, Tag, Typography, message } from "antd";
import { AdminShell } from "@/components/admin-shell";

export type AdminOrderRow = {
  id: string;
  userId: string;
  userName: string;
  userEmail: string | null;
  userCredits: number;
  packageId: string;
  packageName: string;
  status: string;
  paymentProvider: string;
  externalPaymentId: string | null;
  amountCents: number;
  currency: string;
  baseCredits: number;
  bonusCredits: number;
  totalCredits: number;
  transactionCount: number;
  paidAt: string | null;
  fulfilledAt: string | null;
  cancelledAt: string | null;
  expiresAt: string;
  expiredAt: string | null;
  createdAt: string;
  updatedAt: string;
};

const statusMeta: Record<string, { label: string; color: string }> = {
  PENDING: { label: "待支付", color: "warning" },
  PAID: { label: "已支付", color: "processing" },
  FULFILLED: { label: "已到账", color: "success" },
  CANCELLED: { label: "已取消", color: "default" },
  EXPIRED: { label: "已失效", color: "default" },
};

function formatMoney(cents: number) {
  return `¥${(cents / 100).toFixed(cents % 100 === 0 ? 0 : 2)}`;
}

function formatTime(value: string | null) {
  return value ? new Date(value).toLocaleString("zh-CN") : "-";
}

function StatusTag({ status }: { status: string }) {
  const meta = statusMeta[status] || { label: status, color: "default" };
  return <Tag color={meta.color}>{meta.label}</Tag>;
}

export function OrderManagement({ orders }: { orders: AdminOrderRow[] }) {
  const router = useRouter();
  const [activeOrder, setActiveOrder] = useState<AdminOrderRow | null>(null);
  const [operation, setOperation] = useState<"fulfill" | "cancel" | null>(null);
  const [saving, setSaving] = useState(false);
  const [form] = Form.useForm<{ reason: string }>();
  const statusOptions = useMemo(
    () => Object.fromEntries(Object.entries(statusMeta).map(([value, meta]) => [value, { text: meta.label }])),
    [],
  );

  function openOperation(nextOperation: "fulfill" | "cancel") {
    form.resetFields();
    setOperation(nextOperation);
  }

  async function submitOperation() {
    if (!activeOrder || !operation) return;
    const values = await form.validateFields();
    setSaving(true);
    const response = await fetch(`/api/orders/${activeOrder.id}/${operation}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(values),
    });
    const data = await response.json().catch(() => ({}));
    setSaving(false);

    if (!response.ok || !data.ok) {
      message.error(data.error || "订单操作失败");
      return;
    }

    message.success(operation === "fulfill" ? "订单积分已到账" : "订单已取消");
    setOperation(null);
    setActiveOrder(null);
    router.refresh();
  }

  const columns: ProColumns<AdminOrderRow>[] = [
    { title: "订单 ID", dataIndex: "id", width: 245, copyable: true },
    { title: "状态", dataIndex: "status", width: 100, valueType: "select", valueEnum: statusOptions, render: (_, row) => <StatusTag status={row.status} /> },
    {
      title: "套餐",
      dataIndex: "packageName",
      width: 180,
      render: (_, row) => (
        <Space direction="vertical" size={2}>
          <Typography.Text strong>{row.packageName}</Typography.Text>
          <Typography.Text type="secondary" className="admin-table-subtext">{row.packageId}</Typography.Text>
        </Space>
      ),
    },
    { title: "金额", dataIndex: "amountCents", width: 110, search: false, render: (_, row) => <Typography.Text strong>{formatMoney(row.amountCents)}</Typography.Text> },
    { title: "积分", dataIndex: "totalCredits", width: 100, search: false, render: (_, row) => <Typography.Text strong>{row.totalCredits}</Typography.Text> },
    {
      title: "用户",
      dataIndex: "userName",
      width: 180,
      render: (_, row) => (
        <Space direction="vertical" size={2}>
          <Typography.Text>{row.userName}</Typography.Text>
          <Typography.Text type="secondary" className="admin-table-subtext">余额 {row.userCredits}</Typography.Text>
        </Space>
      ),
    },
    { title: "渠道", dataIndex: "paymentProvider", width: 100 },
    { title: "创建时间", dataIndex: "createdAt", width: 180, search: false, render: (_, row) => formatTime(row.createdAt) },
    { title: "操作", valueType: "option", width: 90, render: (_, row) => [<Button key="detail" type="link" onClick={() => setActiveOrder(row)}>详情</Button>] },
  ];

  return (
    <AdminShell title="支付订单" description="管理积分套餐订单。真实支付渠道接入前，可人工确认到账；每个订单只允许发放一次积分。">
      <ProCard className="admin-management-card" bordered={false}>
        <ProTable<AdminOrderRow>
          rowKey="id"
          columns={columns}
          dataSource={orders}
          search={{ labelWidth: "auto" }}
          pagination={{ pageSize: 15, showSizeChanger: true }}
          scroll={{ x: 1400 }}
          toolbar={{ title: "最近 300 条支付订单" }}
        />
      </ProCard>

      <Drawer title="订单详情" width={700} open={Boolean(activeOrder)} onClose={() => setActiveOrder(null)} destroyOnClose>
        {activeOrder ? (
          <Space direction="vertical" size={18} className="admin-full-input">
            <Descriptions bordered column={2} size="small">
              <Descriptions.Item label="订单 ID" span={2}>{activeOrder.id}</Descriptions.Item>
              <Descriptions.Item label="状态"><StatusTag status={activeOrder.status} /></Descriptions.Item>
              <Descriptions.Item label="渠道">{activeOrder.paymentProvider}</Descriptions.Item>
              <Descriptions.Item label="套餐">{activeOrder.packageName}</Descriptions.Item>
              <Descriptions.Item label="金额">{formatMoney(activeOrder.amountCents)}</Descriptions.Item>
              <Descriptions.Item label="基础积分">{activeOrder.baseCredits}</Descriptions.Item>
              <Descriptions.Item label="赠送积分">{activeOrder.bonusCredits}</Descriptions.Item>
              <Descriptions.Item label="到账积分">{activeOrder.totalCredits}</Descriptions.Item>
              <Descriptions.Item label="用户余额">{activeOrder.userCredits}</Descriptions.Item>
              <Descriptions.Item label="用户" span={2}>{activeOrder.userName} {activeOrder.userEmail ? `(${activeOrder.userEmail})` : ""}</Descriptions.Item>
              <Descriptions.Item label="外部支付 ID" span={2}>{activeOrder.externalPaymentId || "-"}</Descriptions.Item>
              <Descriptions.Item label="创建时间">{formatTime(activeOrder.createdAt)}</Descriptions.Item>
              <Descriptions.Item label="支付有效期">{formatTime(activeOrder.expiresAt)}</Descriptions.Item>
              <Descriptions.Item label="到账时间">{formatTime(activeOrder.fulfilledAt)}</Descriptions.Item>
              <Descriptions.Item label="失效时间">{formatTime(activeOrder.expiredAt)}</Descriptions.Item>
            </Descriptions>
            <Space wrap>
              <Button type="primary" disabled={activeOrder.status === "FULFILLED" || activeOrder.status === "CANCELLED" || activeOrder.status === "EXPIRED"} onClick={() => openOperation("fulfill")}>
                人工确认到账
              </Button>
              <Button danger disabled={activeOrder.status === "FULFILLED" || activeOrder.status === "CANCELLED" || activeOrder.status === "EXPIRED"} onClick={() => openOperation("cancel")}>
                取消订单
              </Button>
            </Space>
          </Space>
        ) : null}
      </Drawer>

      <Modal
        title={operation === "fulfill" ? "确认订单到账" : "确认取消订单"}
        open={Boolean(operation)}
        okText={operation === "fulfill" ? "确认发放积分" : "确认取消"}
        cancelText="返回"
        confirmLoading={saving}
        onCancel={() => setOperation(null)}
        onOk={submitOperation}
      >
        <Form form={form} layout="vertical">
          <Typography.Paragraph type="secondary">
            {operation === "fulfill"
              ? `将向用户发放 ${activeOrder?.totalCredits ?? 0} 积分。重复确认不会重复发放。`
              : "取消后订单不能再支付或发放积分。"}
          </Typography.Paragraph>
          <Form.Item name="reason" label="操作原因" rules={[{ required: true, min: 4, message: "请填写至少 4 个字的原因" }]}>
            <Input.TextArea rows={3} placeholder="例如：线下付款已核对到账" />
          </Form.Item>
        </Form>
      </Modal>
    </AdminShell>
  );
}
