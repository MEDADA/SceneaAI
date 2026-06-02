"use client";

import Link from "next/link";
import {
  AppstoreOutlined,
  BarsOutlined,
  DatabaseOutlined,
  FileTextOutlined,
  RobotOutlined,
  ShoppingCartOutlined,
  TeamOutlined
} from "@ant-design/icons";
import { ProCard, StatisticCard } from "@ant-design/pro-components";
import { Button, List, Space, Table, Tag, Typography } from "antd";
import type { ColumnsType } from "antd/es/table";
import { AdminShell } from "@/components/admin-shell";

type AdminTaskRow = {
  id: string;
  createdAt: string;
  userName: string;
  modelName: string;
  modelType: string;
  provider: string;
  status: string;
  creditsCost: number;
};

type AdminTransactionRow = {
  id: string;
  createdAt: string;
  userName: string;
  amount: number;
  balanceAfter: number;
  reason: string;
  taskStatus: string | null;
  taskModelId: string | null;
};

export type AdminDashboardData = {
  stats: {
    users: number;
    activeModels: number;
    templates: number;
    tasks: number;
    assets: number;
    projects: number;
    orders: number;
  };
  recentTasks: AdminTaskRow[];
  recentTransactions: AdminTransactionRow[];
};

const statusMeta: Record<string, { label: string; color: string }> = {
  PENDING: { label: "排队中", color: "processing" },
  PROCESSING: { label: "生成中", color: "blue" },
  COMPLETED: { label: "已完成", color: "success" },
  FAILED: { label: "失败", color: "error" },
};

const taskColumns: ColumnsType<AdminTaskRow> = [
  {
    title: "时间",
    dataIndex: "createdAt",
    width: 170,
    render: (value: string) => new Date(value).toLocaleString("zh-CN"),
  },
  {
    title: "用户",
    dataIndex: "userName",
    width: 160,
    ellipsis: true,
  },
  {
    title: "模型",
    dataIndex: "modelName",
    render: (_, row) => (
      <Space direction="vertical" size={0}>
        <Typography.Text strong>{row.modelName}</Typography.Text>
        <Typography.Text type="secondary" className="admin-table-subtext">
          {row.provider} · {row.modelType}
        </Typography.Text>
      </Space>
    ),
  },
  {
    title: "状态",
    dataIndex: "status",
    width: 110,
    render: (status: string) => {
      const meta = statusMeta[status] ?? { label: status, color: "default" };
      return <Tag color={meta.color}>{meta.label}</Tag>;
    },
  },
  {
    title: "积分",
    dataIndex: "creditsCost",
    width: 90,
    align: "right",
  },
];

export function AdminDashboard({ data }: { data: AdminDashboardData }) {
  return (
    <AdminShell
      title="后台运营管理"
      description="传统后台骨架：Ant Design + ProComponents · 独立端口 3001"
    >
      <StatisticCard.Group className="admin-stat-group" direction="row">
        <StatisticCard statistic={{ title: "用户", value: data.stats.users, icon: <TeamOutlined /> }} />
        <StatisticCard statistic={{ title: "真实模型", value: data.stats.activeModels, icon: <RobotOutlined /> }} />
        <StatisticCard statistic={{ title: "工作流模板", value: data.stats.templates, icon: <FileTextOutlined /> }} />
        <StatisticCard statistic={{ title: "生成任务", value: data.stats.tasks, icon: <BarsOutlined /> }} />
        <StatisticCard statistic={{ title: "素材", value: data.stats.assets, icon: <DatabaseOutlined /> }} />
        <StatisticCard statistic={{ title: "项目", value: data.stats.projects, icon: <AppstoreOutlined /> }} />
        <StatisticCard statistic={{ title: "订单", value: data.stats.orders, icon: <ShoppingCartOutlined /> }} />
      </StatisticCard.Group>

      <div className="admin-grid">
        <ProCard
          title="最近生成任务"
          subTitle="用于运营排障、模型质量观察和消耗追踪"
          headerBordered
          extra={<Button size="small" href="/tasks">查看全部</Button>}
        >
          <Table
            rowKey="id"
            columns={taskColumns}
            dataSource={data.recentTasks}
            pagination={false}
            size="middle"
            scroll={{ x: 760 }}
          />
        </ProCard>

        <ProCard
          title="积分流水"
          subTitle="扣费、退款与后台调整记录"
          headerBordered
          extra={<Link href="/credits">查看全部</Link>}
        >
          <List
            itemLayout="vertical"
            dataSource={data.recentTransactions}
            renderItem={(tx) => (
              <List.Item key={tx.id} className="admin-ledger-item">
                <div className="admin-ledger-top">
                  <Space direction="vertical" size={0}>
                    <Typography.Text strong>{tx.userName}</Typography.Text>
                    <Typography.Text type="secondary" className="admin-table-subtext">
                      {new Date(tx.createdAt).toLocaleString("zh-CN")}
                    </Typography.Text>
                  </Space>
                  <Typography.Text strong type={tx.amount >= 0 ? "success" : "danger"}>
                    {tx.amount >= 0 ? "+" : ""}
                    {tx.amount}
                  </Typography.Text>
                </div>
                <Typography.Paragraph className="admin-ledger-reason">{tx.reason}</Typography.Paragraph>
                <Space size={6} wrap>
                  <Tag>余额 {tx.balanceAfter}</Tag>
                  {tx.taskModelId ? <Tag color="purple">{tx.taskModelId}</Tag> : null}
                  {tx.taskStatus ? <Tag>{statusMeta[tx.taskStatus]?.label ?? tx.taskStatus}</Tag> : null}
                </Space>
              </List.Item>
            )}
          />
        </ProCard>
      </div>
    </AdminShell>
  );
}
