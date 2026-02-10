# Acolyte 任务追踪

## 已完成 ✅

### P0: 项目骨架
- Electron + React + TypeScript 项目结构

### P1: Ed25519 协议对齐
- device-identity / device-auth-store / gateway client

### P2: Canvas + Midscene + Tray
- CanvasManager / MidsceneBridge / TrayManager

### P3: 自动连接 + 配置读取
- loadOpenClawConfig() / 自动连接本地 Gateway

### P4: 端到端命令调用
- 12 个命令注册并测试通过

### P5: UI 完善
- 命令日志面板、状态面板、连接面板、命令列表面板

### P6: system.run / system.which
- Shell 命令执行 + 程序查找

### P7: UI 精修
- CSS 变量主题、自定义滚动条、hover 效果

### P8: 自定义标题栏 (946c476)
- 无边框窗口 + SVG 控制按钮 + Indigo 主题

### P9: screen.record 截屏 (8a9bf7e)
- PowerShell 截屏脚本 + base64 返回

### P10: system.notify 桌面通知 (14f5964)
- Electron Notification API + Windows Toast

### P11: system.execApprovals (2a95afe)
- execApprovals.get / execApprovals.set 命令
- exec-approvals 模块: 读写 ~/.openclaw/exec-approvals.json
- baseHash 乐观锁校验、redact socket token

### P12: electron-builder 打包
- portable + NSIS 安装包

### P13: 窗口位置持久化 (31d9edc)
- 主窗口 + Canvas 窗口 bounds 持久化

### P14: 日志持久化 (ea68e00)
- 按日期写入 ~/.openclaw/acolyte/logs/，自动轮转7天

### P15: midscene 模型配置 (094ca33)
- Acolyte 独立配置文件，配置优先级链

### P16: camera.list/snap/clip (89d3fc8)
- Electron mediaDevices 隐藏窗口采集

### P17: location.get (89d3fc8)
- IP 定位降级（ipapi.co）

### P18: system.run 重构 (72dcffc)
- 200KB OUTPUT_CAP 截断，对齐官方协议

### P19: 开机自启动 (6608720)
- app.setLoginItemSettings + IPC 接口

### P20: 断线重连优化 (6608720)
- 网络恢复 DNS 探测，立即重连+重置退避

### P21: 托盘增强 (dd27a61)
- 最近命令记录 + 自启动开关 + 版本号

### P22: screen.record 增强 (c114a04)
- 多显示器列表 + ffmpeg 录屏（降级截图）

### P23: 设置界面 (0039395)
- TitleBar 齿轮按钮 + Settings 面板 + toggle 组件

## 待做 📋

- midscene-pc 实际测试（需 API key）
- 打包体积优化（~109MB）
- 自动更新机制（electron-updater）
- exec 安全沙箱（本地 allowlist 校验）
- 代码签名
- PTY 支持（node-pty 已安装）

## 关键决策
- Windows 平台默认不含 CANVAS_COMMANDS，需 allowCommands
- PowerShell 截屏比 desktopCapturer 更可靠
- electron-builder 需要 Windows 开发者模式
- midscene-pc 默认用阿里云 Qwen3 VL 模型
- browser.proxy 已移除（不需要）
