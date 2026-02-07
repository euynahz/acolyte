/**
 * 设备认证 Token 持久化存储
 * 与 OpenClaw 的 device-auth.json 格式兼容
 */
import fs from 'fs';
import path from 'path';
import os from 'os';

interface TokenEntry {
  token: string;
  role: string;
  scopes: string[];
  updatedAtMs: number;
}

interface AuthStore {
  version: 1;
  deviceId: string;
  tokens: Record<string, TokenEntry>;
}

const AUTH_FILE = 'device-auth.json';

function resolveAuthPath(): string {
  return path.join(os.homedir(), '.openclaw', 'identity', AUTH_FILE);
}

function readStore(filePath: string): AuthStore | null {
  try {
    if (!fs.existsSync(filePath)) return null;
    const raw = fs.readFileSync(filePath, 'utf8');
    const parsed = JSON.parse(raw);
    if (parsed?.version !== 1 || typeof parsed.deviceId !== 'string') return null;
    if (!parsed.tokens || typeof parsed.tokens !== 'object') return null;
    return parsed;
  } catch {
    return null;
  }
}

function writeStore(filePath: string, store: AuthStore): void {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, JSON.stringify(store, null, 2) + '\n');
}

export class DeviceAuthStore {
  private filePath: string;

  constructor() {
    this.filePath = resolveAuthPath();
  }

  /** 加载已存储的 token */
  load(deviceId: string, role: string): string | null {
    const store = readStore(this.filePath);
    if (!store || store.deviceId !== deviceId) return null;
    return store.tokens[role]?.token ?? null;
  }

  /** 保存 token */
  save(deviceId: string, role: string, token: string, scopes: string[]): void {
    const existing = readStore(this.filePath);
    const next: AuthStore = {
      version: 1,
      deviceId,
      tokens: existing?.deviceId === deviceId ? { ...existing.tokens } : {},
    };
    next.tokens[role] = {
      token, role, scopes,
      updatedAtMs: Date.now(),
    };
    writeStore(this.filePath, next);
  }

  /** 清除 token */
  clear(deviceId: string, role: string): void {
    const store = readStore(this.filePath);
    if (!store || store.deviceId !== deviceId) return;
    delete store.tokens[role];
    writeStore(this.filePath, store);
  }
}
