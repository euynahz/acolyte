/**
 * 读取 OpenClaw 配置
 */
import fs from 'fs';
import path from 'path';
import os from 'os';

const CONFIG_PATH = path.join(
  os.homedir(), '.openclaw', 'openclaw.json',
);

const ACOLYTE_CONFIG_PATH = path.join(
  os.homedir(), '.openclaw', 'acolyte', 'config.json',
);

/** midscene 视觉模型配置 */
export interface MidsceneConfig {
  /** API 密钥 */
  apiKey?: string;
  /** API 基础 URL（默认阿里云 dashscope） */
  baseUrl?: string;
  /** 模型名称（默认 qwen3-vl-plus） */
  modelName?: string;
  /** 是否使用 Qwen3 VL（默认 true） */
  useQwen3VL?: boolean;
}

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
  midscene?: MidsceneConfig;
}

/** Acolyte 独立配置 */
export interface AcolyteConfig {
  midscene?: MidsceneConfig;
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

/** 读取 Acolyte 独立配置 */
export function loadAcolyteConfig(): AcolyteConfig | null {
  try {
    if (!fs.existsSync(ACOLYTE_CONFIG_PATH)) return null;
    const raw = fs.readFileSync(ACOLYTE_CONFIG_PATH, 'utf-8');
    return JSON.parse(raw) as AcolyteConfig;
  } catch {
    console.warn('[Config] 读取 acolyte/config.json 失败');
    return null;
  }
}

/** 保存 Acolyte 独立配置 */
export function saveAcolyteConfig(config: AcolyteConfig): void {
  const dir = path.dirname(ACOLYTE_CONFIG_PATH);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(ACOLYTE_CONFIG_PATH, JSON.stringify(config, null, 2), 'utf-8');
}

/**
 * 获取合并后的 midscene 配置
 * 优先级: Acolyte 配置 > OpenClaw 配置 > 环境变量
 */
export function resolveMidsceneConfig(
  ocCfg: OpenClawConfig | null,
): MidsceneConfig {
  const acolyteCfg = loadAcolyteConfig();
  const oc = ocCfg?.midscene ?? {};
  const ac = acolyteCfg?.midscene ?? {};

  return {
    apiKey: ac.apiKey ?? oc.apiKey
      ?? process.env.OPENAI_API_KEY,
    baseUrl: ac.baseUrl ?? oc.baseUrl
      ?? process.env.OPENAI_BASE_URL,
    modelName: ac.modelName ?? oc.modelName
      ?? process.env.MIDSCENE_MODEL_NAME,
    useQwen3VL: ac.useQwen3VL ?? oc.useQwen3VL,
  };
}
