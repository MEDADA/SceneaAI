# Product Module Registry

## Template

Template 在本平台中指 **Prompt Engineering Workflow Template**，不是传统视觉模板，也不是固定 UI 卡片。

模板的核心职责是把用户不会写的专业提示词封装成结果导向表单。用户填写简单字段后，系统自动完成：

- 渲染 `inputSchema` 动态表单
- 拼接 `promptTemplate`
- 注入 `systemPrompt` 和 `negativePrompt`
- 声明 `recommendedModelId`
- 声明 `availableModelIds`
- 设置 `defaultParams`
- 估算 `estimatedCredits`
- 调用 Model Gateway
- 记录 GenerationTask

当前 MVP 的模板重点是：

- 提示词模板
- 模型参数模板
- 输出格式模板

视觉模板、版式模板、素材模板不是当前 MVP 核心。小红书、抖音、电商、广告投流等业务场景应归入模板中心，而不是模型广场。

## Model

Model 指厂商真实模型或待接入模型。模型广场是厂商模型市场，展示模型能力、厂商、价格、速度、质量、状态和适用输入输出类型。

模型数据示例：

- 火山方舟 · doubao-seed-1-6-flash
- 火山方舟 · doubao-seed-1-6
- 火山方舟 · Seedream 4.0
- 火山方舟 · Seedance 1.0 Pro
- 火山引擎 · TTS
- 阿里云百炼 · Qwen Plus
- MiniMax · Text 01
- OpenAI · GPT-5.5

模型不应该命名为“小红书爆款标题”“广告投流文案”这类业务场景。这些属于 Template。

当前项目已经完成部分真实 provider 验收，因此不再回退到纯 mock provider。后续新增模型时可以保持 `mock` 作为待接入占位 provider，但已验证可用的火山文本、图片、视频 provider 应继续保留。

## Workspace Relationship

创作工作台应明确展示：

- 当前模板：例如“小红书爆款标题”
- 当前模型：例如“火山方舟 · doubao-seed-1-6-flash”
- 可切换模型：展示厂商、价格、速度、质量
- 预计积分和当前余额

生成链路：

1. 用户选择模板。
2. 工作台根据 inputSchema 渲染动态表单。
3. 用户填写字段。
4. 系统编译 promptTemplate。
5. 编译后的 prompt 写入 GenerationTask 的 input，但不直接作为普通聊天内容暴露给用户。
6. 系统调用 Model Gateway 的 generateContent。
7. 生成成功后保存 GenerationTask。
8. 用户可将结果保存为 Project。
