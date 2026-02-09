/**
 * midscene-pc 桥接模块
 * 管理 PCDevice 和 PCAgent 的生命周期
 * 将 Agent 指令转发给 midscene 执行
 */
import { EventEmitter } from 'events';
import type { MidsceneConfig } from '../config';

export type MidsceneStatus = 'idle' | 'initializing' | 'ready' | 'busy' | 'error';

export class MidsceneBridge extends EventEmitter {
  private config: MidsceneConfig;
  private status: MidsceneStatus = 'idle';
  // midscene-pc 的实例（延迟加载，避免原生依赖编译问题）
  private device: unknown = null;
  private agent: unknown = null;

  constructor(config: MidsceneConfig = {}) {
    super();
    this.config = config;
  }

  getStatus(): MidsceneStatus {
    return this.status;
  }

  /** 初始化 midscene-pc 设备和 Agent */
  async initialize(): Promise<void> {
    this.setStatus('initializing');
    try {
      // 设置环境变量
      if (this.config.apiKey) {
        process.env.OPENAI_API_KEY = this.config.apiKey;
      }
      if (this.config.baseUrl) {
        process.env.OPENAI_BASE_URL = this.config.baseUrl;
      }
      if (this.config.modelName) {
        process.env.MIDSCENE_MODEL_NAME = this.config.modelName;
      }
      if (this.config.useQwen3VL !== undefined) {
        process.env.MIDSCENE_USE_QWEN3_VL = String(this.config.useQwen3VL);
      }

      // 动态加载 midscene-pc（可能未安装）
      const midscene = await this.loadMidscene();
      if (!midscene) {
        console.warn('[Midscene] midscene-pc 未安装，桌面自动化不可用');
        this.setStatus('idle');
        return;
      }

      const { PCDevice, localPCService } = midscene;
      this.device = new PCDevice({
        pcService: localPCService,
        launchOptions: {
          screenArea: { preferManual: false },
        },
      });
      await (this.device as any).launch();

      const { PCAgent } = midscene;
      this.agent = new PCAgent(this.device);

      this.setStatus('ready');
      console.log('[Midscene] 初始化完成');
    } catch (err) {
      console.error('[Midscene] 初始化失败:', err);
      this.setStatus('error');
      throw err;
    }
  }

  /** 执行桌面操作 */
  async action(instruction: string): Promise<string> {
    if (!this.agent) {
      throw new Error('Midscene 未初始化');
    }
    this.setStatus('busy');
    try {
      await (this.agent as any).aiAction(instruction);
      this.setStatus('ready');
      return '操作完成';
    } catch (err) {
      this.setStatus('ready');
      throw err;
    }
  }

  /** 查询屏幕内容 */
  async query(question: string): Promise<string> {
    if (!this.agent) {
      throw new Error('Midscene 未初始化');
    }
    this.setStatus('busy');
    try {
      const result = await (this.agent as any).aiOutput(question);
      this.setStatus('ready');
      return result;
    } catch (err) {
      this.setStatus('ready');
      throw err;
    }
  }

  /** 销毁 midscene 实例 */
  async destroy(): Promise<void> {
    this.agent = null;
    this.device = null;
    this.setStatus('idle');
    console.log('[Midscene] 已销毁');
  }

  // ---- 私有方法 ----

  private setStatus(status: MidsceneStatus): void {
    this.status = status;
    this.emit('status-changed', status);
  }

  /** 动态加载 midscene-pc */
  private async loadMidscene(): Promise<any | null> {
    try {
      return require('midscene-pc');
    } catch {
      return null;
    }
  }
}
