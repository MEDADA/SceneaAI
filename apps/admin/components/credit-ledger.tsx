"use client";

import { useMemo, useState } from "react";
import { ProCard, ProTable, type ProColumns } from "@ant-design/pro-components";
import { Button, Descriptions, Drawer, Space, Tag, Typography } from "antd";
import { AdminShell } from "@/components/admin-shell";

export type AdminCreditLedgerRow = {
  id: string;
  userId: string;
  userName: string;
  userEmail: string | null;
  userCredits: number;
  taskId: string | null;
  taskStatus: string | null;
  taskModelId: string | null;
  taskModelName: string | null;
  taskModelType: string | null;
  taskProvider: string | null;
  taskTemplateId: string | null;
  taskCreditsCost: number | null;
  taskErrorMessage: string | null;
  taskCreatedAt: string | null;
  type: string;
  amount: number;
  balanceAfter: number;
  reason: string;
  createdAt: string;
};

const transactionTypeMeta: Record<string, { label: string; color: string }> = {
  CONSUME: { label: "扣费", color: "purple" },
  REFUND: { label: "退款", color: "green" },
  PARTIAL_REFUND: { label: "差额退款", color: "cyan" },
  TOP_UP: { label: "充值", color: "blue" },
  ADMIN_ADJUST: { label: "后台调整", color: "orange" },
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

function formatTime(value: string | null) {
  return value ? new Date(value).toLocaleString("zh-CN") : "-";
}

function TypeTag({ type }: { type: string }) {
  const meta = transactionTypeMeta[type] ?? { label: type, color: "default" };
  return <Tag color={meta.color}>{meta.label}</Tag>;
}

function StatusTag({ status }: { status: string | null }) {
  if (!status) return <Tag>无任务</Tag>;
  const meta = statusMeta[status] ?? { label: status, color: "default" };
  return <Tag color={meta.color}>{meta.label}</Tag>;
}

export function CreditLedger({ transactions }: { transactions: AdminCreditLedgerRow[] }) {
  const [activeTransaction, setActiveTransaction] = useState<AdminCreditLedgerRow | null>(null);

  const transactionTypeOptions = useMemo(() => {
    return Array.from(new Set(transactions.map((transaction) => transaction.type))).reduce<Record<string, { text: string }>>(
      (acc, type) => {
        acc[type] = { text: transactionTypeMeta[type]?.label ?? type };
        return acc;
      },
      {},
    );
  }, [transactions]);

  const modelTypeOptions = useMemo(() => {
    return Array.from(new Set(transactions.map((transaction) => transaction.taskModelType).filter(Boolean))).reduce<
      Record<string, { text: string }>
    >((acc, type) => {
      if (type) acc[type] = { text: typeLabels[type] ?? type };
      return acc;
    }, {});
  }, [transactions]);

  const columns: ProColumns<AdminCreditLedgerRow>[] = [
    {
      title: "流水",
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
      title: "类型",
      dataIndex: "type",
      width: 100,
      valueType: "select",
      valueEnum: transactionTypeOptions,
      render: (_, row) => <TypeTag type={row.type} />,
    },
    {
      title: "用户",
      dataIndex: "userName",
      width: 180,
      ellipsis: true,
      render: (_, row) => (
        <Space direction="vertical" size={2}>
          <Typography.Text>{row.userName}</Typography.Text>
          <Typography.Text type="secondary" className="admin-table-subtext">
            当前余额 {row.userCredits}
          </Typography.Text>
        </Space>
      ),
    },
    {
      title: "变动",
      dataIndex: "amount",
      width: 110,
      search: false,
      sorter: (a, b) => a.amount - b.amount,
      render: (_, row) => (
        <Typography.Text strong type={row.amount >= 0 ? "success" : "danger"}>
          {row.amount >= 0 ? "+" : ""}
          {row.amount}
        </Typography.Text>
      ),
    },
    {
      title: "余额",
      dataIndex: "balanceAfter",
      width: 100,
      search: false,
      sorter: (a, b) => a.balanceAfter - b.balanceAfter,
    },
    {
      title: "关联任务",
      dataIndex: "taskId",
      width: 280,
      render: (_, row) => (
        <Space direction="vertical" size={2}>
          <Typography.Text copyable={Boolean(row.taskId)}>{row.taskId || "-"}</Typography.Text>
          <Typography.Text type="secondary" className="admin-table-subtext">
            {row.taskModelName ? `${row.taskProvider} · ${row.taskModelName}` : "无关联模型"}
          </Typography.Text>
        </Space>
      ),
    },
    {
      title: "任务类型",
      dataIndex: "taskModelType",
      width: 100,
      valueType: "select",
      valueEnum: modelTypeOptions,
      render: (_, row) => (row.taskModelType ? <Tag color="purple">{typeLabels[row.taskModelType] ?? row.taskModelType}</Tag> : "-"),
    },
    {
      title: "任务状态",
      dataIndex: "taskStatus",
      width: 110,
      valueType: "select",
      valueEnum: {
        PENDING: { text: "排队中" },
        PROCESSING: { text: "生成中" },
        COMPLETED: { text: "已完成" },
        FAILED: { text: "失败" },
      },
      render: (_, row) => <StatusTag status={row.taskStatus} />,
    },
    {
      title: "原因",
      dataIndex: "reason",
      width: 260,
      ellipsis: true,
    },
    {
      title: "操作",
      valueType: "option",
      width: 90,
      render: (_, row) => [<Button key="detail" type="link" onClick={() => setActiveTransaction(row)}>详情</Button>],
    },
  ];

  return (
    <AdminShell
      title="积分流水"
      description="查看扣费、自动退款、人工退款和后台余额调整记录；高风险操作统一保留审计日志。"
      actions={<Button>导出流水</Button>}
    >
      <ProCard className="admin-management-card" bordered={false}>
        <ProTable<AdminCreditLedgerRow>
          rowKey="id"
          columns={columns}
          dataSource={transactions}
          search={{ labelWidth: "auto" }}
          pagination={{ pageSize: 12, showSizeChanger: true }}
          scroll={{ x: 1500 }}
          request={async (params) => {
            const keyword = typeof params.id === "string" ? params.id : "";
            const filtered = transactions.filter((transaction) => {
              const keywordMatched =
                !keyword ||
                includesText(transaction.id, keyword) ||
                includesText(transaction.taskId, keyword) ||
                includesText(transaction.userName, keyword) ||
                includesText(transaction.userEmail, keyword) ||
                includesText(transaction.reason, keyword) ||
                includesText(transaction.taskModelName, keyword);
              const typeMatched = !params.type || transaction.type === params.type;
              const modelTypeMatched = !params.taskModelType || transaction.taskModelType === params.taskModelType;
              const taskStatusMatched = !params.taskStatus || transaction.taskStatus === params.taskStatus;
              return keywordMatched && typeMatched && modelTypeMatched && taskStatusMatched;
            });

            return { data: filtered, success: true, total: filtered.length };
          }}
          toolbar={{
            title: "最近 200 条积分流水",
            tooltip: "用于核对生成扣费、失败退款和用户余额变化。",
          }}
        />
      </ProCard>

      <Drawer
        title="流水详情"
        width={760}
        open={Boolean(activeTransaction)}
        onClose={() => setActiveTransaction(null)}
        destroyOnClose
      >
        {activeTransaction ? (
          <Space direction="vertical" size={18} className="admin-full-input">
            <Descriptions bordered column={2} size="small">
              <Descriptions.Item label="流水 ID" span={2}>{activeTransaction.id}</Descriptions.Item>
              <Descriptions.Item label="类型"><TypeTag type={activeTransaction.type} /></Descriptions.Item>
              <Descriptions.Item label="变动">
                <Typography.Text strong type={activeTransaction.amount >= 0 ? "success" : "danger"}>
                  {activeTransaction.amount >= 0 ? "+" : ""}
                  {activeTransaction.amount}
                </Typography.Text>
              </Descriptions.Item>
              <Descriptions.Item label="变动后余额">{activeTransaction.balanceAfter}</Descriptions.Item>
              <Descriptions.Item label="用户当前余额">{activeTransaction.userCredits}</Descriptions.Item>
              <Descriptions.Item label="用户" span={2}>
                {activeTransaction.userName} {activeTransaction.userEmail ? `(${activeTransaction.userEmail})` : ""}
              </Descriptions.Item>
              <Descriptions.Item label="创建时间" span={2}>{formatTime(activeTransaction.createdAt)}</Descriptions.Item>
              <Descriptions.Item label="原因" span={2}>{activeTransaction.reason}</Descriptions.Item>
            </Descriptions>

            <ProCard title="关联任务" bordered>
              <Descriptions bordered column={2} size="small">
                <Descriptions.Item label="任务 ID" span={2}>{activeTransaction.taskId || "-"}</Descriptions.Item>
                <Descriptions.Item label="任务状态"><StatusTag status={activeTransaction.taskStatus} /></Descriptions.Item>
                <Descriptions.Item label="任务扣费">{activeTransaction.taskCreditsCost ?? "-"}</Descriptions.Item>
                <Descriptions.Item label="模型" span={2}>{activeTransaction.taskModelName || "-"}</Descriptions.Item>
                <Descriptions.Item label="Provider">{activeTransaction.taskProvider || "-"}</Descriptions.Item>
                <Descriptions.Item label="模型类型">
                  {activeTransaction.taskModelType ? typeLabels[activeTransaction.taskModelType] ?? activeTransaction.taskModelType : "-"}
                </Descriptions.Item>
                <Descriptions.Item label="模板" span={2}>{activeTransaction.taskTemplateId || "-"}</Descriptions.Item>
                <Descriptions.Item label="任务创建时间" span={2}>{formatTime(activeTransaction.taskCreatedAt)}</Descriptions.Item>
                <Descriptions.Item label="失败原因" span={2}>{activeTransaction.taskErrorMessage || "-"}</Descriptions.Item>
              </Descriptions>
            </ProCard>
          </Space>
        ) : null}
      </Drawer>
    </AdminShell>
  );
}
