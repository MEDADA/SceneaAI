# AI创作平台 Codex 研发步骤与任务拆解

> 文档用途：用于放入项目根目录，指导 Codex / 开发团队按阶段推进。  
> 建议文件名：`CODEX_DEVELOPMENT_TASKS.md`

---

## 1. 开发总原则

### 1.1 不要一开始做完整平台

第一阶段只做 MVP，目标是跑通最小商业闭环：

> 用户选择模型或模板 → 查看价格 → 填写内容 → 提交生成 → 扣除积分 → 返回结果 → 保存项目。

暂不做：

- 完整社区
- 模板市场
- 团队协作
- 复杂在线视频编辑器
- App
- 小程序
- 企业后台
- 自研模型训练

---

## 2. 推荐技术栈

### 2.1 前端

- Next.js
- TypeScript
- Tailwind CSS
- shadcn/ui
- Lucide Icons

### 2.2 后端

- Next.js API Routes 或独立 Node.js 服务
- Prisma ORM
- PostgreSQL

### 2.3 文件存储

可选：

- Cloudflare R2
- AWS S3
- 阿里云 OSS
- 腾讯云 COS

### 2.4 队列系统

后续接入真实模型时建议使用：

- Redis
- BullMQ

### 2.5 支付

国内：

- 微信支付
- 支付宝

海外：

- Stripe

### 2.6 AI模型调用

必须通过统一模型网关调用，不要在页面或业务代码里直接调用某个模型厂商 API。

---

## 3. 推荐项目目录结构

```text
ai-creator-platform/
├── app/
│   ├── page.tsx
│   ├── models/
│   │   ├── page.tsx
│   │   └── [id]/
│   │       └── page.tsx
│   ├── templates/
│   │   ├── page.tsx
│   │   └── [id]/
│   │       └── page.tsx
│   ├── workspace/
│   │   └── page.tsx
│   ├── projects/
│   │   └── page.tsx
│   ├── assets/
│   │   └── page.tsx
│   ├── pricing/
│   │   └── page.tsx
│   ├── admin/
│   │   ├── page.tsx
│   │   ├── models/
│   │   └── templates/
│   └── api/
│       ├── models/
│       ├── templates/
│       ├── generate/
│       ├── credits/
│       └── projects/
├── components/
│   ├── layout/
│   ├── model-card.tsx
│   ├── template-card.tsx
│   ├── credit-preview.tsx
│   ├── generation-result.tsx
│   ├── upload-box.tsx
│   ├── workspace/
│   └── ui/
├── lib/
│   ├── model-gateway/
│   │   ├── index.ts
│   │   ├── types.ts
│   │   ├── providers/
│   │   │   ├── mock-provider.ts
│   │   │   ├── text-provider.ts
│   │   │   ├── image-provider.ts
│   │   │   ├── video-provider.ts
│   │   │   └── voice-provider.ts
│   ├── credits/
│   ├── storage/
│   ├── auth/
│   └── prisma.ts
├── prisma/
│   ├── schema.prisma
│   └── seed.ts
├── types/
│   └── index.ts
├── docs/
│   ├── AI_CREATOR_PLATFORM_PRD.md
│   └── CODEX_DEVELOPMENT_TASKS.md
└── README.md
```

---

## 4. 数据库设计

### 4.1 必要数据表

MVP第一版建议包含：

1. User
2. Model
3. Template
4. Project
5. GenerationTask
6. CreditTransaction
7. Asset

---

## 5. Prisma Schema 建议

```prisma
model User {
  id          String   @id @default(cuid())
  email       String?  @unique
  phone       String?  @unique
  name        String?
  avatar      String?
  credits     Int      @default(0)
  role        UserRole @default(USER)
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt

  tasks       GenerationTask[]
  projects    Project[]
  assets      Asset[]
  transactions CreditTransaction[]
}

enum UserRole {
  USER
  ADMIN
}

model Model {
  id            String      @id @default(cuid())
  name          String
  type          ModelType
  provider      String
  description   String?
  pricePerUse   Int
  inputTypes    String[]
  outputType    String
  tags          String[]
  coverImage    String?
  status        ModelStatus @default(ACTIVE)
  isHot         Boolean     @default(false)
  isRecommended Boolean     @default(false)
  createdAt     DateTime    @default(now())
  updatedAt     DateTime    @updatedAt

  templates     Template[]
  tasks         GenerationTask[]
}

enum ModelType {
  IMAGE
  VIDEO
  VOICE
  TEXT
}

enum ModelStatus {
  ACTIVE
  MAINTENANCE
  COMING_SOON
  DISABLED
}

model Template {
  id                 String       @id @default(cuid())
  name               String
  type               ModelType
  category           String
  industry           String?
  description        String?
  recommendedModelId String?
  estimatedCredits   Int
  formSchema         Json
  coverImage         String?
  tags               String[]
  isHot              Boolean      @default(false)
  isRecommended      Boolean      @default(false)
  createdAt          DateTime     @default(now())
  updatedAt          DateTime     @updatedAt

  recommendedModel   Model?       @relation(fields: [recommendedModelId], references: [id])
  tasks              GenerationTask[]
}

model Project {
  id          String   @id @default(cuid())
  userId      String
  title       String
  description String?
  type        ModelType?
  coverImage  String?
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt

  user        User     @relation(fields: [userId], references: [id])
  tasks       GenerationTask[]
  assets      Asset[]
}

model GenerationTask {
  id           String       @id @default(cuid())
  userId       String
  modelId      String
  templateId   String?
  projectId    String?
  status       TaskStatus   @default(PENDING)
  input        Json
  output       Json?
  creditsCost  Int
  errorMessage String?
  createdAt    DateTime     @default(now())
  updatedAt    DateTime     @updatedAt

  user         User         @relation(fields: [userId], references: [id])
  model        Model        @relation(fields: [modelId], references: [id])
  template     Template?    @relation(fields: [templateId], references: [id])
  project      Project?     @relation(fields: [projectId], references: [id])
  transactions CreditTransaction[]
}

enum TaskStatus {
  PENDING
  PROCESSING
  COMPLETED
  FAILED
  CANCELLED
}

model CreditTransaction {
  id          String          @id @default(cuid())
  userId      String
  taskId      String?
  type        CreditTxType
  amount      Int
  reason      String
  createdAt   DateTime        @default(now())

  user        User            @relation(fields: [userId], references: [id])
  task        GenerationTask? @relation(fields: [taskId], references: [id])
}

enum CreditTxType {
  RECHARGE
  CONSUME
  REFUND
  REWARD
  ADMIN_ADJUST
}

model Asset {
  id          String    @id @default(cuid())
  userId      String
  projectId   String?
  type        AssetType
  url         String
  name        String?
  size        Int?
  mimeType    String?
  createdAt   DateTime  @default(now())

  user        User      @relation(fields: [userId], references: [id])
  project     Project?  @relation(fields: [projectId], references: [id])
}

enum AssetType {
  IMAGE
  VIDEO
  AUDIO
  TEXT
  FILE
}
```

---

## 6. 开发阶段拆解

## 阶段 1：搭建项目骨架

### 目标

创建一个可运行的 Next.js 项目，并搭建基础页面。

### Codex 任务 Prompt

```text
我要开发一个 AI 创作平台 MVP，技术栈使用 Next.js、TypeScript、Tailwind CSS、shadcn/ui、Prisma、PostgreSQL。

请先创建项目基础架构，不要接入真实 AI API。

需要包含以下页面：
1. 首页
2. 模型广场
3. 模板中心
4. 创作工作台
5. 我的项目
6. 会员积分页
7. 简单后台页面

设计风格：
- 面向 C 端创作者
- 高级、干净、现代
- 不要太程序员风
- 首页突出“选模型，套模板，一键出作品”

请完成：
- 项目目录结构
- 基础路由
- 全局布局
- 导航栏
- 基础 UI 组件
```

### 验收标准

- 项目可以正常启动。
- 页面路由可以访问。
- 有统一导航。
- 基础 UI 风格统一。

---

## 阶段 2：Mock 数据版本

### 目标

先用假数据跑通完整用户体验。

### Codex 任务 Prompt

```text
请为 AI 创作平台增加 mock 数据版本。

需要实现：
1. 模型 mock 数据，包括图片、视频、语音、文字四类模型。
2. 模板 mock 数据，包括图片、视频、语音、文字四类模板。
3. 模型广场页面展示模型卡片。
4. 模板中心页面展示模板卡片。
5. 支持按类型筛选。
6. 点击模型或模板进入创作工作台。
7. 创作工作台可以显示当前选择的模型、模板、价格和预计积分。
8. 点击生成按钮后，返回 mock 生成结果。

不要接入真实 API。
```

### 模型与模板边界示例

注意：早期可以使用 `mock` provider 跑通 UI，但 Model 的命名仍必须表示真实模型或待接入模型，不能把“小红书爆款标题”“广告投流文案”这类业务场景当作 Model。业务场景应放到 Template。

```ts
export const mockModels = [
  {
    id: "image-fast",
    name: "火山方舟 · Seedream 4.0",
    type: "IMAGE",
    provider: "volcengine-ark-image",
    providerModelId: "doubao-seedream-4-0-250828",
    description: "火山方舟图片生成模型，适合通用文生图和图片参考生成。",
    pricePerUse: 20,
    inputTypes: ["text", "image"],
    outputType: "image",
    tags: ["Seedream", "火山方舟", "文生图"],
    status: "ACTIVE",
    isHot: true,
    isRecommended: true,
  },
  {
    id: "video-product",
    name: "火山方舟 · Seedance 1.0 Pro",
    type: "VIDEO",
    provider: "volcengine-ark-video",
    providerModelId: "doubao-seedance-1-0-pro-250528",
    description: "火山方舟视频生成模型，适合产品展示和短视频动态素材。",
    pricePerUse: 180,
    inputTypes: ["image", "text"],
    outputType: "video",
    tags: ["Seedance", "火山方舟", "视频生成"],
    status: "ACTIVE",
    isHot: true,
    isRecommended: true,
  },
  {
    id: "voice-ad",
    name: "火山引擎 · 广告配音",
    type: "VOICE",
    provider: "volcengine-tts",
    providerModelId: "zh_female_meilinvyou_emo_v2_mars_bigtts",
    description: "火山语音合成音色封装，适合短视频广告配音和品牌旁白。",
    pricePerUse: 8,
    inputTypes: ["text"],
    outputType: "audio",
    tags: ["火山语音", "配音", "TTS"],
    status: "ACTIVE",
    isHot: true,
    isRecommended: false,
  },
  {
    id: "volcengine-doubao-seed-1-6-flash",
    name: "火山方舟 · doubao-seed-1-6-flash",
    type: "TEXT",
    provider: "volcengine-ark-text",
    providerModelId: "doubao-seed-1-6-flash-250615",
    description: "火山方舟文本模型，适合高频内容生产和短文本生成。",
    pricePerUse: 3,
    inputTypes: ["text"],
    outputType: "text",
    tags: ["真实模型", "低成本", "内容运营"],
    status: "ACTIVE",
    isHot: true,
    isRecommended: true,
  }
];
```

### 验收标准

- 模型列表可查看。
- 模板列表可查看。
- 可筛选图片、视频、语音、文字类型。
- 点击模型进入工作台。
- 点击模板进入工作台。
- 工作台显示积分预估。
- 点击生成能返回模拟结果。

---

## 阶段 3：数据库与 Prisma

### 目标

把 mock 数据迁移到数据库。

### Codex 任务 Prompt

```text
请为项目增加 Prisma 和 PostgreSQL 数据库支持。

要求：
1. 使用 Prisma schema 创建 User、Model、Template、Project、GenerationTask、CreditTransaction、Asset 表。
2. 增加 seed.ts，初始化一批模型和模板数据。
3. 模型广场从数据库读取 Model 数据。
4. 模板中心从数据库读取 Template 数据。
5. 创作任务写入 GenerationTask 表。
6. 生成结果可以保存到 Project 表。
```

### 验收标准

- Prisma migration 正常。
- seed 数据正常写入。
- 模型和模板从数据库读取。
- 生成任务能写入数据库。
- 项目能保存。

---

## 阶段 4：积分系统

### 目标

实现用户积分余额、扣费、退款、流水记录。

### Codex 任务 Prompt

```text
请为平台增加积分系统。

要求：
1. User 表有 credits 字段。
2. 每个 Model 有 pricePerUse 字段。
3. 用户点击生成前，前端显示预计消耗积分。
4. 如果积分不足，禁止生成并提示充值。
5. 生成任务开始时先扣积分。
6. 如果任务失败，自动退回积分。
7. 每次积分变动都写入 CreditTransaction 表。
8. 提供积分流水页面。
9. 管理员可以手动给用户增加积分。
```

### 积分逻辑

生成前：

1. 读取当前模型价格。
2. 计算预计消耗。
3. 检查用户余额。
4. 余额不足则拦截。
5. 余额充足则创建任务并扣积分。

任务失败：

1. 更新任务状态为 FAILED。
2. 创建 REFUND 类型积分流水。
3. 给用户退回积分。

### 验收标准

- 余额不足不能生成。
- 生成时扣积分。
- 失败时退积分。
- 积分流水可查。
- 用户余额显示准确。

---

## 阶段 5：统一模型网关

### 目标

实现统一 Model Gateway，为后续接入真实模型做准备。

### Codex 任务 Prompt

```text
请实现统一模型网关 Model Gateway。

要求：
1. 支持 image、video、voice、text 四种模型类型。
2. 不同模型通过 provider 适配器调用。
3. 第一版先实现 mock provider。
4. 所有 provider 必须返回统一结果格式。
5. 创作工作台调用统一 generateContent 方法，不要直接调用具体模型。
6. 后续可以方便增加 OpenAI、Replicate、Runway、ElevenLabs 等 provider。
```

### 推荐接口

```ts
export type GenerateInput = {
  userId: string;
  modelId: string;
  templateId?: string;
  prompt?: string;
  files?: string[];
  params?: Record<string, any>;
};

export type GenerateResult = {
  taskId: string;
  status: "pending" | "processing" | "completed" | "failed";
  outputUrl?: string;
  outputText?: string;
  outputType?: "image" | "video" | "audio" | "text";
  creditsCost: number;
  errorMessage?: string;
};
```

### Provider 接口

```ts
export interface ModelProvider {
  generate(input: GenerateInput): Promise<GenerateResult>;
}
```

### 目录结构

```text
lib/model-gateway/
├── index.ts
├── types.ts
└── providers/
    ├── mock-provider.ts
    ├── text-provider.ts
    ├── image-provider.ts
    ├── video-provider.ts
    └── voice-provider.ts
```

### 验收标准

- 创作工作台只调用统一入口。
- mock provider 能返回假图、假视频、假音频、假文案。
- 后续新增真实模型不需要改页面。

---

## 阶段 6：工作台体验优化

### 目标

让工作台具备可用的 C 端体验。

### Codex 任务 Prompt

```text
请优化创作工作台 UI 和交互。

要求：
1. 采用三栏布局。
2. 左侧显示当前模型、模板、历史任务。
3. 中间显示输入区和生成结果。
4. 右侧显示参数、模型价格、预计积分、当前余额。
5. 支持图片、视频、语音、文字四种创作类型。
6. 不同类型展示不同输入表单。
7. 生成按钮要明显。
8. 增加加载状态、失败状态、空状态。
9. 生成结果支持保存项目、下载、复制文案。
```

### 验收标准

- 页面清楚。
- 操作路径短。
- 积分提示明显。
- 生成状态清楚。
- 结果能保存和下载。

---

## 阶段 7：接入第一个真实模型

### 目标

先接入文字模型，因为成本最低、调试最快。

### 推荐顺序

1. 文字模型
2. 图片模型
3. 语音模型
4. 视频模型

### Codex 任务 Prompt

```text
请在 Model Gateway 中接入第一个真实文字模型 provider。

要求：
1. 保留 mock provider。
2. 新增 text provider。
3. 环境变量读取 API Key。
4. 调用失败时返回统一错误格式。
5. 生成结果写入 GenerationTask。
6. 积分扣费逻辑保持不变。
7. 前端不直接调用模型 API。
```

### 验收标准

- 可通过工作台生成真实文案。
- 失败时有错误提示。
- 积分扣费正常。
- 日志可查。

---

## 阶段 8：文件上传与素材库

### 目标

支持用户上传图片、音频、视频素材，并保存到素材库。

### Codex 任务 Prompt

```text
请为平台增加文件上传和素材库功能。

要求：
1. 支持上传图片、视频、音频文件。
2. 上传后保存 Asset 记录。
3. 文件存储先使用本地开发存储，接口预留 S3/R2/OSS。
4. 素材库页面展示用户上传和AI生成的素材。
5. 创作工作台可以选择素材库中的文件作为输入。
```

### 验收标准

- 可以上传文件。
- 上传文件能在素材库看到。
- 工作台可选用素材。
- 生成结果也能保存为素材。

---

## 阶段 9：后台管理

### 目标

先做简单后台，方便管理模型、模板和用户积分。

### Codex 任务 Prompt

```text
请增加一个简单 Admin 后台。

要求：
1. 只有 ADMIN 用户可以访问。
2. 可以查看模型列表。
3. 可以新增、编辑、下架模型。
4. 可以查看模板列表。
5. 可以新增、编辑、下架模板。
6. 可以查看用户列表。
7. 可以给用户手动增加或扣除积分。
8. 可以查看生成任务列表。
9. 可以查看积分流水。
```

### 验收标准

- 管理员可维护模型。
- 管理员可维护模板。
- 管理员可调整用户积分。
- 任务和流水可查看。

---

## 阶段 10：支付与会员

### 目标

完成商业闭环。

### Codex 任务 Prompt

```text
请为平台增加会员和积分充值系统。

要求：
1. 增加 Pricing 页面。
2. 支持积分包配置。
3. 支持会员套餐配置。
4. 购买成功后给用户增加积分。
5. 保存充值记录。
6. 前端余额不足时跳转充值页。
7. 第一版可先使用 mock payment，后续再接微信支付、支付宝或 Stripe。
```

### 验收标准

- 充值流程可模拟完成。
- 积分能到账。
- 充值记录可查。
- 余额不足能引导充值。

---

## 7. MVP 开发顺序总览

建议按这个顺序推进：

1. 搭项目骨架
2. 做 mock 数据版
3. 做模型广场
4. 做模板中心
5. 做创作工作台
6. 接 Prisma 数据库
7. 做积分系统
8. 做模型网关
9. 接第一个真实文字模型
10. 做文件上传
11. 做素材库
12. 做后台管理
13. 做支付和会员
14. 接图片模型
15. 接语音模型
16. 接视频模型
17. 优化 UI/UX
18. 准备上线测试

---

## 8. 第一周开发任务

### 目标

做出能看的产品原型。

### 必做

- Next.js 项目初始化
- Tailwind 和 shadcn/ui 配置
- 首页
- 模型广场
- 模板中心
- 创作工作台
- mock 数据
- mock 生成

### 暂不做

- 登录
- 支付
- 真实模型
- 数据库复杂逻辑
- 上传文件

---

## 9. 第二周开发任务

### 目标

做出能跑业务逻辑的版本。

### 必做

- Prisma
- PostgreSQL
- User 表
- Model 表
- Template 表
- GenerationTask 表
- CreditTransaction 表
- 积分扣费
- 任务记录
- 项目保存

---

## 10. 第三周开发任务

### 目标

接入真实AI能力。

### 必做

- Model Gateway
- 文字模型接入
- 图片模型接入
- 文件上传
- 素材库
- 真实生成结果保存

---

## 11. 第四周开发任务

### 目标

准备商业闭环和测试。

### 必做

- 会员页
- 积分充值
- mock payment
- 后台管理
- 用户测试
- UI 优化
- 错误处理
- 日志记录
- 上线准备

---

## 12. 可以直接给 Codex 的第一条完整 Prompt

```text
我要开发一个 AI 创作平台 MVP，技术栈使用 Next.js、TypeScript、Tailwind CSS、shadcn/ui、Prisma、PostgreSQL。

平台核心功能：
1. 模型广场：展示图片、视频、语音、文字模型，每个模型有名称、类型、描述、价格、标签、状态、封面图。
2. 模板中心：展示图片、视频、语音、文字模板，每个模板有名称、类型、分类、描述、推荐模型、预计积分、表单字段。
3. 创作工作台：用户可以选择模型和模板，填写输入内容，上传素材，查看预计积分，点击生成。
4. 积分系统：每次生成前显示预计消耗积分，生成任务记录积分消耗。
5. 项目系统：生成结果保存为项目资产。

请先创建项目基础架构，不要接入真实 AI API，先使用 mock 数据和 mock 生成结果跑通完整流程。

请输出：
- 项目目录结构
- Prisma schema
- 页面路由
- 核心组件
- mock 数据
- 创作工作台基础交互
```

---

## 13. 第二条 Prompt：优化 UI

```text
请优化这个 AI 创作平台 MVP 的 UI。

设计风格要求：
- 面向 C 端创作者
- 高级、干净、现代
- 不要太程序员风
- 首页突出“选模型，套模板，一键出作品”
- 模型广场用卡片布局
- 模板中心用分类筛选
- 创作工作台采用三栏布局
- 右侧必须显示当前模型价格、预计消耗积分、当前余额
- 生成按钮要明显
- 页面需要有空状态、加载状态、错误状态

请重点优化：
1. 首页
2. 模型广场
3. 模板中心
4. 创作工作台
```

---

## 14. 第三条 Prompt：积分逻辑

```text
请为平台增加积分系统。

要求：
1. 用户有 credits 字段。
2. 每个模型有 pricePerUse 字段。
3. 用户点击生成前，前端显示预计消耗积分。
4. 如果积分不足，禁止生成并提示充值。
5. 生成任务开始时先扣积分。
6. 如果任务失败，自动退回积分。
7. 每次积分变动都写入 CreditTransaction 表。
8. 后台可以查看用户积分流水。

请实现 API、数据库逻辑和前端提示。
```

---

## 15. 第四条 Prompt：模型网关

```text
请实现统一模型网关 Model Gateway。

要求：
1. 支持 image、video、voice、text 四种模型类型。
2. 不同模型通过 provider 适配器调用。
3. 第一版先实现 mock provider。
4. 所有 provider 必须返回统一结果格式。
5. 创作工作台调用统一 generateContent 方法，不要直接调用具体模型。
6. 后续可以方便增加 OpenAI、Replicate、Runway、ElevenLabs 等 provider。

请设计清晰的接口和目录结构。
```

---

## 16. 第五条 Prompt：接入真实文字模型

```text
请在 Model Gateway 中接入第一个真实文字模型 provider。

要求：
1. 保留 mock provider。
2. 新增真实 text provider。
3. 使用环境变量读取 API Key。
4. 调用失败时返回统一错误格式。
5. 生成结果写入 GenerationTask。
6. 积分扣费逻辑保持不变。
7. 前端不直接调用模型 API。
8. 支持小红书标题、广告文案、短视频脚本这三类文字模板。
```

---

## 17. 第六条 Prompt：图片模型接入

```text
请在 Model Gateway 中增加图片模型 provider。

要求：
1. 支持文生图。
2. 支持图生图的接口预留。
3. 生成结果保存为 Asset。
4. 输出结果可以保存到 Project。
5. 失败时退回积分。
6. 前端工作台支持查看图片结果网格。
7. 支持下载图片。
```

---

## 18. 第七条 Prompt：语音模型接入

```text
请在 Model Gateway 中增加语音模型 provider。

要求：
1. 支持文本转语音。
2. 支持选择音色、语速、情绪。
3. 输出音频文件保存为 Asset。
4. 前端支持音频播放器。
5. 支持下载音频。
6. 失败时退回积分。
```

---

## 19. 第八条 Prompt：视频模型接入

```text
请在 Model Gateway 中增加视频模型 provider。

要求：
1. 支持文生视频。
2. 支持图生视频。
3. 支持视频生成任务异步状态。
4. 输出视频保存为 Asset。
5. 前端支持视频播放器。
6. 支持下载视频。
7. 视频任务耗时较长，需要有 pending、processing、completed、failed 状态。
8. 失败时退回积分。
```

---

## 20. 上线前检查清单

### 产品检查

- 首页表达是否清楚
- 模型是否可见
- 价格是否透明
- 模板是否好用
- 工作台是否简单
- 生成结果是否能保存
- 积分扣费是否清楚

### 技术检查

- API Key 不暴露到前端
- 生成失败会退积分
- 请求有日志
- 错误有提示
- 文件上传有限制
- 后台权限正确
- 数据库有备份方案

### 商业检查

- 积分价格合理
- 免费额度可控
- 高成本模型有限制
- 视频生成有单独高价
- 会员权益清楚
- 充值记录完整

---

## 21. 给 Codex 的工作方式建议

不要一次性让 Codex 完成所有功能。

正确方式：

1. 一次只给一个阶段任务。
2. 每次让 Codex 先列文件修改计划。
3. 让 Codex 改完后运行测试或启动项目。
4. 每完成一个阶段就提交 Git。
5. 不要跳过 mock 版本直接接真实模型。
6. 不要让页面直接调用模型 API。
7. 不要把积分逻辑写死在前端。
8. 不要先做复杂编辑器。

---

## 22. Git 分支建议

```text
main
dev
feature/project-setup
feature/mock-data
feature/model-market
feature/template-center
feature/workspace
feature/prisma-schema
feature/credits
feature/model-gateway
feature/text-provider
feature/image-provider
feature/voice-provider
feature/video-provider
feature/payment
```

---

## 23. 最终目标

第一版 MVP 成功的标准不是功能多，而是跑通这条路径：

> 用户注册 → 领取积分 → 选择模型或模板 → 看到价格 → 生成内容 → 扣除积分 → 保存结果 → 下载作品 → 积分不足时充值。

只要这条链路跑通，就可以开始找真实用户测试。
