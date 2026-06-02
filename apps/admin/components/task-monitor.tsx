"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ProCard, ProTable, type ProColumns } from "@ant-design/pro-components";
import { Button, Descriptions, Drawer, Form, Input, Modal, Space, Tag, Typography, message } from "antd";
import { AdminShell } from "@/components/admin-shell";

export type AdminTaskMonitorRow = {
  id: string;
  userId: string;
  userName: string;
  userEmail: string | null;
  userCredits: number;
  modelId: string;
  modelName: string;
  modelType: string;
  provider: string;
  providerModelId: string | null;
  pricePerUse: number;
  templateId: string | null;
  projectId: string | null;
  projectTitle: string | null;
  status: string;
  creditsCost: number;
  errorMessage: string | null;
  prompt: string;
  input: Record<string, unknown>;
  output: Record<string, unknown>;
  outputText: string;
  outputUrl: string;
  outputUrls: string[];
  assetCount: number;
  transactionCount: number;
  retryOfTaskId: string | null;
  retryCount: number;
  refundedCredits: number;
  refundableCredits: number;
  createdAt: string;
  updatedAt: string;
};

const statusMeta: Record<string, { label: string; color: string }> = {
  PENDING: { label: "排队中", color: "processing" },
  PROCESSING: { label: "生成中", color: "blue" },
  COMPLETED: { label: "已完成", color: "success" },
  FAILED: { label: "失败", color: "error" },
};

const typeLabels: Record<string, string> = {
  TEXT: "文本",
  IMAGE: "图片",
  VIDEO: "视频",
  VOICE: "语音",
};

function includesText(value: string | null | undefined, keyword: string) {
  return (value ?? "").toLowerCase().includes(keyword.toLowerCase());
}

function formatTime(value: string) {
  return new Date(value).toLocaleString("zh-CN");
}

function formatJson(value: Record<string, unknown>) {
  return JSON.stringify(value, null, 2);
}

function StatusTag({ status }: { status: string }) {
  const meta = statusMeta[status] ?? { label: status, color: "default" };
  return <Tag color={meta.color}>{meta.label}</Tag>;
}

export function TaskMonitor({ tasks }: { tasks: AdminTaskMonitorRow[] }) {
  const router = useRouter();
  const [activeTask, setActiveTask] = useState<AdminTaskMonitorRow | null>(null);
  const [operation, setOperation] = useState<"refund" | "retry" | null>(null);
  const [saving, setSaving] = useState(false);
  const [form] = Form.useForm<{ reason: string }>();

  const providerOptions = useMemo(() => {
    return Array.from(new Set(tasks.map((task) => task.provider))).reduce<Record<string, { text: string }>>((acc, provider) => {
      acc[provider] = { text: provider };
      return acc;
    }, {});
  }, [tasks]);

  function openOperation(nextOperation: "refund" | "retry") {
    form.resetFields();
    setOperation(nextOperation);
  }

  async function submitOperation() {
    if (!activeTask || !operation) return;
    const values = await form.validateFields();
    setSaving(true);
    const response = await fetch(`/api/tasks/${activeTask.id}/${operation}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(values),
    });
    const data = await response.json().catch(() => ({}));
    setSaving(false);

    if (!response.ok || !data.ok) {
      message.error(data.error || "任务操作失败");
      return;
    }

    message.success(operation === "refund" ? `退款完成，当前余额 ${data.balance}` : "重试任务已提交");
    setOperation(null);
    setActiveTask(null);
    router.refresh();
  }

  const columns: ProColumns<AdminTaskMonitorRow>[] = [
    {
      title: "任务",
      dataIndex: "id",
      width: 240,
      copyable: true,
      render: (_, row) => (
        <Space direction="vertical" size={2}>
          <Typography.Text strong>{row.id}</Typography.Text>
          <Typography.Text type="secondary" className="admin-table-subtext">
            {formatTime(row.createdAt)}
          </Typography.Text>
        </Space>
      ),
    },
    {
      title: "状态",
      dataIndex: "status",
      width: 100,
      valueType: "select",
      valueEnum: {
        PENDING: { text: "排队中" },
        PROCESSING: { text: "生成中" },
        COMPLETED: { text: "已完成" },
        FAILED: { text: "失败" },
      },
      render: (_, row) => <StatusTag status={row.status} />,
    },
    {
      title: "类型",
      dataIndex: "modelType",
      width: 90,
      valueType: "select",
      valueEnum: {
        TEXT: { text: "文本" },
        IMAGE: { text: "图片" },
        VIDEO: { text: "视频" },
        VOICE: { text: "语音" },
      },
      render: (_, row) => <Tag color="purple">{typeLabels[row.modelType] ?? row.modelType}</Tag>,
    },
    {
      title: "模型",
      dataIndex: "modelName",
      width: 260,
      render: (_, row) => (
        <Space direction="vertical" size={2}>
          <Typography.Text strong>{row.modelName}</Typography.Text>
          <Typography.Text type="secondary" className="admin-table-subtext">
            {row.provider} · {row.modelId}
          </Typography.Text>
        </Space>
      ),
    },
    {
      title: "Provider",
      dataIndex: "provider",
      width: 170,
      valueType: "select",
      valueEnum: providerOptions,
    },
    {
      title: "用户",
      dataIndex: "userName",
      width: 170,
      ellipsis: true,
      render: (_, row) => (
        <Space direction="vertical" size={2}>
          <Typography.Text>{row.userName}</Typography.Text>
          <Typography.Text type="secondary" className="admin-table-subtext">
            余额 {row.userCredits}
          </Typography.Text>
        </Space>
      ),
    },
    {
      title: "积分",
      dataIndex: "creditsCost",
      width: 90,
      search: false,
      sorter: (a, b) => a.creditsCost - b.creditsCost,
      render: (_, row) => <Typography.Text strong>{row.creditsCost}</Typography.Text>,
    },
    {
      title: "产物",
      dataIndex: "assetCount",
      width: 110,
      search: false,
      render: (_, row) => (
        <Space size={4}>
          <Tag>{row.assetCount} 素材</Tag>
          {row.projectId ? <Tag color="blue">项目</Tag> : null}
        </Space>
      ),
    },
    {
      title: "更新时间",
      dataIndex: "updatedAt",
      width: 180,
      search: false,
      sorter: (a, b) => new Date(a.updatedAt).getTime() - new Date(b.updatedAt).getTime(),
      render: (_, row) => formatTime(row.updatedAt),
    },
    {
      title: "操作",
      valueType: "option",
      width: 90,
      render: (_, row) => [<Button key="detail" type="link" onClick={() => setActiveTask(row)}>详情</Button>],
    },
  ];

  return (
    <AdminShell
      title="任务监控"
      description="查看生成任务、积分消耗、失败原因、输入输出和项目素材关联；异常任务可人工退款或重新提交。"
      actions={<Button>导出任务</Button>}
    >
      <ProCard className="admin-management-card" bordered={false}>
        <ProTable<AdminTaskMonitorRow>
          rowKey="id"
          columns={columns}
          dataSource={tasks}
          search={{ labelWidth: "auto" }}
          pagination={{ pageSize: 10, showSizeChanger: true }}
          scroll={{ x: 1420 }}
          request={async (params) => {
            const keyword = typeof params.id === "string" ? params.id : "";
            const filtered = tasks.filter((task) => {
              const keywordMatched =
                !keyword ||
                includesText(task.id, keyword) ||
                includesText(task.prompt, keyword) ||
                includesText(task.modelName, keyword) ||
                includesText(task.userName, keyword);
              const statusMatched = !params.status || task.status === params.status;
              const typeMatched = !params.modelType || task.modelType === params.modelType;
              const providerMatched = !params.provider || task.provider === params.provider;
              return keywordMatched && statusMatched && typeMatched && providerMatched;
            });

            return { data: filtered, success: true, total: filtered.length };
          }}
          toolbar={{
            title: "最近 100 条生成任务",
            tooltip: "用于排查模型调用、异步视频任务、积分扣费和生成结果沉淀。",
          }}
        />
      </ProCard>

      <Drawer
        title="任务详情"
        width={820}
        open={Boolean(activeTask)}
        onClose={() => setActiveTask(null)}
        destroyOnClose
      >
        {activeTask ? (
          <Space direction="vertical" size={18} className="admin-full-input">
            <Descriptions bordered column={2} size="small">
              <Descriptions.Item label="任务 ID" span={2}>{activeTask.id}</Descriptions.Item>
              <Descriptions.Item label="状态"><StatusTag status={activeTask.status} /></Descriptions.Item>
              <Descriptions.Item label="积分消耗">{activeTask.creditsCost}</Descriptions.Item>
              <Descriptions.Item label="模型" span={2}>{activeTask.modelName}</Descriptions.Item>
              <Descriptions.Item label="Provider" span={2}>{activeTask.providerModelId || activeTask.provider}</Descriptions.Item>
              <Descriptions.Item label="用户">{activeTask.userName}</Descriptions.Item>
              <Descriptions.Item label="用户余额">{activeTask.userCredits}</Descriptions.Item>
              <Descriptions.Item label="模板">{activeTask.templateId || "-"}</Descriptions.Item>
              <Descriptions.Item label="项目">{activeTask.projectTitle || activeTask.projectId || "-"}</Descriptions.Item>
              <Descriptions.Item label="素材数">{activeTask.assetCount}</Descriptions.Item>
              <Descriptions.Item label="流水数">{activeTask.transactionCount}</Descriptions.Item>
              <Descriptions.Item label="退款状态">
                {activeTask.refundedCredits > 0 ? <Tag color="green">已退 {activeTask.refundedCredits}</Tag> : <Tag>未退款</Tag>}
              </Descriptions.Item>
              <Descriptions.Item label="重试次数">{activeTask.retryCount}</Descriptions.Item>
              <Descriptions.Item label="来源任务" span={2}>{activeTask.retryOfTaskId || "-"}</Descriptions.Item>
              <Descriptions.Item label="创建时间">{formatTime(activeTask.createdAt)}</Descriptions.Item>
              <Descriptions.Item label="更新时间">{formatTime(activeTask.updatedAt)}</Descriptions.Item>
            </Descriptions>

            <Space wrap>
              <Button type="primary" disabled={activeTask.status !== "FAILED"} onClick={() => openOperation("retry")}>
                重新提交
              </Button>
              <Button danger disabled={activeTask.refundableCredits <= 0} onClick={() => openOperation("refund")}>
                人工退款
              </Button>
            </Space>

            {activeTask.errorMessage ? (
              <ProCard title="失败原因" bordered>
                <Typography.Text type="danger">{activeTask.errorMessage}</Typography.Text>
              </ProCard>
            ) : null}

            <ProCard title="用户输入 Prompt" bordered>
              <Typography.Paragraph copyable className="admin-json-block">
                {activeTask.prompt || "无 prompt"}
              </Typography.Paragraph>
            </ProCard>

            <ProCard title="输出摘要" bordered>
              <Space direction="vertical" className="admin-full-input">
                {activeTask.outputUrl ? (
                  <Typography.Link href={activeTask.outputUrl} target="_blank">
                    {activeTask.outputUrl}
                  </Typography.Link>
                ) : null}
                {activeTask.outputUrls.length ? (
                  <Space wrap>
                    {activeTask.outputUrls.map((url, index) => (
                      <Typography.Link key={url} href={url} target="_blank">
                        产物 {index + 1}
                      </Typography.Link>
                    ))}
                  </Space>
                ) : null}
                <Typography.Paragraph copyable className="admin-json-block">
                  {activeTask.outputText || "暂无输出文本"}
                </Typography.Paragraph>
              </Space>
            </ProCard>

            <ProCard title="原始输入" bordered>
              <pre className="admin-json-block">{formatJson(activeTask.input)}</pre>
            </ProCard>

            <ProCard title="原始输出" bordered>
              <pre className="admin-json-block">{formatJson(activeTask.output)}</pre>
            </ProCard>
          </Space>
        ) : null}
      </Drawer>

      <Modal
        title={operation === "refund" ? "确认人工退款" : "确认重新提交任务"}
        open={Boolean(operation)}
        okText={operation === "refund" ? "确认退款" : "确认重试"}
        cancelText="取消"
        confirmLoading={saving}
        onCancel={() => setOperation(null)}
        onOk={submitOperation}
      >
        <Form form={form} layout="vertical">
          <Typography.Paragraph type="secondary">
            {operation === "refund"
              ? `将向用户退回剩余可退款积分 ${activeTask?.refundableCredits ?? 0}。已退回的积分不会重复发放。`
              : "重试会根据原任务输入创建一条新任务，并按当前模型价格重新扣费。"}
          </Typography.Paragraph>
          <Form.Item name="reason" label="操作原因" rules={[{ required: true, min: 4, message: "请填写至少 4 个字的原因" }]}>
            <Input.TextArea rows={3} placeholder="例如：用户反馈生成异常，经核对后处理" />
          </Form.Item>
        </Form>
      </Modal>
    </AdminShell>
  );
}
