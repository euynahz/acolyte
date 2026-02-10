# Acolyte 验收测试用例

> **版本:** 0.1.0 | **平台:** Windows 10/11
> **前置条件:** OpenClaw Gateway 已运行，Acolyte 已启动并连接

---

## 一、启动与连接 (P0/P1/P3)

### TC-01: 首次启动 — 设备身份生成

**功能说明:** Acolyte 首次启动时会自动生成 Ed25519 密钥对作为设备身份，存储在 `~/.openclaw/identity/device.json`。这是与 Gateway 安全通信的基础。

**步骤:**
1. 删除 `~/.openclaw/identity/` 目录（如存在）
2. 启动 Acolyte

**预期:**
- [x] `~/.openclaw/identity/device.json` 自动创建
- [x] 文件包含 `version: 1`、`deviceId`、`publicKeyPem`、`privateKeyPem`
- [x] `deviceId` 是 64 位十六进制字符串（SHA256 指纹）

---

### TC-02: 再次启动 — 身份复用

**功能说明:** 后续启动会加载已有密钥，不会重新生成，确保设备 ID 稳定。

**步骤:**
1. 记录当前 `device.json` 中的 `deviceId`
2. 关闭并重启 Acolyte

**预期:**
- [x] `deviceId` 与之前一致
- [x] 文件未被覆盖（修改时间不变）

---

### TC-03: 自动连接 Gateway

**功能说明:** Acolyte 启动后自动读取 `~/.openclaw/openclaw.json` 中的端口和 token，连接本地 Gateway。连接使用 Ed25519 签名握手协议（v2，含 challenge-nonce）。

**步骤:**
1. 确保 Gateway 正在运行
2. 启动 Acolyte

**预期:**
- [x] 托盘图标状态变为"已连接"（绿色）
- [x] 主窗口状态面板显示 `connected`
- [x] Gateway 日志中出现 Acolyte 的 node 注册记录

---

### TC-04: Gateway 未运行时的行为

**功能说明:** Gateway 不可用时，Acolyte 会指数退避重连（1s → 2s → 4s → ... → 最大30s），并启动 DNS 探测，网络恢复后立即重连。

**步骤:**
1. 停止 Gateway
2. 启动 Acolyte

**预期:**
- [x] 状态显示 `disconnected` 或 `connecting`
- [x] 日志中可见重连尝试（间隔递增）
- [x] 启动 Gateway 后，Acolyte 在数秒内自动连接成功

---

### TC-05: 断线自动重连

**功能说明:** 连接中断后自动重连，包括 tick 心跳超时检测（Gateway 定期发 tick，超过 2 倍间隔未收到则主动断开重连）。

**步骤:**
1. Acolyte 已连接
2. 重启 Gateway（`openclaw gateway restart`）

**预期:**
- [x] 状态短暂变为 `disconnected`
- [x] 自动重连成功，状态恢复 `connected`
- [x] 退避计数器重置（重连后下次断线从 1s 开始）

---

## 二、窗口与 UI (P5/P7/P8/P13/P19/P21/P23)

### TC-06: 无边框自定义标题栏

**功能说明:** Acolyte 使用无边框窗口 + 自定义标题栏（Indigo 主题），标题栏包含最小化、最大化、关闭按钮（SVG 图标），以及设置齿轮按钮。

**步骤:**
1. 启动 Acolyte

**预期:**
- [x] 窗口无系统标题栏，顶部显示自定义标题栏
- [x] 标题栏有最小化、最大化/还原、关闭三个按钮
- [x] 点击最小化 → 窗口最小化到任务栏
- [x] 点击最大化 → 窗口全屏，按钮变为还原图标
- [x] 点击关闭 → 窗口隐藏（不退出），托盘图标仍在

---

### TC-07: 窗口位置持久化

**功能说明:** 主窗口和 Canvas 窗口的位置、大小、最大化状态会保存到 `~/.openclaw/acolyte/{name}-bounds.json`，下次启动恢复。带显示器可见性检查，防止窗口跑到屏幕外。

**步骤:**
1. 拖动主窗口到屏幕右下角，调整大小
2. 关闭并重启 Acolyte

**预期:**
- [x] 窗口出现在上次的位置和大小
- [x] `~/.openclaw/acolyte/main-bounds.json` 存在且内容正确
- [x] 如果上次位置在已断开的外接显示器上，窗口会回到主屏幕

---

### TC-08: 托盘图标功能

**功能说明:** Acolyte 常驻系统托盘，右键菜单包含：显示窗口、连接/断开、最近命令记录、开机自启开关、版本号、退出。

**步骤:**
1. 右键点击托盘图标

**预期:**
- [x] 菜单包含：显示窗口、连接/断开、最近命令（最多5条）、开机自启、版本号、退出
- [x] 点击"显示窗口" → 主窗口弹出
- [x] 连接状态变化时托盘图标颜色变化
- [x] 执行命令后，最近命令列表更新

---

### TC-09: 设置面板

**功能说明:** 标题栏齿轮按钮打开设置面板，包含 toggle 组件控制各项设置。

**步骤:**
1. 点击标题栏齿轮图标

**预期:**
- [xs] 设置面板滑出/显示
- [xs] 包含开机自启动 toggle
- [xs] toggle 状态与实际系统设置一致

---

### TC-10: 开机自启动

**功能说明:** 通过 Electron 的 `app.setLoginItemSettings` 实现 Windows 开机自启，启动时隐藏窗口（`openAsHidden: true`）。

**步骤:**
1. 在设置中开启"开机自启动"
2. 重启电脑（或检查注册表）

**预期:**
- [x] 设置面板 toggle 显示为开启
- [x] 托盘菜单中自启动选项打勾
- [x] Windows 启动项中出现 Acolyte
- [x] 关闭自启动后，启动项消失

---

## 三、Shell 命令执行 (P6/P18)

### TC-11: system.run — 基本命令执行

**功能说明:** Gateway 的 AI agent 可以通过 Acolyte 在本地 Windows 上执行 shell 命令。命令以数组形式传入（如 `["echo", "hello"]`），通过 `spawn` + `shell: true` 执行，支持 cwd 和 env 参数。

**步骤:**
1. 在 OpenClaw 中让 agent 执行：`echo hello world`

**预期:**
- [ ] 返回 `stdout: "hello world\r\n"`，`exitCode: 0`，`success: true`
- [ ] 主窗口命令日志面板显示该命令记录
- [ ] 托盘最近命令列表更新

---

### TC-12: system.run — 输出截断 (200KB 上限)

**功能说明:** 为防止大输出撑爆内存，stdout + stderr 合计超过 200KB 时自动截断，返回 `truncated: true`。

**步骤:**
1. 执行一个产生大量输出的命令，如：`python -c "print('x' * 300000)"`

**预期:**
- [ ] 返回的 stdout 长度 ≤ 200,000 字符
- [ ] `truncated: true`
- [ ] 命令仍正常结束，`success: true`

---

### TC-13: system.run — 超时处理

**功能说明:** 命令执行有超时保护（默认 30s，可通过 `timeoutMs` 自定义），超时后进程被 SIGKILL 终止。

**步骤:**
1. 执行：`timeout /t 60`，设置 `timeoutMs: 3000`

**预期:**
- [ ] 约 3 秒后返回
- [ ] `timedOut: true`，`success: false`

---

### TC-14: system.which — 命令查找

**功能说明:** 检查某个命令是否存在于系统 PATH 中，底层调用 Windows 的 `where` 命令。

**步骤:**
1. 查询 `node`
2. 查询一个不存在的命令如 `xyznotexist123`

**预期:**
- [ ] `node`: `found: true`，`path` 为 node.exe 的完整路径
- [ ] `xyznotexist123`: `found: false`，`path: null`

---

## 四、Canvas 画布 (P2/P5.5)

### TC-15: canvas.present — 显示 Canvas 窗口

**功能说明:** Canvas 是一个独立的 Electron 窗口（WebView2），用于展示网页内容或 A2UI 渲染结果。`present` 命令创建并显示窗口，默认加载 Gateway 的 A2UI 页面（`http://127.0.0.1:18793/__openclaw__/a2ui/`）。

**步骤:**
1. 通过 agent 调用 `canvas.present`

**预期:**
- [ ] Canvas 窗口弹出
- [ ] 窗口标题为 "Acolyte Canvas"
- [ ] 再次调用 `present` 不会创建新窗口，而是聚焦已有窗口

---

### TC-16: canvas.navigate — 导航到 URL

**功能说明:** 在 Canvas 窗口中加载指定 URL。支持 http/https 远程地址，也支持本地 canvas 路径（`~/.openclaw/canvas/main/` 下的文件）。

**步骤:**
1. 调用 `canvas.navigate` 传入 `https://example.com`
2. 调用 `canvas.navigate` 传入一个本地路径

**预期:**
- [ ] Canvas 窗口显示 example.com 页面
- [ ] 本地路径正确加载对应文件

---

### TC-17: canvas.eval — 执行 JavaScript

**功能说明:** 在 Canvas 窗口的网页上下文中执行任意 JavaScript 代码，返回执行结果。底层用 `webContents.executeJavaScript`。

**步骤:**
1. 先 `canvas.navigate` 到 `https://example.com`
2. 调用 `canvas.eval`，代码为 `document.title`

**预期:**
- [ ] 返回页面标题字符串（如 "Example Domain"）
- [ ] Canvas 窗口未打开时调用会报错 "Canvas 窗口未打开"

---

### TC-18: canvas.snapshot — 截取画布快照

**功能说明:** 对 Canvas 窗口当前内容截图，返回 base64 编码的图片。支持 PNG 和 JPEG 格式，JPEG 可设置质量参数（默认 0.85）。

**步骤:**
1. Canvas 显示一个网页
2. 调用 `canvas.snapshot`，format 为 `jpeg`

**预期:**
- [ ] 返回 `{ format: "jpeg", base64: "..." }`
- [ ] base64 可解码为有效的 JPEG 图片
- [ ] 图片内容与 Canvas 窗口显示一致

---

### TC-19: canvas.hide — 隐藏 Canvas

**功能说明:** 隐藏 Canvas 窗口但不销毁，下次 `present` 可快速恢复。

**步骤:**
1. Canvas 窗口已显示
2. 调用 `canvas.hide`

**预期:**
- [ ] Canvas 窗口消失
- [ ] 再次 `present` 窗口立即恢复，无需重新创建

---

### TC-20: A2UI 推送与重置

**功能说明:** A2UI (Agent-to-UI) 是 OpenClaw 的动态 UI 渲染协议。agent 可以通过 JSONL 格式推送 UI 组件到 Canvas 窗口实时渲染。`a2ui.push` 注入数据，`a2ui.reset` 清空画布。

**步骤:**
1. 调用 `canvas.a2ui.push`，传入一段 JSONL 文本
2. 调用 `canvas.a2ui.reset`

**预期:**
- [ ] Canvas 窗口渲染推送的 UI 内容
- [ ] reset 后画布清空

---

## 五、屏幕截图与录屏 (P9/P22)

### TC-21: screen.record — 截屏（默认模式）

**功能说明:** 通过 PowerShell 脚本截取屏幕，返回 base64 编码的 PNG 图片。不传 `durationMs` 或系统无 ffmpeg 时走截图模式。

**步骤:**
1. 调用 `screen.record`（不传 durationMs）

**预期:**
- [ ] 返回 `{ base64: "...", format: "png" }`
- [ ] base64 可解码为当前屏幕截图
- [ ] `durationMs: 0`，`hasAudio: false`

---

### TC-22: screen.record — 多显示器截屏

**功能说明:** 支持通过 `screenIndex` 参数指定截取哪个显示器。显示器列表可通过 Electron 的 `screen.getAllDisplays()` 获取。

**步骤:**
1. 连接多个显示器（如有）
2. 调用 `screen.record`，`screenIndex: 0`
3. 调用 `screen.record`，`screenIndex: 1`

**预期:**
- [ ] 两次截图内容不同，分别对应不同显示器
- [ ] 单显示器时 `screenIndex: 1` 应降级或报错

---

### TC-23: screen.record — ffmpeg 录屏

**功能说明:** 当传入 `durationMs > 0` 且系统安装了 ffmpeg 时，使用 ffmpeg 的 gdigrab 模式录制桌面视频，返回 base64 编码的 MP4。默认 15fps，ultrafast 编码。

**前置条件:** 系统已安装 ffmpeg 并在 PATH 中

**步骤:**
1. 调用 `screen.record`，`durationMs: 3000`

**预期:**
- [ ] 约 3 秒后返回
- [ ] 返回 `{ base64: "...", format: "mp4", durationMs: 3000 }`
- [ ] base64 可解码为有效的 MP4 视频

---

## 六、摄像头 (P16)

### TC-24: camera.list — 列出摄像头

**功能说明:** 通过 Electron 隐藏窗口调用 `navigator.mediaDevices.enumerateDevices()` 列出系统摄像头。首次调用会请求权限（`getUserMedia`），获取设备标签。

**步骤:**
1. 调用 `camera.list`

**预期:**
- [ ] 返回 `{ devices: [...] }`，每个设备包含 `deviceId`、`label`、`facing`
- [ ] 笔记本内置摄像头应出现在列表中
- [ ] 无摄像头时返回空数组

---

### TC-25: camera.snap — 拍照

**功能说明:** 用指定摄像头拍一张照片，返回 base64 JPEG。通过隐藏窗口创建 video 元素采集，等待 500ms 让摄像头稳定后截帧。支持 `maxWidth`（默认 1280）和 `quality`（默认 80）参数。

**前置条件:** 系统有可用摄像头

**步骤:**
1. 调用 `camera.snap`

**预期:**
- [ ] 返回 `{ images: [{ facing, base64, mimeType: "image/jpeg", width, height }] }`
- [ ] base64 可解码为有效 JPEG 图片
- [ ] 图片内容为摄像头实时画面

---

### TC-26: camera.clip — 录制短视频

**功能说明:** 用摄像头录制一段短视频，返回 base64 WebM（VP8 编码）。默认录制 5 秒，可通过 `durationMs` 自定义。

**前置条件:** 系统有可用摄像头

**步骤:**
1. 调用 `camera.clip`，`durationMs: 3000`

**预期:**
- [ ] 约 3 秒后返回
- [ ] 返回 `{ base64: "...", mimeType: "video/webm", durationMs: 3000 }`
- [ ] base64 可解码为有效 WebM 视频

---

## 七、位置服务 (P17)

### TC-27: location.get — IP 定位

**功能说明:** 获取设备大致地理位置。Windows 主进程无原生 Geolocation API，当前通过 ipapi.co 的 IP 定位降级实现，精度约 5km。支持 `timeoutMs` 参数（默认 10s）。

**步骤:**
1. 调用 `location.get`

**预期:**
- [ ] 返回 `{ latitude, longitude, accuracy: 5000, source: "ip", timestamp }`
- [ ] 经纬度大致对应当前城市
- [ ] 断网时在超时后报错

---

## 八、桌面通知 (P10)

### TC-28: system.notify — Windows Toast 通知

**功能说明:** 通过 Electron 的 Notification API 发送 Windows 桌面 Toast 通知。支持 `title`（默认 "Acolyte"）和 `body` 参数。

**步骤:**
1. 调用 `system.notify`，title: "测试", body: "这是一条测试通知"

**预期:**
- [ ] Windows 右下角弹出 Toast 通知
- [ ] 标题为"测试"，内容为"这是一条测试通知"
- [ ] 返回 `{ ok: true }`

---

## 九、Exec Approvals 安全配置 (P11)

### TC-29: system.execApprovals.get — 读取配置

**功能说明:** 读取 `~/.openclaw/exec-approvals.json`，这是 OpenClaw 的命令执行白名单配置。返回时会自动脱敏（redact）socket token，防止泄露。同时返回 `hash` 用于乐观锁校验。

**步骤:**
1. 调用 `system.execApprovals.get`

**预期:**
- [ ] 返回 `{ path, exists, hash, file }` 结构
- [ ] `file.socket.token` 被脱敏（如 `"***"` 或部分隐藏）
- [ ] `hash` 是当前文件内容的哈希值

---

### TC-30: system.execApprovals.set — 写入配置（乐观锁）

**功能说明:** 写入 exec-approvals 配置，必须携带 `baseHash` 参数（从 get 返回的 hash），如果文件在读取后被其他进程修改，hash 不匹配会拒绝写入，防止并发冲突。

**步骤:**
1. 先 `get` 获取当前 hash
2. 用该 hash 调用 `set`，修改一个字段
3. 再用旧 hash 调用 `set`（模拟并发冲突）

**预期:**
- [ ] 第一次 set 成功，返回新的 hash
- [ ] 第二次 set 失败（hash 不匹配），报错

---

## 十、日志系统 (P14)

### TC-31: 日志持久化

**功能说明:** Acolyte 将命令执行记录、连接状态变化、启动/关闭事件写入 `~/.openclaw/acolyte/logs/YYYY-MM-DD.log`，按日期分文件，自动轮转保留最近 7 天。

**步骤:**
1. 启动 Acolyte，执行几个命令
2. 检查日志目录

**预期:**
- [ ] `~/.openclaw/acolyte/logs/` 下存在今天日期的 `.log` 文件
- [ ] 文件内容包含启动记录、连接状态、命令执行记录
- [ ] 超过 7 天的旧日志文件被自动删除

---

## 十一、配置系统 (P3/P15)

### TC-32: OpenClaw 配置读取

**功能说明:** Acolyte 启动时读取 `~/.openclaw/openclaw.json`，从中获取 Gateway 端口（默认 18789）和认证 token，用于自动连接。

**步骤:**
1. 修改 `openclaw.json` 中的 `gateway.port` 为非默认值（如 19000）
2. 在该端口启动 Gateway
3. 启动 Acolyte

**预期:**
- [ ] Acolyte 连接到修改后的端口
- [ ] 配置文件不存在时使用默认端口 18789

---

### TC-33: Midscene 模型配置优先级

**功能说明:** Midscene 视觉模型的配置有三级优先级：Acolyte 独立配置（`~/.openclaw/acolyte/config.json`）> OpenClaw 配置（`openclaw.json` 的 `midscene` 字段）> 环境变量（`OPENAI_API_KEY` 等）。默认使用阿里云 dashscope 的 qwen3-vl-plus 模型。

**步骤:**
1. 在 `~/.openclaw/acolyte/config.json` 中设置 midscene.apiKey
2. 同时在 `openclaw.json` 中设置不同的 midscene.apiKey
3. 启动 Acolyte

**预期:**
- [ ] 使用 Acolyte 配置中的 apiKey（优先级最高）
- [ ] 删除 Acolyte 配置后，降级使用 OpenClaw 配置
- [ ] 两者都没有时，读取环境变量

---

## 十二、打包与分发 (P12)

### TC-34: Portable 版本运行

**功能说明:** electron-builder 打包生成两种产物：Portable（免安装 exe，约 109MB）和 NSIS 安装包。Portable 版本双击即可运行，无需安装。

**步骤:**
1. 双击 `release/Acolyte 0.1.0.exe`（Portable 版）

**预期:**
- [ ] 应用正常启动，无报错
- [ ] 功能与开发模式一致
- [ ] 托盘图标正常显示

---

### TC-35: NSIS 安装包

**功能说明:** NSIS 安装包（约 109MB）提供标准 Windows 安装体验，安装后在开始菜单创建快捷方式。

**步骤:**
1. 运行 `release/Acolyte Setup 0.1.0.exe`
2. 完成安装向导

**预期:**
- [ ] 安装过程无报错
- [ ] 开始菜单出现 Acolyte 快捷方式
- [ ] 从快捷方式启动功能正常

---

## 十三、端到端集成测试

### TC-36: Agent 远程操控完整流程

**功能说明:** 验证 OpenClaw agent 通过 Gateway → Acolyte 的完整命令链路。agent 发出指令，Gateway 通过 `node.invoke.request` 事件帧发给 Acolyte，Acolyte 执行后通过 `node.invoke.result` 请求帧回复。

**步骤:**
1. 在钉钉/Telegram 中对 agent 说："帮我看看桌面上有什么文件"
2. agent 应通过 Acolyte 执行 `dir` 命令

**预期:**
- [ ] agent 返回桌面文件列表
- [ ] Acolyte 命令日志面板记录 `system.run` 调用
- [ ] 日志文件中有对应记录
