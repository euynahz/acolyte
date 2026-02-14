# Acolyte ⚔️

OpenClaw 的 Windows 桌面客户端。让 AI Agent 拥有操控桌面的能力——点击、输入、截图、录屏、打开应用，像人一样使用电脑。

## 它做了什么

Acolyte 作为 OpenClaw Gateway 的 Node（节点）运行，通过 WebSocket 协议连接到 Gateway，接收 Agent 发来的桌面操作指令并执行。

```
AI Agent → OpenClaw Gateway → WebSocket → Acolyte → 桌面操作
                                                      ↓
                                              鼠标/键盘/截图/录屏
```

Agent 说「打开 Chrome 搜索天气」，Acolyte 就真的去做。

## 核心能力

| 能力 | 说明 |
|------|------|
| 🖱️ 桌面自动化 | 基于 midscene-pc，AI 驱动的鼠标/键盘操作 |
| 📸 屏幕截图 | 多显示器支持，截图回传给 Agent |
| 🎥 屏幕录制 | ffmpeg 录屏，支持多显示器 |
| 📷 摄像头 | 拍照/录像，设备列表查询 |
| 🖼️ Canvas | WebView2 面板，支持 A2UI 渲染 |
| 🔔 系统通知 | Windows Toast 通知 |
| ⚡ 命令执行 | system.run，200KB 输出截断，exec approvals |
| 📍 定位 | IP 定位降级方案 |
| 🔄 开机自启 | 系统托盘常驻，断线自动重连 |

## 架构

```
┌──────────────────────────────────────────┐
│            Acolyte (Electron)            │
├──────────────────────────────────────────┤
│  Main Process                            │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐ │
│  │ Gateway  │ │ Midscene │ │  Screen  │ │
│  │ WS v3   │ │ Bridge   │ │ /Camera  │ │
│  └────┬─────┘ └────┬─────┘ └──────────┘ │
│       │             │                    │
│  ┌────┴─────┐ ┌─────┴────┐ ┌──────────┐ │
│  │ Canvas   │ │  Run     │ │  Tray    │ │
│  │ Manager  │ │ (exec)   │ │  Menu    │ │
│  └──────────┘ └──────────┘ └──────────┘ │
│                                          │
│  Renderer Process (React)                │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐ │
│  │ Settings │ │ Status   │ │ Command  │ │
│  │ Panel    │ │ Panel    │ │ Log      │ │
│  └──────────┘ └──────────┘ └──────────┘ │
└──────────┬───────────────────────────────┘
           │
    OpenClaw Gateway (ws://127.0.0.1:18789)
```

## 技术栈

| 组件 | 选型 |
|------|------|
| 框架 | Electron 40 |
| 前端 | React 19 + TypeScript |
| 桌面自动化 | midscene-pc（@midscene/core + PCDevice） |
| 协议 | OpenClaw Gateway WebSocket v3 |
| 认证 | Ed25519 设备身份签名 |
| 打包 | electron-builder（NSIS + Portable） |

## 开发

```bash
# 安装依赖
npm install

# 开发模式（主进程 + 渲染进程热重载）
npm run dev

# 构建
npm run build

# 打包（输出到 release/）
npm run package
```

## 目录结构

```
src/
├── main/                    # Electron 主进程
│   ├── index.ts             # 入口
│   ├── gateway/             # Gateway WebSocket 连接
│   │   ├── client.ts        # WS 客户端（协议 v3）
│   │   ├── device-identity.ts   # Ed25519 密钥对
│   │   └── device-auth-store.ts # deviceToken 持久化
│   ├── midscene/            # 桌面自动化桥接
│   │   └── bridge.ts        # PCDevice/PCAgent 管理
│   ├── canvas/              # Canvas WebView2 窗口
│   ├── screen/              # 截图 + 录屏
│   ├── camera/              # 摄像头
│   ├── run/                 # 命令执行
│   ├── location/            # 定位
│   └── tray/                # 系统托盘
├── renderer/                # React 渲染进程
│   ├── App.tsx
│   └── components/          # UI 组件
├── preload/                 # IPC 桥接
└── shared/                  # 共享类型定义
```

## Gateway 命令

Acolyte 向 Gateway 注册以下命令：

| 命令 | 说明 |
|------|------|
| `desktop.action` | AI 驱动的桌面操作（midscene aiAction） |
| `desktop.query` | 查询屏幕内容（midscene aiOutput） |
| `system.run` | 执行系统命令 |
| `system.notify` | Windows Toast 通知 |
| `screen.record` | 截图/录屏 |
| `camera.list` / `camera.snap` / `camera.clip` | 摄像头操作 |
| `location.get` | 获取位置 |
| `canvas.*` | Canvas 面板操作 |

## 连接流程

1. 启动后自动连接 Gateway（默认 `ws://127.0.0.1:18789`）
2. 首次连接生成 Ed25519 密钥对，发起设备配对
3. 配对通过后获取 deviceToken，后续自动认证
4. 注册桌面命令，等待 Agent 指令
5. 断线后自动重连（DNS 探测 + 立即重连）

## 文档

- [架构设计](docs/ARCHITECTURE.md)
- [Gateway 协议](docs/PROTOCOL.md)
- [帧格式与命令](docs/PROTOCOL-FRAMES.md)
- [midscene-pc 参考](docs/MIDSCENE-REF.md)
- [开发进度](docs/PROGRESS.md)
- [路线图](ROADMAP.md)

## License

MIT
