"use client";

import { useMemo, useState } from "react";
import { calculateModelPricing } from "@ai-generation-hub/database/pricing";
import { ProCard, ProTable, type ProColumns } from "@ant-design/pro-components";
import { Button, Divider, Drawer, Form, Input, InputNumber, Select, Space, Switch, Tag, Typography, message } from "antd";
import { AdminShell } from "@/components/admin-shell";

export type AdminModelRow = {
  id: string;
  name: string;
  type: string;
  provider: string;
  providerModelId: string | null;
  vendor: string | null;
  speed: string | null;
  quality: string | null;
  description: string | null;
  pricePerUse: number;
  costPerUseCents: number;
  minMarginPercent: number;
  pricingNotes: string | null;
  suggestedPricePerUse: number;
  grossMarginPercent: number;
  pricingStatus: string;
  inputTypes: string[];
  outputType: string;
  capabilities: AdminModelCapabilities;
  tags: string[];
  status: string;
  isHot: boolean;
  isRecommended: boolean;
  taskCount: number;
  createdAt: string;
  updatedAt: string;
};

type AdminModelCapabilities = {
  enabledControls?: {
    aspectRatio?: boolean;
    length?: boolean;
    speedRatio?: boolean;
    duration?: boolean;
    referenceImage?: boolean;
    referenceVideo?: boolean;
    quantity?: boolean;
  };
  aspectRatios?: string[];
  qualityOptions?: string[];
  lengthOptions?: string[];
  speedRatios?: string[];
  durationOptions?: Array<number | string>;
  supportsReferenceImage?: boolean;
  supportsReferenceVideo?: boolean;
  acceptedAssetTypes?: string[];
  maxReferenceAssets?: number;
  maxQuantity?: number;
  outputSizes?: Record<string, string>;
};

type ModelFormValues = Omit<AdminModelRow, "inputTypes" | "tags" | "taskCount" | "createdAt" | "updatedAt" | "capabilities"> & {
  inputTypesText: string;
  tagsText: string;
  capabilities: AdminModelCapabilities;
  outputSizesText: string;
};

const typeLabels: Record<string, string> = {
  TEXT: "文本",
  IMAGE: "图片",
  VIDEO: "视频",
  VOICE: "语音",
};

const statusMeta: Record<string, { label: string; color: string }> = {
  ACTIVE: { label: "已上线", color: "success" },
  COMING_SOON: { label: "待接入", color: "warning" },
  DISABLED: { label: "已隐藏", color: "default" },
};

function includesText(value: string | null | undefined, keyword: string) {
  return (value ?? "").toLowerCase().includes(keyword.toLowerCase());
}

function toList(value: string) {
  return value
    .split(/[,\n，]/)
    .map((item) => item.trim())
    .filter(Boolean);
}

function outputSizesToText(outputSizes?: Record<string, string>) {
  return Object.entries(outputSizes || {})
    .map(([ratio, size]) => `${ratio}=${size}`)
    .join("\n");
}

function textToOutputSizes(value?: string) {
  return Object.fromEntries(
    (value || "")
      .split(/\n/)
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => {
        const [key, ...rest] = line.split(/[=:]/);
        return [key?.trim(), rest.join(":").trim()];
      })
      .filter(([key, size]) => key && size),
  );
}

function defaultCapabilities(type = "TEXT", inputTypes: string[] = []): AdminModelCapabilities {
  return {
    enabledControls: {
      aspectRatio: type === "IMAGE" || type === "VIDEO",
      length: type === "TEXT",
      speedRatio: type === "VOICE",
      duration: type === "VIDEO",
      referenceImage: inputTypes.includes("image"),
      referenceVideo: inputTypes.includes("video"),
      quantity: type === "IMAGE" || type === "TEXT",
    },
    aspectRatios: type === "IMAGE" || type === "VIDEO" ? ["1:1", "3:4", "4:3", "9:16", "16:9"] : [],
    qualityOptions: type === "IMAGE" || type === "VIDEO" ? ["标准", "高清"] : [],
    lengthOptions: type === "TEXT" ? ["短文", "长文", "大纲"] : [],
    speedRatios: type === "VOICE" ? ["0.9x", "1.0x", "1.1x"] : [],
    durationOptions: type === "VIDEO" ? [5, 10] : [],
    supportsReferenceImage: inputTypes.includes("image"),
    supportsReferenceVideo: inputTypes.includes("video"),
    acceptedAssetTypes: inputTypes.includes("video") ? ["IMAGE", "VIDEO"] : inputTypes.includes("image") ? ["IMAGE"] : [],
    maxReferenceAssets: inputTypes.includes("image") || inputTypes.includes("video") ? 4 : 0,
    maxQuantity: type === "IMAGE" || type === "TEXT" ? 4 : 1,
    outputSizes: {},
  };
}

function normalizeCapabilities(capabilities?: AdminModelCapabilities, type = "TEXT", inputTypes: string[] = []) {
  const defaults = defaultCapabilities(type, inputTypes);
  return {
    ...defaults,
    ...capabilities,
    enabledControls: {
      ...defaults.enabledControls,
      ...(capabilities?.enabledControls || {}),
    },
    aspectRatios: capabilities?.aspectRatios || defaults.aspectRatios,
    qualityOptions: capabilities?.qualityOptions || defaults.qualityOptions,
    lengthOptions: capabilities?.lengthOptions || defaults.lengthOptions,
    speedRatios: capabilities?.speedRatios || defaults.speedRatios,
    durationOptions: capabilities?.durationOptions || defaults.durationOptions,
    acceptedAssetTypes: capabilities?.acceptedAssetTypes || defaults.acceptedAssetTypes,
    maxQuantity: capabilities?.maxQuantity || defaults.maxQuantity,
    outputSizes: capabilities?.outputSizes || defaults.outputSizes,
  };
}

function toFormValues(model?: AdminModelRow | null): Partial<ModelFormValues> {
  if (!model) {
    const capabilities = defaultCapabilities("TEXT", ["text"]);
    return {
      type: "TEXT",
      provider: "volcengine-ark-text",
      outputType: "text",
      status: "COMING_SOON",
      pricePerUse: 1,
      costPerUseCents: 0,
      minMarginPercent: 35,
      pricingNotes: "",
      inputTypesText: "text",
      tagsText: "",
      capabilities,
      outputSizesText: "",
      isHot: false,
      isRecommended: false,
    };
  }

  const capabilities = normalizeCapabilities(model.capabilities, model.type, model.inputTypes);

  return {
    ...model,
    capabilities,
    inputTypesText: model.inputTypes.join(", "),
    tagsText: model.tags.join(", "),
    outputSizesText: outputSizesToText(capabilities.outputSizes),
  };
}

function mapApiModel(model: AdminModelRow, pricingFloorCentsPerCredit: number): AdminModelRow {
  const pricing = calculateModelPricing({
    pricePerUse: model.pricePerUse ?? 0,
    costPerUseCents: model.costPerUseCents ?? 0,
    minMarginPercent: model.minMarginPercent ?? 35,
    pricingFloorCentsPerCredit,
  });

  return {
    ...model,
    inputTypes: Array.isArray(model.inputTypes) ? model.inputTypes : [],
    capabilities: normalizeCapabilities(model.capabilities, model.type, Array.isArray(model.inputTypes) ? model.inputTypes : []),
    tags: Array.isArray(model.tags) ? model.tags : [],
    taskCount: model.taskCount ?? 0,
    costPerUseCents: model.costPerUseCents ?? 0,
    minMarginPercent: model.minMarginPercent ?? 35,
    pricingNotes: model.pricingNotes ?? "",
    suggestedPricePerUse: pricing.suggestedPricePerUse,
    grossMarginPercent: pricing.grossMarginPercent,
    pricingStatus: pricing.pricingStatus,
    createdAt: model.createdAt ?? new Date().toISOString(),
    updatedAt: model.updatedAt ?? new Date().toISOString(),
  };
}

const pricingStatusMeta: Record<string, { label: string; color: string }> = {
  SAFE: { label: "安全", color: "success" },
  BELOW_FLOOR: { label: "低于安全线", color: "error" },
  NEEDS_COST: { label: "待填成本", color: "warning" },
};

function formatCnyFromCents(cents: number) {
  return `¥${(cents / 100).toFixed(2)}`;
}

export function ModelManagement({
  models,
  pricingFloorCentsPerCredit,
}: {
  models: AdminModelRow[];
  pricingFloorCentsPerCredit: number;
}) {
  const [rows, setRows] = useState(models);
  const [editingModel, setEditingModel] = useState<AdminModelRow | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form] = Form.useForm<ModelFormValues>();

  const providerOptions = useMemo(() => {
    return Array.from(new Set(rows.map((model) => model.provider))).reduce<Record<string, { text: string }>>((acc, provider) => {
      acc[provider] = { text: provider };
      return acc;
    }, {});
  }, [rows]);

  function openCreateDrawer() {
    setEditingModel(null);
    form.setFieldsValue(toFormValues(null));
    setDrawerOpen(true);
  }

  function openEditDrawer(model: AdminModelRow) {
    setEditingModel(model);
    form.setFieldsValue(toFormValues(model));
    setDrawerOpen(true);
  }

  async function submitModel() {
    const values = await form.validateFields();
    setSaving(true);
    const inputTypes = toList(values.inputTypesText || "");
    const capabilities = normalizeCapabilities(
      {
        ...(values.capabilities || {}),
        outputSizes: textToOutputSizes(values.outputSizesText),
      },
      values.type,
      inputTypes,
    );

    const payload = {
      id: values.id,
      name: values.name,
      type: values.type,
      provider: values.provider,
      providerModelId: values.providerModelId,
      vendor: values.vendor,
      speed: values.speed,
      quality: values.quality,
      description: values.description,
      pricePerUse: values.pricePerUse,
      costPerUseCents: values.costPerUseCents,
      minMarginPercent: values.minMarginPercent,
      pricingNotes: values.pricingNotes,
      inputTypes,
      outputType: values.outputType,
      capabilities,
      tags: toList(values.tagsText || ""),
      status: values.status,
      isHot: values.isHot,
      isRecommended: values.isRecommended,
    };

    const response = await fetch(editingModel ? `/api/models/${editingModel.id}` : "/api/models", {
      method: editingModel ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await response.json().catch(() => ({}));
    setSaving(false);

    if (!response.ok || !data.ok) {
      message.error(data.error || "模型保存失败");
      return;
    }

    const nextModel = mapApiModel({
      ...data.model,
      taskCount: editingModel?.taskCount ?? 0,
      createdAt: data.model.createdAt ?? editingModel?.createdAt,
      updatedAt: data.model.updatedAt ?? new Date().toISOString(),
    }, pricingFloorCentsPerCredit);
    setRows((items) => {
      if (editingModel) {
        return items.map((item) => (item.id === editingModel.id ? nextModel : item));
      }
      return [nextModel, ...items];
    });
    setDrawerOpen(false);
    message.success(editingModel ? "模型已更新" : "模型已新增");
  }

  const columns: ProColumns<AdminModelRow>[] = [
    {
      title: "模型名称",
      dataIndex: "name",
      copyable: true,
      width: 260,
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
      title: "类型",
      dataIndex: "type",
      width: 90,
      valueType: "select",
      valueEnum: {
        TEXT: { text: "文本" },
        IMAGE: { text: "图片" },
        VIDEO: { text: "视频" },
        VOICE: { text: "语音" },
      },
      render: (_, row) => <Tag color="purple">{typeLabels[row.type] ?? row.type}</Tag>,
    },
    {
      title: "Provider",
      dataIndex: "provider",
      width: 170,
      valueType: "select",
      valueEnum: providerOptions,
    },
    {
      title: "价格",
      dataIndex: "pricePerUse",
      width: 130,
      search: false,
      render: (_, row) => (
        <Space direction="vertical" size={0}>
          <Typography.Text strong>{row.pricePerUse} 积分</Typography.Text>
          <Typography.Text type="secondary" className="admin-table-subtext">
            建议 {row.suggestedPricePerUse}
          </Typography.Text>
        </Space>
      ),
    },
    {
      title: "成本/毛利",
      dataIndex: "costPerUseCents",
      width: 150,
      search: false,
      render: (_, row) => {
        const status = pricingStatusMeta[row.pricingStatus] ?? { label: row.pricingStatus, color: "default" };
        return (
          <Space direction="vertical" size={2}>
            <Typography.Text>{formatCnyFromCents(row.costPerUseCents)}</Typography.Text>
            <Space size={4}>
              <Tag color={status.color}>{status.label}</Tag>
              <Typography.Text type={row.grossMarginPercent < row.minMarginPercent ? "danger" : "secondary"} className="admin-table-subtext">
                {row.grossMarginPercent}%
              </Typography.Text>
            </Space>
          </Space>
        );
      },
    },
    {
      title: "状态",
      dataIndex: "status",
      width: 100,
      valueType: "select",
      valueEnum: {
        ACTIVE: { text: "已上线" },
        COMING_SOON: { text: "待接入" },
        DISABLED: { text: "已隐藏" },
      },
      render: (_, row) => {
        const meta = statusMeta[row.status] ?? { label: row.status, color: "default" };
        return <Tag color={meta.color}>{meta.label}</Tag>;
      },
    },
    {
      title: "标签",
      dataIndex: "tags",
      search: false,
      render: (_, row) => (
        <Space size={4} wrap>
          {row.isRecommended ? <Tag color="blue">推荐</Tag> : null}
          {row.isHot ? <Tag color="magenta">热门</Tag> : null}
          {row.tags.slice(0, 3).map((tag) => (
            <Tag key={tag}>{tag}</Tag>
          ))}
        </Space>
      ),
    },
    {
      title: "任务数",
      dataIndex: "taskCount",
      width: 90,
      search: false,
      sorter: (a, b) => a.taskCount - b.taskCount,
    },
    {
      title: "更新时间",
      dataIndex: "updatedAt",
      width: 180,
      search: false,
      sorter: (a, b) => new Date(a.updatedAt).getTime() - new Date(b.updatedAt).getTime(),
      render: (_, row) => new Date(row.updatedAt).toLocaleString("zh-CN"),
    },
    {
      title: "操作",
      valueType: "option",
      width: 110,
      render: (_, row) => [<Button key="edit" type="link" onClick={() => openEditDrawer(row)}>编辑</Button>],
    },
  ];

  return (
    <AdminShell
      title="模型管理"
      description="只管理真实模型或待接入模型；业务场景统一放到模板管理。"
      actions={
        <>
          <Button>导出模型</Button>
          <Button type="primary" onClick={openCreateDrawer}>
            新增模型
          </Button>
        </>
      }
    >
      <ProCard className="admin-management-card" bordered={false}>
        <ProTable<AdminModelRow>
          rowKey="id"
          columns={columns}
          dataSource={rows}
          search={{ labelWidth: "auto" }}
          pagination={{ pageSize: 8, showSizeChanger: true }}
          scroll={{ x: 1360 }}
          request={async (params) => {
            const keyword = typeof params.name === "string" ? params.name : "";
            const filtered = rows.filter((model) => {
              const nameMatched = !keyword || includesText(model.name, keyword) || includesText(model.id, keyword);
              const typeMatched = !params.type || model.type === params.type;
              const providerMatched = !params.provider || model.provider === params.provider;
              const statusMatched = !params.status || model.status === params.status;
              return nameMatched && typeMatched && providerMatched && statusMatched;
            });
            return { data: filtered, success: true, total: filtered.length };
          }}
          toolbar={{
            title: "真实模型列表",
            tooltip: `不包含小红书标题、广告文案等业务场景模板。当前按最低套餐收入 ${pricingFloorCentsPerCredit.toFixed(2)} 分/积分估算安全线。`,
          }}
        />
      </ProCard>

      <Drawer
        title={editingModel ? "编辑模型配置" : "新增模型配置"}
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        width={720}
        destroyOnClose
        extra={
          <Space>
            <Button onClick={() => setDrawerOpen(false)}>取消</Button>
            <Button type="primary" loading={saving} onClick={submitModel}>保存</Button>
          </Space>
        }
      >
        <Form form={form} layout="vertical" className="admin-form-grid">
          <Form.Item name="id" label="模型 ID" rules={[{ required: true, message: "请输入模型 ID" }]}>
            <Input disabled={Boolean(editingModel)} placeholder="例如 volcengine-doubao-seed-1-6-flash" />
          </Form.Item>
          <Form.Item name="name" label="模型名称" rules={[{ required: true, message: "请输入模型名称" }]}>
            <Input placeholder="例如 火山方舟 · doubao-seed-1-6-flash" />
          </Form.Item>
          <Form.Item name="type" label="类型" rules={[{ required: true }]}>
            <Select
              options={[
                { value: "TEXT", label: "文本" },
                { value: "IMAGE", label: "图片" },
                { value: "VIDEO", label: "视频" },
                { value: "VOICE", label: "语音" },
              ]}
            />
          </Form.Item>
          <Form.Item name="status" label="状态" rules={[{ required: true }]}>
            <Select
              options={[
                { value: "ACTIVE", label: "已上线" },
                { value: "COMING_SOON", label: "待接入" },
                { value: "DISABLED", label: "已隐藏" },
              ]}
            />
          </Form.Item>
          <Form.Item name="provider" label="Provider" rules={[{ required: true, message: "请输入 Provider" }]}>
            <Input placeholder="例如 volcengine-ark-text" />
          </Form.Item>
          <Form.Item name="providerModelId" label="Provider Model ID">
            <Input placeholder="真实供应商模型 ID，可为空" />
          </Form.Item>
          <Form.Item name="vendor" label="供应商">
            <Input placeholder="例如 火山方舟" />
          </Form.Item>
          <Form.Item name="pricePerUse" label="单次积分" rules={[{ required: true, message: "请输入积分价格" }]}>
            <InputNumber className="admin-full-input" min={0} precision={0} />
          </Form.Item>
          <Form.Item name="costPerUseCents" label="真实成本（分/次）" rules={[{ required: true, message: "请输入真实成本" }]}>
            <InputNumber className="admin-full-input" min={0} precision={0} />
          </Form.Item>
          <Form.Item name="minMarginPercent" label="最低毛利率（%）" rules={[{ required: true, message: "请输入最低毛利率" }]}>
            <InputNumber className="admin-full-input" min={0} max={90} precision={0} />
          </Form.Item>
          <Form.Item name="pricingNotes" label="定价备注" className="admin-form-span-2">
            <Input.TextArea rows={3} placeholder="记录厂商成本口径、套餐风险、是否需要限量开放" />
          </Form.Item>
          <Form.Item name="inputTypesText" label="输入类型">
            <Input placeholder="逗号分隔，例如 text, image" />
          </Form.Item>
          <Form.Item name="outputType" label="输出类型" rules={[{ required: true, message: "请输入输出类型" }]}>
            <Select
              options={[
                { value: "text", label: "text" },
                { value: "image", label: "image" },
                { value: "video", label: "video" },
                { value: "audio", label: "audio" },
              ]}
            />
          </Form.Item>
          <Divider className="admin-form-span-2">模型能力开关</Divider>
          <Form.Item name={["capabilities", "enabledControls", "aspectRatio"]} label="比例控制" valuePropName="checked">
            <Switch />
          </Form.Item>
          <Form.Item name={["capabilities", "enabledControls", "duration"]} label="时长控制" valuePropName="checked">
            <Switch />
          </Form.Item>
          <Form.Item name={["capabilities", "enabledControls", "length"]} label="文本长度" valuePropName="checked">
            <Switch />
          </Form.Item>
          <Form.Item name={["capabilities", "enabledControls", "speedRatio"]} label="语速控制" valuePropName="checked">
            <Switch />
          </Form.Item>
          <Form.Item name={["capabilities", "enabledControls", "referenceImage"]} label="参考图片" valuePropName="checked">
            <Switch />
          </Form.Item>
          <Form.Item name={["capabilities", "enabledControls", "referenceVideo"]} label="参考视频" valuePropName="checked">
            <Switch />
          </Form.Item>
          <Form.Item name={["capabilities", "enabledControls", "quantity"]} label="生成数量" valuePropName="checked">
            <Switch />
          </Form.Item>
          <Form.Item name={["capabilities", "aspectRatios"]} label="支持比例" className="admin-form-span-2">
            <Select mode="tags" tokenSeparators={[",", "，"]} placeholder="例如 1:1、3:4、16:9" />
          </Form.Item>
          <Form.Item name={["capabilities", "qualityOptions"]} label="质量选项" className="admin-form-span-2">
            <Select mode="tags" tokenSeparators={[",", "，"]} placeholder="例如 标准、高清、专业" />
          </Form.Item>
          <Form.Item name={["capabilities", "durationOptions"]} label="支持时长" className="admin-form-span-2">
            <Select mode="tags" tokenSeparators={[",", "，"]} placeholder="例如 5、10" />
          </Form.Item>
          <Form.Item name={["capabilities", "lengthOptions"]} label="文本长度选项" className="admin-form-span-2">
            <Select mode="tags" tokenSeparators={[",", "，"]} placeholder="例如 短文、长文、大纲" />
          </Form.Item>
          <Form.Item name={["capabilities", "speedRatios"]} label="语速选项" className="admin-form-span-2">
            <Select mode="tags" tokenSeparators={[",", "，"]} placeholder="例如 0.9x、1.0x、1.1x" />
          </Form.Item>
          <Form.Item name={["capabilities", "acceptedAssetTypes"]} label="可用素材类型">
            <Select
              mode="multiple"
              options={[
                { value: "IMAGE", label: "图片" },
                { value: "VIDEO", label: "视频" },
              ]}
            />
          </Form.Item>
          <Form.Item name={["capabilities", "maxReferenceAssets"]} label="最大素材数">
            <InputNumber className="admin-full-input" min={0} max={12} precision={0} />
          </Form.Item>
          <Form.Item name={["capabilities", "maxQuantity"]} label="最大生成数">
            <InputNumber className="admin-full-input" min={1} max={12} precision={0} />
          </Form.Item>
          <Form.Item name="outputSizesText" label="比例对应尺寸" className="admin-form-span-2">
            <Input.TextArea rows={3} placeholder={"每行一个，例如：\n1:1=1024x1024\n16:9=1792x1024"} />
          </Form.Item>
          <Form.Item name="quality" label="质量">
            <Input placeholder="例如 高质量、标准、实验性" />
          </Form.Item>
          <Form.Item name="speed" label="速度">
            <Input placeholder="例如 快速、标准、慢速" />
          </Form.Item>
          <Form.Item name="tagsText" label="标签" className="admin-form-span-2">
            <Input placeholder="逗号分隔，例如 火山方舟, 文生图, 推荐" />
          </Form.Item>
          <Form.Item name="description" label="描述" className="admin-form-span-2">
            <Input.TextArea rows={4} placeholder="说明适合场景、能力边界和运营备注" />
          </Form.Item>
          <Form.Item name="isRecommended" label="推荐模型" valuePropName="checked">
            <Switch />
          </Form.Item>
          <Form.Item name="isHot" label="热门模型" valuePropName="checked">
            <Switch />
          </Form.Item>
        </Form>
      </Drawer>
    </AdminShell>
  );
}
