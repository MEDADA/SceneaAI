"use client";

import { useMemo, useState } from "react";
import { calculateCentsPerCredit, calculatePricingFloor } from "@ai-generation-hub/database/pricing";
import { ProCard, ProTable, type ProColumns } from "@ant-design/pro-components";
import { Button, Drawer, Form, Input, InputNumber, Select, Space, Statistic, Switch, Tag, Typography, message } from "antd";
import { AdminShell } from "@/components/admin-shell";

export type PricingPackageRow = {
  id: string;
  name: string;
  description: string;
  priceCents: number;
  currency: string;
  credits: number;
  bonusCredits: number;
  billingPeriod: string;
  features: string[];
  status: string;
  isRecommended: boolean;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
};

type PricingFormValues = Omit<PricingPackageRow, "features" | "createdAt" | "updatedAt"> & {
  featuresText: string;
};

const statusMeta: Record<string, { label: string; color: string }> = {
  ACTIVE: { label: "启用", color: "success" },
  DRAFT: { label: "草稿", color: "default" },
  DISABLED: { label: "停用", color: "error" },
};

const billingPeriodLabels: Record<string, string> = {
  ONE_TIME: "一次性",
  MONTHLY: "月付",
  YEARLY: "年付",
};

function toList(value: string) {
  return value
    .split(/[,\n，]/)
    .map((item) => item.trim())
    .filter(Boolean);
}

function formatPrice(priceCents: number) {
  return `¥${(priceCents / 100).toFixed(priceCents % 100 === 0 ? 0 : 2)}`;
}

function formatCentsPerCredit(value: number | null) {
  return value === null ? "-" : `${value.toFixed(2)} 分`;
}

function toFormValues(item?: PricingPackageRow | null): Partial<PricingFormValues> {
  if (!item) {
    return {
      currency: "CNY",
      priceCents: 9900,
      credits: 1000,
      bonusCredits: 0,
      billingPeriod: "MONTHLY",
      status: "DRAFT",
      isRecommended: false,
      sortOrder: 50,
      featuresText: "",
    };
  }

  return {
    ...item,
    featuresText: item.features.join("\n"),
  };
}

export function PricingManagement({ packages }: { packages: PricingPackageRow[] }) {
  const [rows, setRows] = useState(packages);
  const [editing, setEditing] = useState<PricingPackageRow | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form] = Form.useForm<PricingFormValues>();
  const pricingFloorCentsPerCredit = useMemo(() => calculatePricingFloor(rows), [rows]);
  const activePackageCount = useMemo(() => rows.filter((item) => item.status === "ACTIVE").length, [rows]);
  const floorPackageNames = useMemo(
    () => rows
      .filter((item) => item.status === "ACTIVE")
      .filter((item) => calculateCentsPerCredit(item) === pricingFloorCentsPerCredit)
      .map((item) => item.name)
      .join("、"),
    [pricingFloorCentsPerCredit, rows],
  );

  function openCreateDrawer() {
    setEditing(null);
    form.setFieldsValue(toFormValues(null));
    setDrawerOpen(true);
  }

  function openEditDrawer(item: PricingPackageRow) {
    setEditing(item);
    form.setFieldsValue(toFormValues(item));
    setDrawerOpen(true);
  }

  async function submitPackage() {
    const values = await form.validateFields();
    setSaving(true);

    const response = await fetch(editing ? `/api/pricing-packages/${editing.id}` : "/api/pricing-packages", {
      method: editing ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...values,
        features: toList(values.featuresText || ""),
      }),
    });
    const data = await response.json().catch(() => ({}));
    setSaving(false);

    if (!response.ok || !data.ok) {
      message.error(data.error || "套餐保存失败");
      return;
    }

    const next = {
      ...data.package,
      features: Array.isArray(data.package.features) ? data.package.features : [],
      createdAt: data.package.createdAt ?? editing?.createdAt ?? new Date().toISOString(),
      updatedAt: data.package.updatedAt ?? new Date().toISOString(),
    };

    setRows((items) => {
      if (editing) {
        return items.map((item) => (item.id === editing.id ? next : item));
      }
      return [...items, next].sort((a, b) => a.sortOrder - b.sortOrder);
    });
    setDrawerOpen(false);
    message.success(editing ? "套餐已更新" : "套餐已新增");
  }

  const columns: ProColumns<PricingPackageRow>[] = [
    {
      title: "套餐",
      dataIndex: "name",
      width: 220,
      render: (_, row) => (
        <Space direction="vertical" size={2}>
          <Typography.Text strong>{row.name}</Typography.Text>
          <Typography.Text type="secondary" className="admin-table-subtext">
            {row.id}
          </Typography.Text>
        </Space>
      ),
    },
    {
      title: "价格",
      dataIndex: "priceCents",
      width: 110,
      search: false,
      sorter: (a, b) => a.priceCents - b.priceCents,
      render: (_, row) => <Typography.Text strong>{formatPrice(row.priceCents)}</Typography.Text>,
    },
    {
      title: "积分",
      dataIndex: "credits",
      width: 140,
      search: false,
      render: (_, row) => `${row.credits + row.bonusCredits}（赠 ${row.bonusCredits}）`,
    },
    {
      title: "单积分收入",
      dataIndex: "unitPrice",
      width: 130,
      search: false,
      sorter: (a, b) => (calculateCentsPerCredit(a) ?? Number.MAX_SAFE_INTEGER) - (calculateCentsPerCredit(b) ?? Number.MAX_SAFE_INTEGER),
      render: (_, row) => {
        const centsPerCredit = calculateCentsPerCredit(row);
        const controlsFloor = row.status === "ACTIVE" && centsPerCredit === pricingFloorCentsPerCredit;

        return (
          <Space direction="vertical" size={2}>
            <Typography.Text>{formatCentsPerCredit(centsPerCredit)}</Typography.Text>
            {controlsFloor ? <Tag color="gold">安全线口径</Tag> : null}
          </Space>
        );
      },
    },
    {
      title: "周期",
      dataIndex: "billingPeriod",
      width: 100,
      valueType: "select",
      valueEnum: {
        ONE_TIME: { text: "一次性" },
        MONTHLY: { text: "月付" },
        YEARLY: { text: "年付" },
      },
      render: (_, row) => billingPeriodLabels[row.billingPeriod] ?? row.billingPeriod,
    },
    {
      title: "状态",
      dataIndex: "status",
      width: 90,
      valueType: "select",
      valueEnum: {
        ACTIVE: { text: "启用" },
        DRAFT: { text: "草稿" },
        DISABLED: { text: "停用" },
      },
      render: (_, row) => {
        const meta = statusMeta[row.status] ?? { label: row.status, color: "default" };
        return <Tag color={meta.color}>{meta.label}</Tag>;
      },
    },
    {
      title: "推荐",
      dataIndex: "isRecommended",
      width: 90,
      search: false,
      render: (_, row) => row.isRecommended ? <Tag color="blue">推荐</Tag> : "-",
    },
    {
      title: "排序",
      dataIndex: "sortOrder",
      width: 90,
      search: false,
      sorter: (a, b) => a.sortOrder - b.sortOrder,
    },
    {
      title: "操作",
      valueType: "option",
      width: 90,
      render: (_, row) => [<Button key="edit" type="link" onClick={() => openEditDrawer(row)}>编辑</Button>],
    },
  ];

  return (
    <AdminShell
      title="套餐价格"
      description="先管理积分包、会员套餐和展示价格；真实支付下一期接入。"
      actions={
        <Button type="primary" onClick={openCreateDrawer}>
          新增套餐
        </Button>
      }
    >
      <ProCard className="admin-management-card" bordered={false} gutter={16}>
        <ProCard>
          <Statistic title="当前安全线" value={pricingFloorCentsPerCredit} precision={2} suffix="分 / 积分" />
        </ProCard>
        <ProCard>
          <Statistic title="启用套餐" value={activePackageCount} suffix="个" />
        </ProCard>
        <ProCard>
          <Statistic title="安全线来源" value={floorPackageNames || "暂无付费套餐"} />
        </ProCard>
      </ProCard>
      <ProCard className="admin-management-card" bordered={false}>
        <ProTable<PricingPackageRow>
          rowKey="id"
          columns={columns}
          dataSource={rows}
          search={{ labelWidth: "auto" }}
          pagination={{ pageSize: 8, showSizeChanger: true }}
          scroll={{ x: 1110 }}
          request={async (params) => {
            const keyword = typeof params.name === "string" ? params.name.toLowerCase() : "";
            const filtered = rows.filter((item) => {
              const keywordMatched = !keyword || item.name.toLowerCase().includes(keyword) || item.id.toLowerCase().includes(keyword);
              const statusMatched = !params.status || item.status === params.status;
              const periodMatched = !params.billingPeriod || item.billingPeriod === params.billingPeriod;
              return keywordMatched && statusMatched && periodMatched;
            });
            return { data: filtered, success: true, total: filtered.length };
          }}
          toolbar={{ title: "套餐与积分包" }}
        />
      </ProCard>

      <Drawer
        title={editing ? "编辑套餐" : "新增套餐"}
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        width={700}
        destroyOnClose
        extra={
          <Space>
            <Button onClick={() => setDrawerOpen(false)}>取消</Button>
            <Button type="primary" loading={saving} onClick={submitPackage}>保存</Button>
          </Space>
        }
      >
        <Form form={form} layout="vertical" className="admin-form-grid">
          <Form.Item name="id" label="套餐 ID" rules={[{ required: true, message: "请输入套餐 ID" }]}>
            <Input disabled={Boolean(editing)} placeholder="例如 creator-pack" />
          </Form.Item>
          <Form.Item name="name" label="套餐名称" rules={[{ required: true, message: "请输入套餐名称" }]}>
            <Input placeholder="例如 创作者版" />
          </Form.Item>
          <Form.Item name="priceCents" label="价格（分）" rules={[{ required: true, message: "请输入价格" }]}>
            <InputNumber className="admin-full-input" min={0} precision={0} />
          </Form.Item>
          <Form.Item name="currency" label="币种" rules={[{ required: true }]}>
            <Select options={[{ value: "CNY", label: "CNY" }, { value: "USD", label: "USD" }]} />
          </Form.Item>
          <Form.Item name="credits" label="基础积分" rules={[{ required: true, message: "请输入基础积分" }]}>
            <InputNumber className="admin-full-input" min={0} precision={0} />
          </Form.Item>
          <Form.Item name="bonusCredits" label="赠送积分">
            <InputNumber className="admin-full-input" min={0} precision={0} />
          </Form.Item>
          <Form.Item name="billingPeriod" label="计费周期" rules={[{ required: true }]}>
            <Select
              options={[
                { value: "ONE_TIME", label: "一次性" },
                { value: "MONTHLY", label: "月付" },
                { value: "YEARLY", label: "年付" },
              ]}
            />
          </Form.Item>
          <Form.Item name="status" label="状态" rules={[{ required: true }]}>
            <Select
              options={[
                { value: "ACTIVE", label: "启用" },
                { value: "DRAFT", label: "草稿" },
                { value: "DISABLED", label: "停用" },
              ]}
            />
          </Form.Item>
          <Form.Item name="sortOrder" label="排序">
            <InputNumber className="admin-full-input" min={0} precision={0} />
          </Form.Item>
          <Form.Item name="isRecommended" label="推荐展示" valuePropName="checked">
            <Switch />
          </Form.Item>
          <Form.Item name="description" label="描述" className="admin-form-span-2" rules={[{ required: true, message: "请输入描述" }]}>
            <Input.TextArea rows={3} />
          </Form.Item>
          <Form.Item name="featuresText" label="权益说明" className="admin-form-span-2">
            <Input.TextArea rows={5} placeholder="每行一条，或用逗号分隔" />
          </Form.Item>
        </Form>
      </Drawer>
    </AdminShell>
  );
}
