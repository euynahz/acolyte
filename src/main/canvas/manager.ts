/**
 * Canvas 窗口管理
 * 独立 WebView2 窗口，支持 A2UI 渲染
 */
import { BrowserWindow } from 'electron';
import path from 'path';
import fs from 'fs';
import os from 'os';
import { loadWindowBounds, trackWindowBounds } from '../window-state';

/** Canvas 根目录 */
const CANVAS_ROOT = path.join(
  os.homedir(), '.openclaw', 'canvas',
);

export class CanvasManager {
  private win: BrowserWindow | null = null;
  private session = 'main';
  private gatewayHost = '127.0.0.1';
  private canvasPort = 18793;

  /** 显示 Canvas 窗口（等待窗口就绪） */
  async present(): Promise<void> {
    if (this.win && !this.win.isDestroyed()) {
      this.win.show();
      this.win.focus();
      return;
    }
    await this.createWindow();
  }

  /** 隐藏 Canvas 窗口 */
  hide(): void {
    this.win?.hide();
  }

  /** 导航到指定 URL 或本地路径 */
  async navigate(url: string): Promise<void> {
    await this.present();
    if (url.startsWith('http://') || url.startsWith('https://')) {
      await this.win!.loadURL(url);
    } else {
      // 本地 canvas 路径
      const localPath = path.join(
        CANVAS_ROOT, this.session, url,
      );
      if (fs.existsSync(localPath)) {
        await this.win!.loadFile(localPath);
      } else {
        // 加载 A2UI 默认页面
        const a2uiUrl = `http://${this.gatewayHost}:${this.canvasPort}/__openclaw__/a2ui/`;
        await this.win!.loadURL(a2uiUrl);
      }
    }
  }

  /** 在 Canvas 中执行 JavaScript */
  async evaluate(js: string): Promise<unknown> {
    if (!this.win || this.win.isDestroyed()) {
      throw new Error('Canvas 窗口未打开');
    }
    return this.win.webContents.executeJavaScript(js);
  }

  /** 截取 Canvas 快照 */
  async snapshot(format: 'png' | 'jpg' = 'png', maxWidth?: number, quality?: number): Promise<{ format: string; base64: string }> {
    if (!this.win || this.win.isDestroyed()) {
      throw new Error('Canvas 窗口未打开');
    }
    const img = await this.win.webContents.capturePage();
    let buf: Buffer;
    if (format === 'jpg') {
      buf = img.toJPEG(Math.round((quality ?? 0.85) * 100));
    } else {
      buf = img.toPNG();
    }
    // TODO: maxWidth 缩放（需要 sharp 或 nativeImage resize）
    return { format, base64: buf.toString('base64') };
  }

  /** A2UI: 推送 JSONL 文本内容 */
  async a2uiPush(text?: string, jsonl?: string): Promise<void> {
    this.present();
    // 通过 JS 注入 A2UI 数据
    const payload = jsonl ?? text ?? '';
    const escaped = JSON.stringify(payload);
    await this.win!.webContents.executeJavaScript(
      `window.__openclaw_a2ui_push?.(${escaped})`,
    );
  }

  /** A2UI: 推送 JSONL 文件内容 */
  async a2uiPushJSONL(jsonlPath: string): Promise<void> {
    if (!fs.existsSync(jsonlPath)) {
      throw new Error(`JSONL 文件不存在: ${jsonlPath}`);
    }
    const content = fs.readFileSync(jsonlPath, 'utf-8');
    await this.a2uiPush(undefined, content);
  }

  /** A2UI: 重置画布 */
  async a2uiReset(): Promise<void> {
    if (!this.win || this.win.isDestroyed()) return;
    await this.win.webContents.executeJavaScript(
      `window.__openclaw_a2ui_reset?.()`,
    );
  }

  /** 销毁 Canvas 窗口 */
  destroy(): void {
    if (this.win && !this.win.isDestroyed()) {
      this.win.destroy();
    }
    this.win = null;
  }

  // ---- 私有方法 ----

  private async createWindow(): Promise<void> {
    const bounds = loadWindowBounds('canvas', { width: 600, height: 500 });

    this.win = new BrowserWindow({
      ...(bounds.x >= 0 ? { x: bounds.x, y: bounds.y } : {}),
      width: bounds.width,
      height: bounds.height,
      title: 'Acolyte Canvas',
      show: false,
      webPreferences: {
        contextIsolation: true,
        nodeIntegration: false,
      },
    });

    // 恢复最大化状态
    if (bounds.maximized) {
      this.win.maximize();
    }

    // 自动追踪窗口位置
    trackWindowBounds('canvas', this.win);

    this.win.on('close', (e) => {
      e.preventDefault();
      this.win?.hide();
    });

    // 等待窗口就绪后再显示
    const readyPromise = new Promise<void>((resolve) => {
      this.win!.once('ready-to-show', () => {
        this.win?.show();
        resolve();
      });
    });

    // 默认加载 A2UI 页面
    const a2uiUrl = `http://${this.gatewayHost}:${this.canvasPort}/__openclaw__/a2ui/`;
    try {
      await this.win.loadURL(a2uiUrl);
    } catch {
      await this.win.loadURL('about:blank');
    }

    await readyPromise;
  }
}