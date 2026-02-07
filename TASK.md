# Acolyte 任务追踪

## 已完成 ✅

### P0: 项目骨架
- Electron + React + TypeScript 项目结构
- 主进程、预加载、渲染进程编译通过

### P1: Ed25519 协议对齐
- device-identity.ts: Ed25519 密钥对生成/加载
- device-auth-store.ts: 设备令牌持久化
- client.ts: 完整 WS 连接、签名握手、心跳、重连

### P2: Canvas + Midscene
- CanvasManager: WebView2 窗口管理
- MidsceneBridge: 动态加载 midscene-pc
- TrayManager: 系统托盘 PNG 图标

### P3: 自动连接 + 配置读取
- loadOpenClawConfig() 读取 ~/.openclaw/openclaw.json
- 自动连接本地 Gateway

### P4: 端到端命令调用 (ac0809e)
- node.invoke.request 事件处理（协议对齐）
- node.invoke.result 请求帧回复
- 10 个命令全部注册并测试通过:
  - canvas.present/hide/navigate/eval/snapshot
  - canvas.a2ui.push/pushJSONL/reset
  - desktop.action/query
- Gateway 配置 allowCommands 解决 Windows 白名单

## 进行中 🔧

### P5: UI 完善
- [ ] 渲染进程显示连接状态（实时更新）
- [ ] 配置面板（Gateway URL、Token 编辑）
- [ ] 命令执行日志面板

### P6: Canvas 面板增强
- [ ] A2UI JS 注入桥接（__openclaw_a2ui_push/reset）
- [ ] Canvas 窗口位置/大小持久化

### P7: 打包分发
- [ ] electron-builder 配置
- [ ] Windows 安装包

## 关键决策
- Windows 平台默认不含 CANVAS_COMMANDS，需 allowCommands
- Gateway 用 event 帧发 invoke，Node 用 req 帧回 result
- commands 数组从 commandHandlers.keys() 动态生成
