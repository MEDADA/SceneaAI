# 多模态模型接入方案

> 目标：先用火山引擎体验额度跑通真实生成链路，再保留扩展到阿里百炼、MiniMax、Kling、Runway、ElevenLabs、OpenAI 等 provider 的空间。

## 1. 接入原则

1. 前端永远只调用平台自己的 `generateContent` / `/api/generate`，不直连任何模型厂商。
2. `Model.provider` 决定走哪个 provider，例如 `volcengine-ark`、`volcengine-tts`、`mock`。
3. 每个 provider 返回统一 `GenerateResult`。
4. 积分逻辑保持在平台侧：生成前检查、生成开始扣费、失败自动退款、成功写入 `GenerationTask`。
5. 视频、3D、长音频等异步任务需要支持 `PROCESSING` 状态和轮询查询。
6. API Key 只放 `.env`，不写进源码、不提交 Git。

## 2. 推荐接入顺序

### 第一阶段：火山引擎优先

| 顺序 | 方向 | 推荐 provider | 推荐模型/能力 | 适合 MVP 的原因 |
|---:|---|---|---|---|
| 1 | 文字 | `volcengine-ark-text` | 豆包文本生成 / 方舟 Chat 或 Responses API | 成本低，容易验证积分扣费和结果保存 |
| 2 | 图片 | `volcengine-ark-image` | Seedream 4.0/5.0 系列 | 覆盖文生图、图生图、商品图、海报图 |
| 3 | 语音 | `volcengine-tts` | 豆包语音合成 / 火山 TTS | 国内中文配音效果和成本较适合运营场景 |
| 4 | 视频 | `volcengine-ark-video` | Doubao Seedance 2.0 系列 | 视频成本高且异步，放在前三条链路稳定后接 |

### 第二阶段：国内备选与补充

| 方向 | 推荐厂商/模型 | 用途 |
|---|---|---|
| 文字 | 阿里百炼 Qwen3/Qwen3.5、MiniMax M2 | 文案质量对比、备用 provider、价格对比 |
| 图片 | 阿里百炼 Qwen-Image / Wan Image、Kling Image / Kolors | 商品图、中文海报、图像编辑补充 |
| 视频 | Kling、MiniMax Hailuo、阿里 Wan/Hailuo 接口 | 对比视频动效、人物一致性、图生视频质量 |
| 语音 | MiniMax Speech、阿里 CosyVoice、ElevenLabs | 语音情绪、长文本、声音克隆、海外语音 |

## 3. 各方向模型建议

## 3.1 文字模型

### 火山首选

- 豆包文本生成：小红书标题、种草正文、抖音脚本、广告投流文案、商品卖点提炼。
- 接口建议：优先使用火山方舟 Chat API 或 Responses API。
- 平台模型建议只使用真实厂商模型名或 endpoint 名，例如：
  - `volcengine-doubao-seed-1-6-flash`
  - `volcengine-doubao-seed-1-6`

小红书标题、种草正文、抖音脚本、广告投流文案、商品卖点提炼应作为 Template，不应作为 Model。

### 备选

- 阿里百炼 Qwen3-Max/Qwen3.5-Plus/Qwen3.5-Flash：适合中文文案、结构化输出和低成本版本。
- MiniMax M2：适合中文内容、角色表达和较强长文能力。
- OpenAI GPT 系列：作为质量标杆和海外备用链路。

### MVP 接入策略

先接 5 个文字模板：

1. 小红书爆款标题
2. 小红书种草文案
3. 抖音短视频脚本
4. 广告投流文案
5. 商品卖点提炼

成功标准：

- 能生成真实文案。
- 失败自动退款。
- 结果保存为 `GenerationTask`。
- 一键保存为 `Project`。

## 3.2 图片模型

### 火山首选

- Seedream 4.0/5.0 系列。
- 适合：文生图、图生图、商品主图、社媒封面、海报背景。
- 平台模型建议只使用真实厂商模型名或 endpoint 名，例如：
  - `image-fast`：火山方舟 · Seedream 4.0
  - `image-pro`：火山方舟 · Seedream 4.5
  - `image-seedream-5-lite`：火山方舟 · Seedream 5.0 Lite

### 备选

- 阿里百炼 Qwen-Image / Qwen-Image-Edit / Wan Image：中文海报、图像编辑、商品场景。
- Kling Image / Kolors：风格化、人物和视频工作流衔接。
- OpenAI GPT Image：文字渲染、复杂编辑和海外质量标杆。

### MVP 接入策略

先做 4 个图片模板：

1. 小红书封面
2. 商品主图
3. 美业投流图
4. 餐饮海报

成功标准：

- 返回图片 URL 或 base64 后保存为 `Asset`。
- 工作台“生成数量”表示独立候选图数量；Seedream provider 按数量发起独立单图请求，不使用 OpenAI 风格的 `n` 参数。
- 任一候选请求失败时整单失败并自动退款，避免少图多扣。
- 结果卡片支持预览、下载、保存项目。
- 图像生成失败自动退积分。

## 3.3 视频模型

### 火山首选

- Doubao Seedance 2.0 系列。
- 适合：文生视频、图生视频、产品展示、短片分镜。
- 视频生成应作为异步任务处理。
- 平台模型建议只使用真实厂商模型名或 endpoint 名，例如：
  - `video-product`：火山方舟 · Seedance 1.0 Pro
  - `video-storyboard`：火山方舟 · Seedance 1.0 Pro 分镜工作流入口

### 备选

- Kling：图生视频、人物动效、镜头一致性强，是国内视频生成重点对标对象。
- MiniMax Hailuo：短视频生成、图生视频、动效表达。
- Runway Gen-4/Gen-4 Turbo：国际视频生成 API 标杆之一。
- Google Veo：作为长期质量标杆，但国内接入和成本要后置。

### MVP 接入策略

先做 3 个视频模板：

1. 图片转视频
2. 产品展示视频
3. 短视频分镜/脚本转视频

成功标准：

- 创建视频任务后任务状态为 `PROCESSING`。
- 支持查询任务状态。
- 完成后保存视频 URL。
- 失败自动退积分。

## 3.4 语音模型

### 火山首选

- 豆包语音合成 / 火山 TTS。
- 凭证通常不是方舟 API Key，而是 AppID、Access Token、Cluster、Voice Type。
- 适合：短视频口播、广告配音、品牌旁白、探店解说。
- 平台模型建议只使用真实厂商模型名或 voice type 封装，例如：
  - `voice-ad`：火山引擎 · 广告配音音色
  - `voice-story`：火山引擎 · 情绪旁白音色

### 备选

- MiniMax Speech：中文语音、情绪控制、声音克隆方向值得测试。
- ElevenLabs：海外多语言和高表现力 TTS 标杆。
- 阿里 CosyVoice：中文语音、企业场景备用。

### MVP 接入策略

先做 3 个语音模板：

1. 广告配音
2. 短视频口播
3. 情绪旁白

成功标准：

- 返回 mp3 URL 或 base64。
- 前端可播放。
- 支持下载和保存项目。
- 失败自动退积分。

## 4. 环境变量规划

```env
# 火山方舟：文本、图片、视频
VOLCENGINE_ARK_API_KEY=""
VOLCENGINE_ARK_BASE_URL="https://ark.volcengineapi.com/api/v3"
VOLCENGINE_TEXT_MODEL=""
VOLCENGINE_IMAGE_MODEL=""
VOLCENGINE_VIDEO_MODEL=""

# 火山语音合成：TTS
VOLCENGINE_TTS_APP_ID=""
VOLCENGINE_TTS_ACCESS_TOKEN=""
VOLCENGINE_TTS_CLUSTER="volcano_tts"
VOLCENGINE_TTS_VOICE_TYPE=""
```

## 5. Provider 目录建议

```text
lib/model-gateway/providers/
├── mock-provider.ts
├── openai-text-provider.ts
├── volcengine/
│   ├── ark-client.ts
│   ├── text-provider.ts
│   ├── image-provider.ts
│   ├── video-provider.ts
│   └── voice-provider.ts
```

## 6. 数据库模型建议

`Model` 表中继续使用：

- `type`: `TEXT | IMAGE | VIDEO | VOICE`
- `provider`: 例如 `volcengine-ark-text`
- `pricePerUse`: 平台积分单价
- `inputTypes`: `["text"]`、`["text", "image"]`
- `outputType`: `text | image | video | audio`

后续建议补充：

- `providerModelId`: 厂商实际模型 ID 或 endpoint ID。
- `providerConfig`: JSON，存放非敏感配置，如尺寸、时长、默认音色。
- `isAsync`: 标记视频这类异步模型。

## 7. 推荐落地路线

1. 火山文字 provider：用 5 个文字模板验证真实输出。
2. 火山图片 provider：先接文生图，再接图生图。
3. 火山 TTS provider：生成 mp3 并在前端播放。`2026-05-18` 已完成代码接入、语音模板和失败退款链路；本地 `.env` 仍需替换为真实 TTS AppID / Access Token 后才能完成真实音频回归。
4. 火山视频 provider：创建任务 + 查询任务，先完成图生视频。
5. 把生成结果写入 `Asset`，让项目页真正展示真实素材。
6. 增加 provider 健康检查和后台模型管理。

## 8. 参考文档

- 火山方舟产品文档：https://www.volcengine.com/docs/82379/1099320
- 火山方舟模型列表：https://www.volcengine.com/docs/82379/1554711
- 火山方舟文本生成：https://www.volcengine.com/docs/82379/1399009
- 火山方舟图片生成 Seedream 4.0/5.0：https://www.volcengine.com/docs/82379/1824121
- 火山方舟视频生成 Seedance 2.0：https://www.volcengine.com/docs/82379/2291680
- 火山方舟视频生成 API：https://www.volcengine.com/docs/82379/1520757
- 火山 TTS 参数说明：https://www.volcengine.com/docs/6492/2165126
- 阿里百炼模型列表：https://www.alibabacloud.com/help/zh/model-studio/models
- MiniMax API 模型：https://platform.minimax.io/docs
- Runway API 模型：https://docs.dev.runwayml.com/guides/models
- ElevenLabs TTS：https://elevenlabs.io/docs/capabilities/text-to-speech
