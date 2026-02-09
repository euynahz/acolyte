# Acolyte 长远路线图

## 已完成 ✅

- Canvas 全套（present/hide/navigate/eval/snapshot/a2ui）
- system.run / system.which
- system.notify（Windows Toast）
- system.execApprovals.get/set
- screen.record（PowerShell 截屏）
- 窗口位置持久化
- 日志持久化
- midscene 模型配置
- electron-builder 打包（portable + NSIS）

## 协议补全 — 高优先级 🔴

### camera.list / camera.snap / camera.clip
Windows 摄像头支持，用 ffmpeg 或 DirectShow 采集。
macOS Node 默认支持，Windows 需要自己实现。

### location.get
Windows 位置服务 API（UWP LocationAPI 或 IP 定位降级）。

### browser.proxy（CDP 浏览器代理）
让 Acolyte 独立代理浏览器给 Gateway 用，标准协议的一部分。

### system.run 增强 — PTY 支持
当前用 spawn+shell，缺少 PTY 支持（交互式命令）。
OpenClaw 官方 Node 用 node-pty，Acolyte 也应该支持。

## 产品体验 — 中优先级 🟡

### 自动更新机制
electron-updater 集成，检测新版本自动下载安装。

### 开机自启动
Windows 注册表或 Startup 文件夹，后台静默启动。

### 系统托盘增强
右键菜单：连接状态、最近命令、快速操作。
气泡通知：命令执行结果、连接断开提醒。

### 设置界面
GUI 配置 midscene API key、Gateway 地址、自启动等。
不用手动编辑 JSON。

### screen.record 增强
当前只能截图，应支持录屏（ffmpeg 录制一段视频）。
多显示器选择。

## 安全与稳定 — 中优先级 🟡

### 断线重连优化
当前有基础重连，但缺少指数退避上限、网络状态检测。
应加入 Windows 网络变化事件监听，网络恢复立即重连。

### exec 安全沙箱
system.run 目前直接 spawn，缺少命令过滤。
应对接 exec-approvals 的 allowlist 做本地校验。

### 代码签名
当前打包未签名，Windows SmartScreen 会拦截。
需要购买代码签名证书或用自签名。

## 低优先级 📋

- 打包体积优化（当前 ~109MB）
- midscene-pc 实际测试（需配置视觉模型 API key）
- 多语言 i18n
- 无障碍 / Accessibility
