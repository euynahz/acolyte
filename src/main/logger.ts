/**
 * 命令执行日志持久化
 * 写入 ~/.openclaw/acolyte/logs/ 目录
 */
import fs from 'fs';
import path from 'path';
import os from 'os';

const LOG_DIR = path.join(os.homedir(), '.openclaw', 'acolyte', 'logs');
const MAX_LOG_SIZE = 5 * 1024 * 1024; // 5MB per file
const MAX_LOG_FILES = 7; // 保留最近7个日志文件

function ensureLogDir(): void {
  fs.mkdirSync(LOG_DIR, { recursive: true });
}

function todayFileName(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}.log`;
}

function rotateOldLogs(): void {
  try {
    const files = fs.readdirSync(LOG_DIR)
      .filter((f) => f.endsWith('.log'))
      .sort()
      .reverse();
    for (const f of files.slice(MAX_LOG_FILES)) {
      fs.unlinkSync(path.join(LOG_DIR, f));
    }
  } catch { /* ignore */ }
}

export interface CommandLogEntry {
  command: string;
  id: string;
  ok: boolean;
  error?: string;
  ts: number;
}

export class Logger {
  private fd: number | null = null;
  private currentFile = '';
  private initialized = false;

  /** 初始化日志系统 */
  init(): void {
    if (this.initialized) return;
    ensureLogDir();
    rotateOldLogs();
    this.openFile();
    this.initialized = true;
  }

  /** 记录命令执行日志 */
  logCommand(entry: CommandLogEntry): void {
    if (!this.initialized) this.init();
    this.ensureCurrentFile();
    const ts = new Date(entry.ts).toISOString();
    const status = entry.ok ? 'OK' : 'FAIL';
    const err = entry.error ? ` | ${entry.error}` : '';
    const line = `[${ts}] ${status} ${entry.command} (${entry.id})${err}\n`;
    this.write(line);
  }

  /** 记录通用日志 */
  log(level: 'INFO' | 'WARN' | 'ERROR', msg: string): void {
    if (!this.initialized) this.init();
    this.ensureCurrentFile();
    const ts = new Date().toISOString();
    this.write(`[${ts}] ${level} ${msg}\n`);
  }

  /** 记录连接状态变化 */
  logConnection(status: string): void {
    this.log('INFO', `Gateway connection: ${status}`);
  }

  /** 关闭日志文件 */
  close(): void {
    if (this.fd !== null) {
      try { fs.closeSync(this.fd); } catch { /* ignore */ }
      this.fd = null;
    }
  }

  // ---- 私有方法 ----

  private openFile(): void {
    const fileName = todayFileName();
    const filePath = path.join(LOG_DIR, fileName);
    this.currentFile = fileName;
    try {
      this.fd = fs.openSync(filePath, 'a');
    } catch { /* ignore */ }
  }

  private ensureCurrentFile(): void {
    const today = todayFileName();
    if (today !== this.currentFile) {
      this.close();
      rotateOldLogs();
      this.openFile();
    }
  }

  private write(line: string): void {
    if (this.fd === null) return;
    try {
      fs.writeSync(this.fd, line);
    } catch { /* ignore */ }
  }
}

/** 全局单例 */
export const logger = new Logger();
