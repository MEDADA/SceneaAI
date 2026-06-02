"use client";

import { useState } from "react";
import { ProCard, ProTable, type ProColumns } from "@ant-design/pro-components";
import { Descriptions, Drawer, Tag, Typography } from "antd";
import { AdminShell } from "@/components/admin-shell";

export type AdminAuditLogRow = {
  id: string;
  actorId: string;
  action: string;
  targetType: string;
  targetId: string;
  userId: string | null;
  userName: string | null;
  taskId: string | null;
  taskStatus: string | null;
  taskModelId: string | null;
  reason: string;
  metadata: Record<string, unknown>;
  createdAt: string;
};

const actionLabels: Record<string, string> = {
  TASK_MANUAL_REFUND: "人工退款",
  TASK_RETRY: "失败重试",
  USER_CREDIT_ADJUST: "积分调整",
  ORDER_MOCK_PAID: "模拟支付到账",
  ORDER_MANUAL_PAID: "人工确认到账",
  ORDER_PAYMENT_CALLBACK: "支付回调到账",
  ORDER_CANCELLED: "取消订单",
  IMAGE_OUTPUT_SHORTFALL_REFUND: "图片少图补偿",
};

export function AuditLog({ logs }: { logs: AdminAuditLogRow[] }) {
  const [activeLog, setActiveLog] = useState<AdminAuditLogRow | null>(null);
  const columns: ProColumns<AdminAuditLogRow>[] = [
    { title: "时间", dataIndex: "createdAt", width: 180, search: false, render: (_, row) => new Date(row.createdAt).toLocaleString("zh-CN") },
    { title: "动作", dataIndex: "action", width: 140, render: (_, row) => <Tag color="purple">{actionLabels[row.action] || row.action}</Tag> },
    { title: "操作者", dataIndex: "actorId", width: 140 },
    { title: "目标类型", dataIndex: "targetType", width: 140 },
    { title: "目标 ID", dataIndex: "targetId", width: 260, copyable: true },
    { title: "用户", dataIndex: "userName", width: 160, render: (_, row) => row.userName || "-" },
    { title: "原因", dataIndex: "reason", width: 260, ellipsis: true },
    { title: "操作", valueType: "option", width: 90, render: (_, row) => [<Typography.Link key="detail" onClick={() => setActiveLog(row)}>详情</Typography.Link>] },
  ];

  return (
    <AdminShell title="操作审计" description="记录后台高风险操作的操作者、目标、原因和关键变更，便于后续核对与追责。">
      <ProCard className="admin-management-card" bordered={false}>
        <ProTable<AdminAuditLogRow>
          rowKey="id"
          columns={columns}
          dataSource={logs}
          search={{ labelWidth: "auto" }}
          pagination={{ pageSize: 15, showSizeChanger: true }}
          scroll={{ x: 1450 }}
          toolbar={{ title: "最近 300 条后台操作" }}
        />
      </ProCard>
      <Drawer title="审计详情" width={700} open={Boolean(activeLog)} onClose={() => setActiveLog(null)} destroyOnClose>
        {activeLog ? (
          <Descriptions bordered column={1} size="small">
            <Descriptions.Item label="审计 ID">{activeLog.id}</Descriptions.Item>
            <Descriptions.Item label="动作">{actionLabels[activeLog.action] || activeLog.action}</Descriptions.Item>
            <Descriptions.Item label="操作者">{activeLog.actorId}</Descriptions.Item>
            <Descriptions.Item label="目标">{activeLog.targetType} · {activeLog.targetId}</Descriptions.Item>
            <Descriptions.Item label="用户">{activeLog.userName || activeLog.userId || "-"}</Descriptions.Item>
            <Descriptions.Item label="任务">{activeLog.taskId || "-"}</Descriptions.Item>
            <Descriptions.Item label="原因">{activeLog.reason}</Descriptions.Item>
            <Descriptions.Item label="时间">{new Date(activeLog.createdAt).toLocaleString("zh-CN")}</Descriptions.Item>
            <Descriptions.Item label="元数据">
              <pre className="admin-json-block">{JSON.stringify(activeLog.metadata, null, 2)}</pre>
            </Descriptions.Item>
          </Descriptions>
        ) : null}
      </Drawer>
    </AdminShell>
  );
}
