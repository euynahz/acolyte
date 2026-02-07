# CLAUDE.md - Acolyte 项目指南

## 项目概述
Acolyte 是 OpenClaw 的 Windows 桌面客户端，为 Agent 提供桌面自动化能力。
项目路径：`D:\chiny\Desktop\WW\acolyte`

## 技术栈
- Electron + React + TypeScript
- midscene-pc (桌面自动化，已安装)
- ws (WebSocket，OpenClaw Gateway 协议 v3)
- Ed25519 设备身份认证

## 参考文档
- docs/ARCHITECTURE.md — 架构设计
- docs/PROTOCOL.md — Gateway 连接协议
- docs/PROTOCOL-FRAMES.md — 帧格式与命令
- docs/MIDSCENE-REF.md — midscene-pc API 参考
- docs/PROGRESS.md — 开发进度

## 目录结构
```
src/
  main/              # Electron 主进程
    index.ts         # 入口，初始化所有模块
    gateway/         # Gateway WS 连接
      client.ts      # WS 客户端（协议 v3）
      device-identity.ts   # Ed25519 密钥对
      device-auth-store.ts # deviceToken 持久化
    midscene/        # midscene-pc 桥接
      bridge.ts      # PCDevice/PCAgent 管理
    canvas/          # Canvas 窗口
      manager.ts     # WebView2 窗口管理
    tray/            # 系统托盘
  renderer/          # React 渲染进程
    App.tsx          # 主应用
    components/      # UI 组件
  preload/           # IPC 桥接
  shared/            # 共享类型
```

## 开发命令
```bash
npm run build:main      # 编译主进程
npm run build:preload   # 编译 preload
npm run build:renderer  # 构建渲染进程
npm run build           # 全部构建
npx electron dist/main/index.js  # 直接运行
```

## 关键协议
- Gateway WS 协议 v3，连接地址默认 ws://127.0.0.1:18789
- 签名格式: `version|deviceId|clientId|clientMode|role|scopes|signedAtMs|token|nonce`
- 设备身份: `~/.openclaw/identity/device.json`
- Token存储: `~/.openclaw/identity/device-auth.json`

## 注册的 Gateway 命令
- `desktop.action` — 执行桌面操作（midscene aiAction）
- `desktop.query` — 查询屏幕内容（midscene aiOutput）
- `canvas.present/hide/navigate/eval/snapshot`
