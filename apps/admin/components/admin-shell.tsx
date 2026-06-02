"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarsOutlined,
  CreditCardOutlined,
  DashboardOutlined,
  FileTextOutlined,
  SafetyCertificateOutlined,
  ShoppingCartOutlined,
  PayCircleOutlined,
  RobotOutlined,
  TeamOutlined,
} from "@ant-design/icons";
import { Button, ConfigProvider, Layout, Menu, Space, Typography, theme } from "antd";
import { useEffect, useState, type ReactNode } from "react";

const adminMenuItems = [
  { key: "/", icon: <DashboardOutlined />, label: <Link href="/">数据看板</Link> },
  { key: "/models", icon: <RobotOutlined />, label: <Link href="/models">模型管理</Link> },
  { key: "/templates", icon: <FileTextOutlined />, label: <Link href="/templates">模板管理</Link> },
  { key: "/pricing", icon: <PayCircleOutlined />, label: <Link href="/pricing">套餐价格</Link> },
  { key: "/orders", icon: <ShoppingCartOutlined />, label: <Link href="/orders">支付订单</Link> },
  { key: "/tasks", icon: <BarsOutlined />, label: <Link href="/tasks">任务监控</Link> },
  { key: "/credits", icon: <CreditCardOutlined />, label: <Link href="/credits">积分流水</Link> },
  { key: "/users", icon: <TeamOutlined />, label: <Link href="/users">用户管理</Link> },
  { key: "/audits", icon: <SafetyCertificateOutlined />, label: <Link href="/audits">操作审计</Link> },
];

function selectedKey(pathname: string) {
  if (pathname.startsWith("/models")) return "/models";
  if (pathname.startsWith("/templates")) return "/templates";
  if (pathname.startsWith("/pricing")) return "/pricing";
  if (pathname.startsWith("/orders")) return "/orders";
  if (pathname.startsWith("/tasks")) return "/tasks";
  if (pathname.startsWith("/credits")) return "/credits";
  if (pathname.startsWith("/users")) return "/users";
  if (pathname.startsWith("/audits")) return "/audits";
  return "/";
}

export function AdminShell({
  title,
  description,
  actions,
  children,
}: {
  title: string;
  description: string;
  actions?: ReactNode;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const [mounted, setMounted] = useState(false);
  const selectedKeys = [selectedKey(pathname)];

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return (
      <div className="admin-boot-skeleton">
        <div className="admin-boot-sider" />
        <div className="admin-boot-main">
          <div className="admin-boot-title" />
          <div className="admin-boot-line" />
          <div className="admin-boot-panel" />
        </div>
      </div>
    );
  }

  return (
    <ConfigProvider
      theme={{
        algorithm: theme.defaultAlgorithm,
        token: {
          colorPrimary: "#7c3aed",
          colorInfo: "#5b8ff9",
          borderRadius: 14,
          fontFamily: 'Inter, "PingFang SC", "Microsoft YaHei", sans-serif',
        },
        components: {
          Layout: {
            siderBg: "rgba(255, 255, 255, 0.76)",
            bodyBg: "transparent",
            headerBg: "rgba(255, 255, 255, 0.7)",
          },
          Menu: {
            itemBorderRadius: 12,
          },
          Card: {
            borderRadiusLG: 20,
          },
        },
      }}
    >
      <Layout className="admin-shell">
        <Layout.Sider width={236} className="admin-sider">
          <Link href="/" className="admin-brand">
            <span className="admin-brand-mark">AI</span>
            <span>
              <Typography.Text strong>Generation Hub</Typography.Text>
              <Typography.Text type="secondary" className="admin-brand-subtitle">
                运营后台
              </Typography.Text>
            </span>
          </Link>
          <Menu mode="inline" selectedKeys={selectedKeys} items={adminMenuItems} />
        </Layout.Sider>

        <Layout>
          <Layout.Header className="admin-header">
            <div>
              <Typography.Title level={3} className="admin-title">
                {title}
              </Typography.Title>
              <Typography.Text type="secondary">{description}</Typography.Text>
            </div>
            <Space>
              {actions ?? (
                <>
                  <Button>导出数据</Button>
                  <Button type="primary">新建运营配置</Button>
                </>
              )}
            </Space>
            <div className="admin-mobile-nav">
              <Menu mode="horizontal" selectedKeys={selectedKeys} items={adminMenuItems} />
            </div>
          </Layout.Header>

          <Layout.Content className="admin-content">{children}</Layout.Content>
        </Layout>
      </Layout>
    </ConfigProvider>
  );
}
