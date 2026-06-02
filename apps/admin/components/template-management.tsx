"use client";

import { useState } from "react";
import { ProCard, ProTable, type ProColumns } from "@ant-design/pro-components";
import { Button, Descriptions, Drawer, Space, Tag, Typography } from "antd";
import { AdminShell } from "@/components/admin-shell";

export type AdminTemplateRow = {
  id: string;
  slug: string;
  name: string;
  type: string;
  templateType: string;
  category: string;
  description: string;
  goal: string;
  suitableScenes: string[];
  inputSchema: unknown;
  systemPrompt: string;
  promptTemplate: string;
  negativePrompt: string | null;
  recommendedModelId: string | null;
  recommendedModelName: string;
  availableModelIds: string[];
  availableModelNames: string[];
  defaultParams: unknown;
  outputSchema: string;
  estimatedCredits: number;
  examples: unknown;
  status: string;
  tags: string[];
  createdAt: string;
  updatedAt: string;
};

const typeLabels: Record<string, string> = {
  TEXT: "文本",
  IMAGE: "图片",
  VIDEO: "视频",
  VOICE: "语音",
};

const statusMeta: Record<string, { label: string; color: string }> = {
  ACTIVE: { label: "已启用", color: "success" },
  DRAFT: { label: "草稿", color: "default" },
  DISABLED: { label: "已停用", color: "error" },
};

function prettyJson(value: unknown) {
  return JSON.stringify(value, null, 2);
}

function includesText(value: string | null | undefined, keyword: string) {
  return (value ?? "").toLowerCase().includes(keyword.toLowerCase());
}

export function TemplateManagement({ templates }: { templates: AdminTemplateRow[] }) {
  const [activeTemplate, setActiveTemplate] = useState<AdminTemplateRow | null>(null);

  const columns: ProColumns<AdminTemplateRow>[] = [
    {
      title: "模板名称",
      dataIndex: "name",
      copyable: true,
      width: 240,
      render: (_, row) => (
        <Space direction="vertical" size={2}>
          <Typography.Text strong>{row.name}</Typography.Text>
          <Typography.Text type="secondary" className="admin-table-subtext">
            {row.slug}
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
      title: "分类",
      dataIndex: "category",
      width: 140,
      valueType: "select",
      valueEnum: templates.reduce<Record<string, { text: string }>>((acc, template) => {
        acc[template.category] = { text: template.category };
        return acc;
      }, {}),
    },
    {
      title: "推荐模型",
      dataIndex: "recommendedModelName",
      width: 260,
      search: false,
      ellipsis: true,
    },
    {
      title: "可用模型",
      dataIndex: "availableModelIds",
      width: 100,
      search: false,
      render: (_, row) => <Tag color="blue">{row.availableModelIds.length} 个</Tag>,
    },
    {
      title: "预计积分",
      dataIndex: "estimatedCredits",
      width: 100,
      search: false,
      sorter: (a, b) => a.estimatedCredits - b.estimatedCredits,
    },
    {
      title: "状态",
      dataIndex: "status",
      width: 100,
      valueType: "select",
      valueEnum: {
        ACTIVE: { text: "已启用" },
        DRAFT: { text: "草稿" },
        DISABLED: { text: "已停用" },
      },
      render: (_, row) => {
        const meta = statusMeta[row.status] ?? { label: row.status, color: "default" };
        return <Tag color={meta.color}>{meta.label}</Tag>;
      },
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
      width: 100,
      render: (_, row) => [<Button key="detail" type="link" onClick={() => setActiveTemplate(row)}>查看工作流</Button>],
    },
  ];

  return (
    <AdminShell
      title="模板管理"
      description="模板代表 Prompt Engineering Workflow Template，不再混入模型广场。"
      actions={
        <>
          <Button>导出模板</Button>
          <Button type="primary" disabled>
            新增模板
          </Button>
        </>
      }
    >
      <ProCard className="admin-management-card" bordered={false}>
        <ProTable<AdminTemplateRow>
          rowKey="id"
          columns={columns}
          dataSource={templates}
          search={{ labelWidth: "auto" }}
          pagination={{ pageSize: 8, showSizeChanger: true }}
          scroll={{ x: 1260 }}
          request={async (params) => {
            const keyword = typeof params.name === "string" ? params.name : "";
            const filtered = templates.filter((template) => {
              const nameMatched =
                !keyword ||
                includesText(template.name, keyword) ||
                includesText(template.slug, keyword) ||
                includesText(template.description, keyword);
              const typeMatched = !params.type || template.type === params.type;
              const categoryMatched = !params.category || template.category === params.category;
              const statusMatched = !params.status || template.status === params.status;
              return nameMatched && typeMatched && categoryMatched && statusMatched;
            });
            return { data: filtered, success: true, total: filtered.length };
          }}
          toolbar={{
            title: "工作流模板列表",
            tooltip: "业务场景、动态表单和 prompt 编排都属于模板。",
          }}
        />
      </ProCard>

      <Drawer
        title="模板工作流详情"
        open={!!activeTemplate}
        onClose={() => setActiveTemplate(null)}
        width={760}
        destroyOnClose
      >
        {activeTemplate ? (
          <Space direction="vertical" size={18} className="admin-drawer-stack">
            <Descriptions column={1} bordered size="small">
              <Descriptions.Item label="模板名称">{activeTemplate.name}</Descriptions.Item>
              <Descriptions.Item label="Slug">{activeTemplate.slug}</Descriptions.Item>
              <Descriptions.Item label="业务类型">{typeLabels[activeTemplate.type] ?? activeTemplate.type}</Descriptions.Item>
              <Descriptions.Item label="分类">{activeTemplate.category}</Descriptions.Item>
              <Descriptions.Item label="推荐模型">{activeTemplate.recommendedModelName}</Descriptions.Item>
              <Descriptions.Item label="可用模型">{activeTemplate.availableModelNames.join(" / ")}</Descriptions.Item>
              <Descriptions.Item label="预计积分">{activeTemplate.estimatedCredits}</Descriptions.Item>
              <Descriptions.Item label="目标">{activeTemplate.goal}</Descriptions.Item>
              <Descriptions.Item label="描述">{activeTemplate.description}</Descriptions.Item>
            </Descriptions>
            <ProCard title="动态表单 inputSchema" bordered>
              <pre className="admin-json-block">{prettyJson(activeTemplate.inputSchema)}</pre>
            </ProCard>
            <ProCard title="System Prompt" bordered>
              <Typography.Paragraph className="admin-prompt-block">{activeTemplate.systemPrompt}</Typography.Paragraph>
            </ProCard>
            <ProCard title="Prompt Template" bordered>
              <Typography.Paragraph className="admin-prompt-block">{activeTemplate.promptTemplate}</Typography.Paragraph>
            </ProCard>
            <ProCard title="Default Params" bordered>
              <pre className="admin-json-block">{prettyJson(activeTemplate.defaultParams)}</pre>
            </ProCard>
          </Space>
        ) : null}
      </Drawer>
    </AdminShell>
  );
}
