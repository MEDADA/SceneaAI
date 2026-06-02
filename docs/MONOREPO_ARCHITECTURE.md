# Monorepo Architecture

## 当前决策

后台运营管理从用户前台拆分为独立项目，放在 `apps/admin`。当前前台仍保留在仓库根目录，以避免一次性移动大量代码影响已经可试用的 MVP 主链路。

这是一种过渡型 monorepo：

- 用户前台：仓库根目录，继续服务 `http://127.0.0.1:3000`
- 运营后台：`apps/admin`，服务 `http://127.0.0.1:3001`，使用 Ant Design v5 + ProComponents 快速开发传统后台
- 数据层：暂时复用根目录 `prisma/schema.prisma`

## 为什么不继续把后台放在前台项目里

后台和前台的产品目标、权限边界、信息架构和页面复杂度都不同。继续把后台塞进前台项目会导致：

- 普通用户导航混入内部运营入口
- 模型/模板编辑能力和用户创作体验耦合
- 权限控制边界不清
- 后续技术栈调整成本变高

## 下一步演进

建议分三步继续：

1. `apps/admin` 完成运营看板、模型管理、模板管理和积分流水。
2. 新增 `packages/database`，共享 Prisma Client 和查询函数。
3. 补齐后台登录、角色权限、ProTable 列表页和 ProForm 编辑页。
4. 在稳定后把当前前台迁移到 `apps/web`，形成标准结构：

```text
apps/
├── web/
└── admin/
packages/
├── database/
└── config/
```
