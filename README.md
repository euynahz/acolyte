# Acolyte - OpenClaw Windows Desktop Client

OpenClaw 的 Windows 桌面客户端，为 OpenClaw Agent 提供桌面自动化能力。

## 核心功能

1. **系统托盘** — 常驻后台，连接状态指示，快捷操作
2. **配置管理** — 简化常用 OpenClaw 配置操作
3. **桌面自动化** — 集成 midscene-pc，Agent 可操控桌面应用
4. **Canvas 支持** — WebView2 Canvas 面板 + A2UI 渲染

## 技术栈

- **框架**: Electron (Node.js 生态，与 midscene-pc 无缝集成)
- **前端**: React + TypeScript
- **桌面自动化**: midscene-pc (@midscene/core + PCDevice)
- **协议**: OpenClaw Gateway WebSocket Protocol v3

## 开发

```bash
npm install
npm run dev      # 开发模式
npm run build    # 构建
npm run package  # 打包
```

## 架构

详见 [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)
