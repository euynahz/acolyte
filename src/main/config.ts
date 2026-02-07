/**
 * 读取 OpenClaw 配置
 */
import fs from 'fs';
import path from 'path';
import os from 'os';

const CONFIG_PATH = path.join(
  os.homedir(), '.openclaw', 'openclaw.json',
);

export interface OpenClawConfig {
  gateway?: {
    port?: number;
    auth?: {
      mode?: string;
      token?: string;
    };
  };
  /** 浏览器控制配置 */
  browser?: {
    enabled?: boolean;
    cdpUrl?: string;
    executablePath?: string;
    headless?: boolean;
  };
  /** midscene 桌面自动化配置 */
  midscene?: {
    apiKey?: string;
    baseUrl?: string;
    modelName?: string;
  };
}

/** 读取 openclaw.json 配置 */
export function loadOpenClawConfig(): OpenClawConfig | null {
  try {
    if (!fs.existsSync(CONFIG_PATH)) return null;
    const raw = fs.readFileSync(CONFIG_PATH, 'utf-8');
    return JSON.parse(raw) as OpenClawConfig;
  } catch {
    console.warn('[Config] 读取 openclaw.json 失败');
    return null;
  }
}
