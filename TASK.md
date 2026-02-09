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
- 安装 electron-builder
- 配置 Windows NSIS + portable
- 构建成功: Acolyte 0.1.0.exe (portable 108.7MB) + Setup (108.9MB)
- 需要 Windows 开发者模式（symlink 权限）

### P13: 窗口位置持久化 (31d9edc)
- window-state 模块: 保存/恢复窗口 bounds
- 主窗口 + Canvas 窗口位置/大小/最大化状态持久化
- 显示器可见性检查（防止窗口跑到屏幕外）

### P14: 日志持久化 (ea68e00)
- Logger 模块: 按日期写入 ~/.openclaw/acolyte/logs/
- 命令执行日志 + 连接状态变化 + 启动/关闭
- 自动轮转（保留最近7天）

### P15: midscene 模型配置 (094ca33)
- MidsceneConfig 类型扩展（apiKey/baseUrl/modelName/useQwen3VL）
- Acolyte 独立配置文件 ~/.openclaw/acolyte/config.json
- 配置优先级: Acolyte > OpenClaw > 环境变量
- 默认使用阿里云 dashscope qwen3-vl-plus

## 待做 📋

- midscene-pc 实际测试（需配置视觉模型 API key）
- 打包体积优化（当前 ~109MB）
- 自动更新机制

## 关键决策
- Windows 平台默认不含 CANVAS_COMMANDS，需 allowCommands
- PowerShell 截屏比 desktopCapturer 更可靠
- electron-builder 需要 Windows 开发者模式（symlink 权限）
- midscene-pc 默认用阿里云 Qwen3 VL 模型
