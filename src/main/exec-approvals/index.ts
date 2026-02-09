/**
 * Exec Approvals 模块
 * 管理 ~/.openclaw/exec-approvals.json 文件
 * 对齐 OpenClaw Node 协议
 */
import fs from 'fs';
import path from 'path';
import os from 'os';
import crypto from 'crypto';

// ---- 类型定义 ----

export interface AllowlistEntry {
  id?: string;
  pattern: string;
  note?: string;
}

export interface AgentConfig {
  security?: 'deny' | 'allowlist' | 'full';
  ask?: 'always' | 'off' | 'on-miss';
  askFallback?: 'deny' | 'allowlist' | 'full';
  autoAllowSkills?: boolean;
  allowlist?: AllowlistEntry[];
}

export interface DefaultsConfig {
  security?: 'deny' | 'allowlist' | 'full';
  ask?: 'always' | 'off' | 'on-miss';
  askFallback?: 'deny' | 'allowlist' | 'full';
  autoAllowSkills?: boolean;
}

export interface ExecApprovalsFile {
  version: number;
  socket?: {
    path?: string;
    token?: string;
  };
  defaults?: DefaultsConfig;
  agents?: Record<string, AgentConfig>;
}

export interface ExecApprovalsSnapshot {
  path: string;
  exists: boolean;
  raw: string | null;
  file: ExecApprovalsFile;
  hash: string;
}

// ---- 路径解析 ----

const DEFAULT_FILE = '~/.openclaw/exec-approvals.json';
const DEFAULT_SOCKET = '~/.openclaw/exec-approvals.sock';

function expandHome(value: string): string {
  if (!value) return value;
  if (value === '~') return os.homedir();
  if (value.startsWith('~/') || value.startsWith('~\\')) {
    return path.join(os.homedir(), value.slice(2));
  }
  return value;
}

export function resolveExecApprovalsPath(): string {
  return expandHome(DEFAULT_FILE);
}

function resolveExecApprovalsSocketPath(): string {
  return expandHome(DEFAULT_SOCKET);
}

function hashRaw(raw: string | null): string {
  return crypto.createHash('sha256').update(raw ?? '').digest('hex');
}

// ---- Allowlist ID 补全 ----

function ensureAllowlistIds(allowlist?: AllowlistEntry[]): AllowlistEntry[] | undefined {
  if (!Array.isArray(allowlist) || allowlist.length === 0) return allowlist;
  let changed = false;
  const next = allowlist.map((entry) => {
    if (entry.id) return entry;
    changed = true;
    return { ...entry, id: crypto.randomUUID() };
  });
  return changed ? next : allowlist;
}

// ---- Normalize ----

export function normalizeExecApprovals(file: any): ExecApprovalsFile {
  const agents: Record<string, AgentConfig> = { ...(file.agents ?? {}) };

  // 补全 allowlist IDs
  for (const [key, agent] of Object.entries(agents)) {
    const a = agent as AgentConfig;
    const allowlist = ensureAllowlistIds(a.allowlist);
    if (allowlist !== a.allowlist) {
      agents[key] = { ...a, allowlist };
    }
  }

  const socketPath = file.socket?.path?.trim();
  const token = file.socket?.token?.trim();

  return {
    version: 1,
    socket: {
      path: socketPath && socketPath.length > 0 ? socketPath : undefined,
      token: token && token.length > 0 ? token : undefined,
    },
    defaults: {
      security: file.defaults?.security,
      ask: file.defaults?.ask,
      askFallback: file.defaults?.askFallback,
      autoAllowSkills: file.defaults?.autoAllowSkills,
    },
    agents,
  };
}

// ---- 文件目录确保 ----

function ensureDir(filePath: string): void {
  const dir = path.dirname(filePath);
  fs.mkdirSync(dir, { recursive: true });
}

function generateToken(): string {
  return crypto.randomBytes(24).toString('base64url');
}

// ---- 读取快照 ----

export function readExecApprovalsSnapshot(): ExecApprovalsSnapshot {
  const filePath = resolveExecApprovalsPath();

  if (!fs.existsSync(filePath)) {
    return {
      path: filePath,
      exists: false,
      raw: null,
      file: normalizeExecApprovals({ version: 1, agents: {} }),
      hash: hashRaw(null),
    };
  }

  const raw = fs.readFileSync(filePath, 'utf8');
  let parsed: any = null;
  try {
    parsed = JSON.parse(raw);
  } catch {
    parsed = null;
  }

  const file = parsed?.version === 1
    ? normalizeExecApprovals(parsed)
    : normalizeExecApprovals({ version: 1, agents: {} });

  return {
    path: filePath,
    exists: true,
    raw,
    file,
    hash: hashRaw(raw),
  };
}

// ---- 保存文件 ----

export function saveExecApprovals(file: ExecApprovalsFile): void {
  const filePath = resolveExecApprovalsPath();
  ensureDir(filePath);
  fs.writeFileSync(filePath, `${JSON.stringify(file, null, 2)}\n`, 'utf8');
}

// ---- 确保文件存在（含 socket 配置） ----

export function ensureExecApprovals(): ExecApprovalsFile {
  const filePath = resolveExecApprovalsPath();
  let current: ExecApprovalsFile;

  if (fs.existsSync(filePath)) {
    try {
      const raw = fs.readFileSync(filePath, 'utf8');
      const parsed = JSON.parse(raw);
      current = parsed?.version === 1
        ? normalizeExecApprovals(parsed)
        : normalizeExecApprovals({ version: 1, agents: {} });
    } catch {
      current = normalizeExecApprovals({ version: 1, agents: {} });
    }
  } else {
    current = normalizeExecApprovals({ version: 1, agents: {} });
  }

  const socketPath = current.socket?.path?.trim();
  const token = current.socket?.token?.trim();

  const updated: ExecApprovalsFile = {
    ...current,
    socket: {
      path: socketPath && socketPath.length > 0
        ? socketPath : resolveExecApprovalsSocketPath(),
      token: token && token.length > 0
        ? token : generateToken(),
    },
  };

  saveExecApprovals(updated);
  return updated;
}

// ---- Redact（隐藏 socket token） ----

export function redactExecApprovals(file: ExecApprovalsFile): ExecApprovalsFile {
  const socketPath = file.socket?.path?.trim();
  return {
    ...file,
    socket: socketPath ? { path: socketPath } : undefined,
  };
}

// ---- BaseHash 乐观锁校验 ----

export function requireBaseHash(
  params: Record<string, unknown>,
  snapshot: ExecApprovalsSnapshot,
): void {
  if (!snapshot.exists) return;
  if (!snapshot.hash) {
    throw new Error('exec approvals base hash unavailable; reload and retry');
  }
  const baseHash = typeof params.baseHash === 'string'
    ? params.baseHash.trim() : '';
  if (!baseHash) {
    throw new Error('exec approvals base hash required; reload and retry');
  }
  if (baseHash !== snapshot.hash) {
    throw new Error('exec approvals changed; reload and retry');
  }
}
