/**
 * OpenClaw Gateway WebSocket 客户端
 * 实现 Node 角色的连接、握手、命令分发
 * 对齐 OpenClaw 真实协议实现
 */
import WebSocket from 'ws';
import { randomUUID } from 'crypto';
import { EventEmitter } from 'events';
import type { ConnectionStatus, WsFrame, WsResponse } from '../../shared/protocol';
import {
  loadOrCreateDeviceIdentity,
  buildAuthPayload,
  signPayload,
  publicKeyBase64Url,
  type DeviceIdentity,
} from './device-identity';
import { DeviceAuthStore } from './device-auth-store';

const PROTOCOL_VERSION = 3;
const CLIENT_ID = 'node-host';
const CLIENT_MODE = 'node';
const CLIENT_VERSION = '0.1.0';

export interface GatewayConfig {
  url: string;
  token?: string;
  reconnectInterval?: number;
  caps?: string[];
  commands?: string[];
  permissions?: Record<string, boolean>;
}

export type CommandHandler = (params: Record<string, unknown>) => Promise<unknown>;

export class GatewayClient extends EventEmitter {
  private ws: WebSocket | null = null;
  private config: GatewayConfig;
  private status: ConnectionStatus = 'disconnected';
  private identity: DeviceIdentity;
  private authStore: DeviceAuthStore;
  private commandHandlers = new Map<string, CommandHandler>();
  private pending = new Map<string, {
    resolve: (v: any) => void;
    reject: (e: Error) => void;
    expectFinal?: boolean;
  }>();
  private connectNonce: string | null = null;
  private connectSent = false;
  private closed = false;
  private backoffMs = 1000;
  private tickIntervalMs = 30000;
  private lastTick = 0;
  private tickTimer: NodeJS.Timeout | null = null;
  private connectTimer: NodeJS.Timeout | null = null;
  private reconnectTimer: NodeJS.Timeout | null = null;
  private networkCheckTimer: NodeJS.Timeout | null = null;

  constructor(config: GatewayConfig) {
    super();
    this.config = config;
    this.identity = loadOrCreateDeviceIdentity();
    this.authStore = new DeviceAuthStore();
  }

  getStatus(): ConnectionStatus { return this.status; }

  registerCommand(name: string, handler: CommandHandler): void {
    this.commandHandlers.set(name, handler);
  }

  /** 启动连接 */
  start(): void {
    this.closed = false;
    this.connectSent = false;
    this.connectNonce = null;
    const url = this.config.url;
    console.log(`[Gateway] 连接 ${url}...`);
    this.setStatus('connecting');
    this.ws = new WebSocket(url);
    this.ws.on('open', () => this.queueConnect());
    this.ws.on('message', (d) => this.handleMessage(d.toString()));
    this.ws.on('close', (code, reason) => {
      this.ws = null;
      this.flushPending(new Error(`closed ${code}`));
      this.setStatus('disconnected');
      this.scheduleReconnect();
    });
    this.ws.on('error', (err) => {
      console.error('[Gateway] WS错误:', err.message);
    });
  }

  /** 停止连接 */
  stop(): void {
    this.closed = true;
    if (this.tickTimer) { clearInterval(this.tickTimer); this.tickTimer = null; }
    if (this.connectTimer) { clearTimeout(this.connectTimer); this.connectTimer = null; }
    if (this.reconnectTimer) { clearTimeout(this.reconnectTimer); this.reconnectTimer = null; }
    this.stopNetworkWatch();
    this.ws?.close();
    this.ws = null;
    this.flushPending(new Error('stopped'));
    this.setStatus('disconnected');
  }

  /** 发送请求并等待响应 */
  request(method: string, params: Record<string, unknown> = {}): Promise<any> {
    return new Promise((resolve, reject) => {
      if (!this.ws || this.ws.readyState !== WebSocket.OPEN) {
        return reject(new Error('未连接'));
      }
      const id = randomUUID();
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ type: 'req', id, method, params }));
      setTimeout(() => {
        if (this.pending.has(id)) {
          this.pending.delete(id);
          reject(new Error(`超时: ${method}`));
        }
      }, 30000);
    });
  }

  // ---- 私有方法 ----

  private setStatus(s: ConnectionStatus): void {
    this.status = s;
    this.emit('status-changed', s);
  }

  /** 延迟发送 connect（等待可能的 challenge） */
  private queueConnect(): void {
    this.connectNonce = null;
    this.connectSent = false;
    if (this.connectTimer) clearTimeout(this.connectTimer);
    this.connectTimer = setTimeout(() => this.sendConnect(), 750);
  }

  /** 发送 connect 握手（含 Ed25519 签名） */
  private sendConnect(): void {
    if (this.connectSent) return;
    this.connectSent = true;
    if (this.connectTimer) {
      clearTimeout(this.connectTimer);
      this.connectTimer = null;
    }

    const role = 'node';
    const scopes: string[] = [];
    const nonce = this.connectNonce ?? undefined;
    const storedToken = this.authStore.load(
      this.identity.deviceId, role,
    );
    const authToken = storedToken ?? this.config.token ?? undefined;
    const signedAtMs = Date.now();

    // 构建签名
    const payload = buildAuthPayload({
      deviceId: this.identity.deviceId,
      clientId: CLIENT_ID,
      clientMode: CLIENT_MODE,
      role, scopes, signedAtMs,
      token: authToken ?? null,
      nonce,
    });
    const signature = signPayload(
      this.identity.privateKeyPem, payload,
    );

    const commands = Array.from(this.commandHandlers.keys());
    const params = {
      minProtocol: PROTOCOL_VERSION,
      maxProtocol: PROTOCOL_VERSION,
      client: {
        id: CLIENT_ID,
        version: CLIENT_VERSION,
        platform: 'win32',
        mode: CLIENT_MODE,
        displayName: 'Acolyte',
      },
      role, scopes,
      caps: this.config.caps ?? ['canvas', 'desktop'],
      commands,
      permissions: this.config.permissions ?? {},
      auth: authToken ? { token: authToken } : undefined,
      device: {
        id: this.identity.deviceId,
        publicKey: publicKeyBase64Url(this.identity.publicKeyPem),
        signature,
        signedAt: signedAtMs,
        nonce,
      },
    };

    // 发送 connect 并处理响应
    this.request('connect', params).then((helloOk) => {
      const auth = helloOk?.auth;
      if (auth?.deviceToken) {
        this.authStore.save(
          this.identity.deviceId,
          auth.role ?? role,
          auth.deviceToken,
          auth.scopes ?? [],
        );
      }
      // 设置心跳间隔
      this.backoffMs = 1000;
      this.tickIntervalMs = typeof helloOk?.policy?.tickIntervalMs === 'number'
        ? helloOk.policy.tickIntervalMs : 30000;
      this.lastTick = Date.now();
      this.startTickWatch();
      this.setStatus('connected');
      console.log('[Gateway] 握手成功');
    }).catch((err) => {
      console.error('[Gateway] connect 失败:', err.message);
      this.ws?.close(1008, 'connect failed');
    });
  }

  /** 处理收到的消息 */
  private handleMessage(raw: string): void {
    let parsed: any;
    try { parsed = JSON.parse(raw); }
    catch { return; }

    // 事件帧
    if (parsed.type === 'event') {
      if (parsed.event === 'connect.challenge') {
        const nonce = parsed.payload?.nonce;
        if (typeof nonce === 'string') {
          this.connectNonce = nonce;
          this.sendConnect();
        }
        return;
      }
      if (parsed.event === 'tick') {
        this.lastTick = Date.now();
      }
      // 处理 node.invoke.request 事件
      if (parsed.event === 'node.invoke.request') {
        this.handleInvokeRequest(parsed.payload);
        return;
      }
      this.emit('event', parsed.event, parsed.payload);
      return;
    }

    // 响应帧
    if (parsed.type === 'res') {
      const p = this.pending.get(parsed.id);
      if (!p) return;
      this.pending.delete(parsed.id);
      if (parsed.ok) p.resolve(parsed.payload);
      else p.reject(new Error(parsed.error?.message ?? 'unknown'));
      return;
    }

    // 请求帧（Gateway 调用 Node 命令）
    if (parsed.type === 'req') {
      this.handleIncoming(parsed);
    }
  }

  /** 处理 Gateway 发来的命令调用（req 帧，保留兼容） */
  private async handleIncoming(frame: {
    id: string; method: string; params: Record<string, unknown>;
  }): Promise<void> {
    const handler = this.commandHandlers.get(frame.method);
    if (!handler) {
      this.sendRes(frame.id, false, undefined, `未知命令: ${frame.method}`);
      return;
    }
    try {
      const result = await handler(frame.params);
      this.sendRes(frame.id, true, result as any);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      this.sendRes(frame.id, false, undefined, msg);
    }
  }

  /**
   * 处理 node.invoke.request 事件
   * Gateway 通过事件帧发送命令，Node 用 node.invoke.result 请求帧回复
   */
  private async handleInvokeRequest(payload: any): Promise<void> {
    const { id, command, paramsJSON } = payload ?? {};
    if (!id || !command) {
      console.warn('[Gateway] invoke.request 缺少 id 或 command');
      return;
    }

    let params: Record<string, unknown> = {};
    if (paramsJSON) {
      try { params = JSON.parse(paramsJSON); }
      catch { params = {}; }
    }

    console.log(`[Gateway] 收到命令: ${command} (id=${id})`);

    const handler = this.commandHandlers.get(command);
    if (!handler) {
      console.warn(`[Gateway] 未注册的命令: ${command}`);
      this.sendInvokeResult(id, false, undefined, `未知命令: ${command}`);
      return;
    }

    try {
      const result = await handler(params);
      this.sendInvokeResult(id, true, result);
      this.emit('command-executed', { command, id, ok: true, ts: Date.now() });
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      console.error(`[Gateway] 命令执行失败: ${command}:`, msg);
      this.sendInvokeResult(id, false, undefined, msg);
      this.emit('command-executed', { command, id, ok: false, error: msg, ts: Date.now() });
    }
  }

  /** 发送 node.invoke.result 请求帧给 Gateway */
  private sendInvokeResult(
    invokeId: string, ok: boolean, payload?: any, error?: string,
  ): void {
    const resultParams: Record<string, unknown> = {
      id: invokeId,
      nodeId: this.identity.deviceId,
      ok,
    };
    if (ok && payload !== undefined) {
      resultParams.payloadJSON = JSON.stringify(payload);
    }
    if (!ok && error) {
      resultParams.error = { code: 'COMMAND_FAILED', message: error };
    }
    // 用 request 方法发送，Gateway 会回复 ack
    this.request('node.invoke.result', resultParams).catch((err) => {
      console.error('[Gateway] 发送 invoke.result 失败:', err.message);
    });
  }

  /** 发送响应帧 */
  private sendRes(id: string, ok: boolean, payload?: any, error?: string): void {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return;
    const frame: any = { type: 'res', id, ok };
    if (ok) frame.payload = payload ?? {};
    else frame.error = { message: error ?? 'unknown' };
    this.ws.send(JSON.stringify(frame));
  }

  /** 指数退避重连 */
  private scheduleReconnect(): void {
    if (this.closed) return;
    if (this.tickTimer) {
      clearInterval(this.tickTimer);
      this.tickTimer = null;
    }
    const delay = this.backoffMs;
    this.backoffMs = Math.min(this.backoffMs * 2, 30000);
    console.log(`[Gateway] ${delay}ms 后重连...`);
    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null;
      this.start();
    }, delay);
    this.startNetworkWatch();
  }

  /** tick 心跳监控（超时自动断开） */
  private startTickWatch(): void {
    if (this.tickTimer) clearInterval(this.tickTimer);
    const interval = Math.max(this.tickIntervalMs, 1000);
    this.tickTimer = setInterval(() => {
      if (this.closed || !this.lastTick) return;
      if (Date.now() - this.lastTick > this.tickIntervalMs * 2) {
        console.warn('[Gateway] tick 超时，断开连接');
        this.ws?.close(4000, 'tick timeout');
      }
    }, interval);
  }

  /** 清空所有待处理请求 */
  private flushPending(err: Error): void {
    for (const [, p] of this.pending) p.reject(err);
    this.pending.clear();
  }

  /** 网络恢复检测：定期 DNS 探测，恢复后立即重连 */
  private startNetworkWatch(): void {
    this.stopNetworkWatch();
    const dns = require('dns') as typeof import('dns');
    this.networkCheckTimer = setInterval(() => {
      if (this.closed || this.status === 'connected') {
        this.stopNetworkWatch();
        return;
      }
      dns.resolve('dns.google', (err: Error | null) => {
        if (err) return; // 网络仍不可用
        console.log('[Gateway] 网络恢复，立即重连');
        this.stopNetworkWatch();
        if (this.reconnectTimer) {
          clearTimeout(this.reconnectTimer);
          this.reconnectTimer = null;
        }
        this.backoffMs = 1000;
        this.start();
      });
    }, 3000);
  }

  private stopNetworkWatch(): void {
    if (this.networkCheckTimer) {
      clearInterval(this.networkCheckTimer);
      this.networkCheckTimer = null;
    }
  }
}
