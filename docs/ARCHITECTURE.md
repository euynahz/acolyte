# Acolyte 架构设计

## 整体架构

```
┌─────────────────────────────────────────────┐
│           Acolyte (Electron)                │
├─────────────────────────────────────────────┤
│  Main Process (Node.js)                     │
│  ┌───────────┐ ┌───────────┐ ┌───────────┐ │
│  │ WS Client │ │ midscene  │ │ Tray Mgr  │ │
│  │ (Node协议) │ │ Bridge    │ │           │ │
│  └─────┬─────┘ └─────┬─────┘ └───────────┘ │
│        │              │                     │
│  Renderer Process (React)                   │
│  ┌───────────┐ ┌───────────┐ ┌───────────┐ │
│  │ Config UI │ │ Canvas    │ │ Status UI │ │
│  │           │ │ (WebView) │ │           │ │
│  └───────────┘ └───────────┘ └───────────┘ │
└────────┬────────────────┬───────────────────┘
         │                │
         ▼                ▼
  OpenClaw Gateway     桌面应用
  (WS: 18789)         (鼠标/键盘/截图)
```

## 模块说明

### 1. Gateway 连接层 (src/main/gateway/)
- 实现 OpenClaw Node WS 协议 v3
- 设备配对 + 认证
- 注册桌面自动化命令
- 心跳保活

### 2. midscene-pc 桥接 (src/main/midscene/)
- 管理 midscene-pc 的 PCDevice 和 PCAgent
- 将 Agent 指令转发给 midscene
- 截图回传
- 执行结果反馈

### 3. 系统托盘 (src/main/tray/)
- 连接状态指示（绿/黄/红）
- 快捷菜单
- 通知弹窗

### 4. 配置管理 (src/renderer/config/)
- 读写 Gateway 配置
- 常用配置项 UI

### 5. Canvas 面板 (src/renderer/canvas/)
- 独立窗口
- A2UI v0.8 渲染
- 本地 HTML/CSS/JS

## 选择 Electron 的理由

- midscene-pc 是 Node.js 包，Electron 可直接 require
- 不需要 sidecar 子进程，架构更简单
- 社区成熟，Windows 支持好
- 系统托盘、多窗口、WebView 都是内置功能
