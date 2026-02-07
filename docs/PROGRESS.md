# Acolyte 开发进度

## 已完成

### P0 - 项目骨架 (3151bda)
- Electron + React + TypeScript
- 系统托盘、配置 UI 骨架、Preload

### P1 - 协议对齐 (2e3f07b)
- Ed25519 设备身份（密钥对生成/签名）
- deviceToken 持久化存储
- Gateway WS 客户端重写（真实协议）

### P2 - Canvas + midscene (f95dd43)
- Canvas WebView2 窗口管理
- midscene-pc 安装成功
- 托盘图标修复
- Electron 启动验证通过
- Renderer 构建验证通过

## 进行中

### P3 - 配置 UI + 端到端测试
- [ ] 配置管理页面完善
- [ ] Midscene 配置 UI
- [ ] 实际连接 Gateway 测试
- [ ] desktop.action 端到端验证
