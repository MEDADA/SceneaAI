# 后台运营管理技术方案

## 1. 技术栈决策

后台是传统运营管理系统，优先追求表格、表单、筛选、弹窗、权限菜单、批量操作和 CRUD 开发效率，不沿用前台创作页的手写组件方式。

| 层级 | 选择 | 原因 |
|---|---|---|
| 应用框架 | Next.js App Router | 保持 monorepo 内技术一致，支持服务端数据读取、路由拆分和后续 API/Server Action。 |
| UI 框架 | Ant Design v5 | 传统后台成熟度高，表格、表单、筛选、弹窗、菜单、状态组件完整。 |
| 后台效率组件 | Ant Design ProComponents | 用 ProCard、StatisticCard、后续 ProTable / ProForm 快速构建运营页面。 |
| 图标 | `@ant-design/icons` | 和 Ant Design 视觉体系一致。 |
| SSR 样式注册 | `@ant-design/nextjs-registry` | 避免 Next.js 下 Ant Design CSS-in-JS 首屏样式闪烁。 |
| 数据访问 | Prisma Client | 当前复用 MVP 数据库，后续抽到 `packages/database`。 |

## 2. 项目结构

```text
ai-codex/
├── app/                  # 当前用户前台，后续可迁移为 apps/web
├── apps/
│   └── admin/            # 独立后台运营管理项目
│       ├── app/
│       ├── components/
│       ├── lib/
│       └── docs/
├── prisma/               # 当前共享数据库 schema
└── package.json          # monorepo workspace 入口
```

## 3. 启动方式

```bash
npm run dev:web
npm run dev:admin
```

默认端口：

- 前台：`http://127.0.0.1:3000`
- 后台：`http://127.0.0.1:3001`

## 4. 后台页面开发规范

新后台页面默认使用以下组件组合：

- 列表页：`ProTable` 或 Ant Design `Table`
- 表单页：`ProForm`
- 信息卡片：`ProCard`
- 指标卡：`StatisticCard`
- 弹窗：`Modal` / `Drawer`
- 筛选：`Form` / `ProTable` search
- 批量操作：`Table rowSelection` + 顶部操作栏

只有在 Ant Design 无法满足视觉或交互时，才写自定义 CSS。

## 5. 数据访问

当前阶段后台复用同一套 Prisma schema 和本地 SQLite 数据库，用于快速查看 MVP 运营数据。

后续演进：

1. 新增 `packages/database`，统一导出 Prisma Client、schema 类型和数据访问函数。
2. 后台只通过 Server Component、Server Action 或 API 访问数据库。
3. 生产环境将 SQLite 切换为 PostgreSQL。

## 6. 前后台边界

前台项目不得继续新增：

- `/admin` 页面
- `/api/admin/*`
- 后台导航入口
- 运营编辑组件

后台项目负责：

- 模型管理
- 模板管理
- 任务监控
- 用户与积分流水
- 素材和项目的运营视图

## 7. 近期开发顺序

1. 建立独立后台项目和 monorepo scripts。
2. 接入 Ant Design / ProComponents，形成传统后台骨架。
3. 迁移前台内置后台看板能力到 `apps/admin`。
4. 抽出 `packages/database`，减少前后台重复 Prisma 连接。
5. 增加后台登录与角色权限。
6. 增加模型/模板编辑页。

## 8. 安全要求

- 后台必须有登录鉴权后才能进入生产环境。
- 后台调整积分必须写入 `CreditTransaction`。
- 人工退款、失败重试和余额调整必须写入 `AdminAuditLog`。
- 人工退款按剩余可退款金额执行，必须防止重复或超额退款。
- 支付订单保存套餐快照和 30 分钟支付有效期；前后台读取时收敛待支付超时状态；积分到账必须通过订单状态原子抢占，防止过期支付或支付回调重试造成重复发放。
- mock payment 只允许开发环境使用，生产环境必须禁用。
- 模型 API Key 只能存在服务端环境变量。
- 模板编辑必须保留版本或变更记录。
