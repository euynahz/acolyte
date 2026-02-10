/**
 * midscene-pc 桥接模块
 * 管理 PCDevice 和 PCAgent 的生命周期
 * 将 Agent 指令转发给 midscene 执行
 */
import { EventEmitter } from 'events';
import { randomUUID } from 'crypto';
import type { MidsceneConfig } from '../config';

export type MidsceneStatus = 'idle' | 'initializing' | 'ready' | 'busy' | 'error';

export interface AsyncTask {
  id: string;
  type: 'action' | 'query';
  instruction: string;
  status: 'pending' | 'running' | 'done' | 'error';
  result?: unknown;
  error?: string;
  createdAt: number;
  finishedAt?: number;
}

export class MidsceneBridge extends EventEmitter {
  private config: MidsceneConfig;
  private status: MidsceneStatus = 'idle';
  // midscene-pc 的实例（延迟加载，避免原生依赖编译问题）
  private device: unknown = null;
  private agent: unknown = null;
  // 异步任务队列
  private tasks: Map<string, AsyncTask> = new Map();
  private taskQueue: string[] = [];
  private processing = false;
  private static readonly MAX_TASKS = 50;
  private static readonly TASK_TTL = 10 * 60 * 1000; // 10 min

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

      // Patch: node-gui 的 Monitor 对象属性是 native method 而非值，
      // midscene-pc 的 AbstractMonitor getter 直接返回函数引用而非调用结果。
      // 包装 allMonitors 返回纯数据对象。
      const patchedService = {
        ...localPCService,
        allMonitors: async () => {
          const monitors = await localPCService.allMonitors();
          return monitors.map((m: any) => {
            const inner = m._monitor;
            if (!inner) return m;
            const plain: any = {
              _monitor: inner,
              id: typeof inner.id === 'function' ? inner.id() : (m.id ?? 0),
              name: typeof inner.name === 'function' ? inner.name() : (m.name ?? ''),
              x: typeof inner.x === 'function' ? inner.x() : (m.x ?? 0),
              y: typeof inner.y === 'function' ? inner.y() : (m.y ?? 0),
              width: typeof inner.width === 'function' ? inner.width() : (m.width ?? 0),
              height: typeof inner.height === 'function' ? inner.height() : (m.height ?? 0),
              scaleFactor: typeof inner.scaleFactor === 'function' ? inner.scaleFactor() : (m.scaleFactor ?? 1),
              isPrimary: typeof inner.isPrimary === 'function' ? inner.isPrimary() : (m.isPrimary ?? false),
              rotation: typeof inner.rotation === 'function' ? inner.rotation() : (m.rotation ?? 0),
              frequency: typeof inner.frequency === 'function' ? inner.frequency() : (m.frequency ?? 0),
              captureImage: () => m.captureImage(),
            };
            return plain;
          });
        },
      };

      this.device = new PCDevice({
        pcService: patchedService,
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

  // ---- 异步任务 API ----

  /** 提交异步任务，立即返回 taskId */
  submitTask(type: 'action' | 'query', instruction: string): string {
    this.cleanupOldTasks();
    const id = randomUUID().slice(0, 8);
    const task: AsyncTask = {
      id,
      type,
      instruction,
      status: 'pending',
      createdAt: Date.now(),
    };
    this.tasks.set(id, task);
    this.taskQueue.push(id);
    console.log(`[Midscene] submitTask ${id}: type=${type}, processing=${this.processing}, queueLen=${this.taskQueue.length}, status=${this.getStatus()}`);
    this.processQueue().catch((err) => {
      console.error(`[Midscene] processQueue error:`, err);
    });
    return id;
  }

  /** 查询任务结果 */
  getTask(taskId: string): AsyncTask | null {
    return this.tasks.get(taskId) ?? null;
  }

  /** 清理过期任务 */
  private cleanupOldTasks(): void {
    const now = Date.now();
    for (const [id, task] of this.tasks) {
      if (now - task.createdAt > MidsceneBridge.TASK_TTL) {
        this.tasks.delete(id);
      }
    }
    // 硬上限
    if (this.tasks.size > MidsceneBridge.MAX_TASKS) {
      const oldest = [...this.tasks.keys()].slice(0, this.tasks.size - MidsceneBridge.MAX_TASKS);
      for (const id of oldest) this.tasks.delete(id);
    }
  }

  /** 共享初始化 promise，预初始化和 ensureReady 共用 */
  private initPromise: Promise<void> | null = null;

  /** 预初始化（外部调用，非阻塞） */
  preInit(): void {
    if (this.status === 'ready' || this.initPromise) return;
    this.initPromise = this.initialize()
      .catch((err) => {
        console.warn('[Midscene] 预初始化失败:', err?.message ?? err);
      })
      .finally(() => { this.initPromise = null; });
  }

  /** 确保 midscene 就绪（内部用，processQueue 调用） */
  private async ensureReady(): Promise<void> {
    // 快速路径
    if (this.status === 'ready') return;

    // 如果有正在进行的初始化（包括预初始化），等它
    if (this.initPromise) {
      await this.initPromise;
      if (this.getStatus() === 'ready') return;
    }

    // error 状态：重置后重试
    if (this.status === 'error') {
      await this.destroy();
      this.initPromise = null;
    }

    // 重新读取状态（destroy 可能改变了它）
    const st = this.getStatus();

    // idle：发起新的初始化
    if (st === 'idle') {
      if (!this.initPromise) {
        this.initPromise = this.initialize().finally(() => { this.initPromise = null; });
      }
      await this.initPromise;
      return;
    }

    // busy/initializing：等操作完成
    if (st === 'busy' || st === 'initializing') {
      await new Promise<void>((resolve, reject) => {
        const timeout = setTimeout(() => reject(new Error('等待 Midscene 超时 (120s)')), 120000);
        const check = () => {
          const s = this.getStatus();
          if (s === 'ready') { clearTimeout(timeout); resolve(); }
          else if (s === 'error' || s === 'idle') { clearTimeout(timeout); reject(new Error(`Midscene 状态: ${s}`)); }
          else setTimeout(check, 500);
        };
        check();
      });
    }

    if (this.getStatus() !== 'ready') {
      throw new Error(`Midscene 状态异常: ${this.getStatus()}`);
    }
  }

  /** 串行处理任务队列 */
  private async processQueue(): Promise<void> {
    if (this.processing) return;
    this.processing = true;
    try {
      while (this.taskQueue.length > 0) {
        const taskId = this.taskQueue.shift()!;
        const task = this.tasks.get(taskId);
        if (!task || task.status !== 'pending') continue;
        task.status = 'running';
        try {
          console.log(`[Midscene] Task ${taskId}: ensureReady (status=${this.getStatus()})`);
          await this.ensureReady();
          console.log(`[Midscene] Task ${taskId}: ready, executing ${task.type}`);
          if (task.type === 'action') {
            task.result = await this.action(task.instruction);
          } else {
            task.result = await this.query(task.instruction);
          }
          console.log(`[Midscene] Task ${taskId}: done`);
          task.status = 'done';
        } catch (err: any) {
          console.error(`[Midscene] Task ${taskId}: error:`, err?.message ?? err);
          task.status = 'error';
          task.error = err?.message ?? String(err);
        }
        task.finishedAt = Date.now();
      }
    } finally {
      this.processing = false;
    }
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
