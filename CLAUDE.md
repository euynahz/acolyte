# CLAUDE.md - Acolyte 项目指南

## 项目概述
Acolyte 是 OpenClaw 的 Windows 桌面客户端，为 Agent 提供桌面自动化能力。

## 技术栈
- Electron + React + TypeScript
- midscene-pc (桌面自动化)
- WebSocket (OpenClaw Gateway 协议)

## 参考文档
- docs/ARCHITECTURE.md — 架构设计
- docs/PROTOCOL.md — Gateway 连接协议
- docs/PROTOCOL-FRAMES.md — 帧格式与命令
- docs/MIDSCENE-REF.md — midscene-pc API 参考

## 开发阶段
当前：P0 - 项目骨架搭建

### P0 目标
1. Electron 项目初始化 (electron-forge + React + TS)
2. 系统托盘基础功能
3. 主窗口 (配置管理 UI 骨架)
4. Gateway WS 连接模块骨架
5. midscene-pc 集成骨架

### 目录结构
```
src/
  main/           # Electron 主进程
    index.ts      # 入口
    tray.ts       # 系统托盘
    gateway/      # Gateway WS 连接
    midscene/     # midscene-pc 桥接
  renderer/       # React 渲染进程
    App.tsx       # 主应用
    pages/        # 页面
  preload/        # preload 脚本
  shared/         # 共享类型
```
