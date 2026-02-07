/**
 * OpenClaw Gateway WebSocket 客户端
 * 实现 Node 角色的连接、握手、命令分发
 */
import WebSocket from 'ws';
import { v4 as uuidv4 } from 'uuid';
import { EventEmitter } from 'events';
import type { ConnectionStatus, WsFrame, WsResponse } from '../../shared/protocol';

const PROTOCOL_VERSION = 3;

export interface GatewayConfig {
  /** Gateway WS 地址，默认 ws://127.0.0.1:18789 */
  url: string;
  /** 认证 token */
  token?: string;
  /** 设备 ID */
  deviceId: string;
  /** 重连间隔 (ms) */
  reconnectInterval?: number;
}

/** 命令处理器类型 */
export type CommandHandler = (params: Record<string, unknown>) => Promise<unknown>;

export class GatewayClient extends EventEmitter {
  private ws: WebSocket | null = null;
  private config: GatewayConfig;
  private status: ConnectionStatus = 'disconnected';
  private pendingRequests = new Map<string, {
    resolve: (v: WsResponse) => void;
    reject: (e: Error) => void;
  }>();
  private commandHandlers = new Map<string, CommandHandler>();
  private reconnectTimer: NodeJS.Timeout | null = null;
  private deviceToken: string | null = null;

  constructor(config: GatewayConfig) {
    super();
    this.config = {
      reconnectInterval: 5000,
      ...config,
    };
  }

  /** 获取当前连接状态 */
  getStatus(): ConnectionStatus {
    return this.status;
  }

  /** 注册命令处理器 */
  registerCommand(name: string, handler: CommandHandler): void {
    this.commandHandlers.set(name, handler);
  }

  /** 连接到 Gateway */
  async connect(): Promise<void> {
    if (this.ws) {
      this.disconnect();
    }
    this.setStatus('connecting');

    return new Promise((resolve, reject) => {
      try {
        this.ws = new WebSocket(this.config.url);
        this.ws.on('open', () => {
          console.log('[Gateway] WebSocket 已连接');
        });
        this.ws.on('message', (data) => {
          this.handleMessage(data.toString(), resolve, reject);
        });
        this.ws.on('close', () => {
          console.log('[Gateway] WebSocket 已断开');
          this.setStatus('disconnected');
          this.scheduleReconnect();
        });
        this.ws.on('error', (err) => {
          console.error('[Gateway] WebSocket 错误:', err.message);
          this.setStatus('error');
          reject(err);
        });
      } catch (err) {
        this.setStatus('error');
        reject(err);
      }
    });
  }

  /** 断开连接 */
  disconnect(): void {
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
    this.setStatus('disconnected');
  }

  /** 发送请求并等待响应 */
  async request(method: string, params: Record<string, unknown> = {}): Promise<WsResponse> {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) {
      throw new Error('Gateway 未连接');
    }
    const id = uuidv4();
    const frame = { type: 'req', id, method, params };

    return new Promise((resolve, reject) => {
      this.pendingRequests.set(id, { resolve, reject });
      this.ws!.send(JSON.stringify(frame));

      // 30秒超时
      setTimeout(() => {
        if (this.pendingRequests.has(id)) {
          this.pendingRequests.delete(id);
          reject(new Error(`请求超时: ${method}`));
        }
      }, 30000);
    });
  }

  // ---- 私有方法 ----

  private setStatus(status: ConnectionStatus): void {
    this.status = status;
    this.emit('status-changed', status);
  }

  private scheduleReconnect(): void {
    if (this.reconnectTimer) return;
    const interval = this.config.reconnectInterval ?? 5000;
    console.log(`[Gateway] ${interval}ms 后重连...`);
    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null;
      this.connect().catch(() => {});
    }, interval);
  }

  private handleMessage(
    raw: string,
    connectResolve?: (v: void) => void,
    connectReject?: (e: Error) => void,
  ): void {
    let frame: WsFrame;
    try {
      frame = JSON.parse(raw);
    } catch {
      console.error('[Gateway] 无法解析帧:', raw.slice(0, 200));
      return;
    }

    switch (frame.type) {
      case 'event':
        this.handleEvent(frame, connectResolve, connectReject);
        break;
      case 'res':
        this.handleResponse(frame);
        break;
      case 'req':
        this.handleIncomingRequest(frame);
        break;
    }
  }

  /** 处理 Gateway 事件 */
  private handleEvent(
    frame: { event: string; payload: Record<string, unknown> },
    connectResolve?: (v: void) => void,
    connectReject?: (e: Error) => void,
  ): void {
    if (frame.event === 'connect.challenge') {
      // 收到挑战，发送 connect 请求
      const nonce = frame.payload.nonce as string;
      this.sendConnect(nonce).then(() => {
        // connect 响应会在 handleResponse 中处理
      }).catch((err) => {
        connectReject?.(err);
      });
      return;
    }

    // 通用事件转发
    this.emit('event', frame.event, frame.payload);
    this.emit(`event:${frame.event}`, frame.payload);
  }

  /** 处理响应帧 */
  private handleResponse(frame: WsResponse): void {
    const pending = this.pendingRequests.get(frame.id);
    if (pending) {
      this.pendingRequests.delete(frame.id);
      pending.resolve(frame);
    }

    // 检查是否是 connect 响应
    if (frame.ok && frame.payload?.type === 'hello-ok') {
      console.log('[Gateway] 握手成功，协议版本:', frame.payload.protocol);
      // 保存 deviceToken
      const auth = frame.payload.auth as { deviceToken?: string } | undefined;
      if (auth?.deviceToken) {
        this.deviceToken = auth.deviceToken;
      }
      this.setStatus('connected');
    }
  }

  /** 处理 Gateway 发来的命令请求 */
  private async handleIncomingRequest(frame: {
    type: 'req'; id: string; method: string; params: Record<string, unknown>;
  }): Promise<void> {
    const handler = this.commandHandlers.get(frame.method);
    if (!handler) {
      this.sendResponse(frame.id, false, undefined, `未知命令: ${frame.method}`);
      return;
    }

    try {
      const result = await handler(frame.params);
      this.sendResponse(frame.id, true, result as Record<string, unknown>);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      this.sendResponse(frame.id, false, undefined, msg);
    }
  }

  /** 发送 connect 握手 */
  private async sendConnect(nonce: string): Promise<void> {
    const commands = Array.from(this.commandHandlers.keys());
    const id = uuidv4();
    const frame = {
      type: 'req',
      id,
      method: 'connect',
      params: {
        minProtocol: PROTOCOL_VERSION,
        maxProtocol: PROTOCOL_VERSION,
        client: {
          id: 'acolyte-win',
          version: '0.1.0',
          platform: 'windows',
          mode: 'node',
        },
        role: 'node',
        scopes: [],
        caps: ['canvas', 'desktop'],
        commands,
        permissions: {
          'desktop.action': true,
          'canvas.navigate': true,
        },
        auth: {
          token: this.deviceToken || this.config.token || '',
        },
        device: {
          id: this.config.deviceId,
          nonce,
        },
      },
    };

    this.ws!.send(JSON.stringify(frame));
    // connect 响应在 handleResponse 中处理
    this.pendingRequests.set(id, {
      resolve: () => {},
      reject: (err) => console.error('[Gateway] connect 失败:', err),
    });
  }

  /** 发送响应帧 */
  private sendResponse(
    id: string,
    ok: boolean,
    payload?: Record<string, unknown>,
    error?: string,
  ): void {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return;
    const frame: WsResponse = { type: 'res', id, ok, ...(ok ? { payload } : { error }) };
    this.ws.send(JSON.stringify(frame));
  }
}
