# OpenClaw Gateway 协议参考 - 帧格式与命令

## 帧格式

### 请求 (Request)
```json
{ "type": "req", "id": "unique-id", "method": "method.name", "params": {} }
```

### 响应 (Response)
```json
{ "type": "res", "id": "unique-id", "ok": true, "payload": {} }
```

### 事件 (Event)
```json
{ "type": "event", "event": "event.name", "payload": {}, "seq": 1 }
```

## 角色与权限

### Node 角色
- `caps`: 高级能力类别 (如 "canvas", "desktop", "camera")
- `commands`: 命令白名单 (如 "canvas.navigate", "desktop.action")
- `permissions`: 细粒度开关

### 设备配对
- 新设备需要配对审批
- Gateway 签发 deviceToken 用于后续连接
- 本地连接 (loopback) 可自动审批

## Canvas 命令

Canvas 通过 Node 命令暴露：

- `canvas.present` — 显示 Canvas 面板
- `canvas.hide` — 隐藏 Canvas 面板
- `canvas.navigate` — 导航到路径或 URL
- `canvas.eval` — 执行 JavaScript
- `canvas.snapshot` — 截取快照图片

### A2UI 命令
- `canvas.a2ui.push` — 推送 A2UI JSONL 数据
- `canvas.a2ui.reset` — 重置 A2UI 状态

## 心跳

Gateway 通过 `tick` 事件保活，间隔在 `hello-ok.policy.tickIntervalMs` 中指定。
