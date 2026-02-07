# OpenClaw Gateway 协议参考

## 概述

OpenClaw Gateway WS 协议是所有客户端和 Node 的统一控制面。
传输层：WebSocket，文本帧，JSON 载荷。
当前协议版本：v3

## 连接流程

### 1. 挑战 (Gateway → Client)

```json
{
  "type": "event",
  "event": "connect.challenge",
  "payload": { "nonce": "...", "ts": 1737264000000 }
}
```

### 2. 连接请求 (Client → Gateway)

Node 角色示例：

```json
{
  "type": "req",
  "id": "connect-1",
  "method": "connect",
  "params": {
    "minProtocol": 3,
    "maxProtocol": 3,
    "client": {
      "id": "acolyte-win",
      "version": "0.1.0",
      "platform": "windows",
      "mode": "node"
    },
    "role": "node",
    "scopes": [],
    "caps": ["canvas", "desktop"],
    "commands": [
      "canvas.navigate",
      "canvas.eval",
      "canvas.snapshot",
      "desktop.action",
      "desktop.screenshot",
      "desktop.query"
    ],
    "permissions": {
      "desktop.action": true,
      "canvas.navigate": true
    },
    "auth": { "token": "..." },
    "device": {
      "id": "device_fingerprint",
      "publicKey": "...",
      "signature": "...",
      "signedAt": 1737264000000,
      "nonce": "..."
    }
  }
}
```
