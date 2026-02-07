# midscene-pc 集成参考

## 概述

midscene-pc 是基于 @midscene/core 的跨平台 PC 桌面自动化库。
通过视觉模型理解屏幕内容，用自然语言驱动桌面操作。

## 核心 API

```typescript
import { PCDevice, PCAgent, localPCService } from "midscene-pc";

// 创建设备
const device = new PCDevice({
  pcService: localPCService,
  launchOptions: {
    screenArea: { preferManual: false }
  }
});
await device.launch();

// 创建 Agent
const agent = new PCAgent(device);

// 执行操作
await agent.aiAction("打开记事本，输入 Hello World");

// 获取屏幕描述
const desc = await agent.aiOutput("描述当前桌面截图");
```

## 环境变量

- `MIDSCENE_USE_QWEN3_VL`: 是否使用 Qwen3 VL (默认 true)
- `OPENAI_BASE_URL`: API 地址 (默认通义千问)
- `OPENAI_API_KEY`: API 密钥
- `MIDSCENE_MODEL_NAME`: 模型名 (默认 qwen3-vl-plus)

## Windows 注意事项

- 原生依赖需要本地编译 (node-gyp)
- 需要屏幕截图和输入控制权限
- 支持多显示器
