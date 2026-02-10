# Acolyte 长远路线图

## 已完成 ✅

- Canvas 全套（present/hide/navigate/eval/snapshot/a2ui）
- system.run / system.which（含 200KB 截断对齐官方）
- system.notify（Windows Toast）
- system.execApprovals.get/set
- screen.record（截图 + ffmpeg 录屏 + 多显示器）
- camera.list / camera.snap / camera.clip（Electron mediaDevices）
- location.get（IP 定位降级）
- 窗口位置/大小持久化
- 日志持久化（按日期轮转）
- midscene 模型配置（独立配置文件 + 优先级链）
- electron-builder 打包（portable + NSIS）
- 开机自启动（app.setLoginItemSettings）
- 断线重连优化（网络恢复 DNS 探测 + 立即重连）
- 托盘增强（最近命令 + 自启动开关 + 版本号）
- 设置界面（TitleBar 齿轮 + Settings 面板）

## 待做 🔧

### 自动更新机制
electron-updater 集成，检测新版本自动下载安装。

### exec 安全沙箱
system.run 对接 exec-approvals allowlist 做本地校验。

### PTY 支持
node-pty 已安装，待集成到 system.run。
注：官方 Node 也只用 spawn，非协议必需。

### 代码签名
当前打包未签名，Windows SmartScreen 会拦截。

## 低优先级 📋

- 打包体积优化（当前 ~109MB）
- midscene-pc 实际测试（需 API key）
- 多语言 i18n
- 无障碍 / Accessibility
