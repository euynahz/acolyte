/**
 * Canvas 窗口管理
 * 独立 WebView2 窗口，支持 A2UI 渲染
 */
import { BrowserWindow } from 'electron';
import path from 'path';
import fs from 'fs';
import os from 'os';

/** Canvas 根目录 */
const CANVAS_ROOT = path.join(
  os.homedir(), '.openclaw', 'canvas',
);

export class CanvasManager {
  private win: BrowserWindow | null = null;
  private session = 'main';
  private gatewayHost = '127.0.0.1';
  private canvasPort = 18793;

  /** 显示 Canvas 窗口 */
  present(): void {
    if (this.win && !this.win.isDestroyed()) {
      this.win.show();
      this.win.focus();
      return;
    }
    this.createWindow();
  }

  /** 隐藏 Canvas 窗口 */
  hide(): void {
    this.win?.hide();
  }

  /** 导航到指定 URL 或本地路径 */
  async navigate(url: string): Promise<void> {
    this.present();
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
  async snapshot(): Promise<string> {
    if (!this.win || this.win.isDestroyed()) {
      throw new Error('Canvas 窗口未打开');
    }
    const img = await this.win.webContents.capturePage();
    return img.toPNG().toString('base64');
  }

  /** 销毁 Canvas 窗口 */
  destroy(): void {
    if (this.win && !this.win.isDestroyed()) {
      this.win.destroy();
    }
    this.win = null;
  }

  // ---- 私有方法 ----

  private createWindow(): void {
    this.win = new BrowserWindow({
      width: 600,
      height: 500,
      title: 'Acolyte Canvas',
      show: false,
      webPreferences: {
        contextIsolation: true,
        nodeIntegration: false,
      },
    });

    this.win.on('close', (e) => {
      e.preventDefault();
      this.win?.hide();
    });

    // 默认加载 A2UI 页面
    const a2uiUrl = `http://${this.gatewayHost}:${this.canvasPort}/__openclaw__/a2ui/`;
    this.win.loadURL(a2uiUrl).catch(() => {
      // A2UI 不可用时显示空白页
      this.win?.loadURL('about:blank');
    });

    this.win.once('ready-to-show', () => {
      this.win?.show();
    });
  }
}