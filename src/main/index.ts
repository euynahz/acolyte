/**
 * Acolyte - Electron 主进程入口
 * OpenClaw Windows Desktop Client
 */
process.on('uncaughtException', (err) => {
  console.error('[FATAL] uncaughtException:', err);
});
process.on('unhandledRejection', (err) => {
  console.error('[FATAL] unhandledRejection:', err);
});

import { app, BrowserWindow, ipcMain } from 'electron';
import path from 'path';
import { GatewayClient } from './gateway';
import { MidsceneBridge } from './midscene';
import { TrayManager } from './tray';
import { CanvasManager } from './canvas';
import { loadOpenClawConfig } from './config';
import { IPC_CHANNELS } from '../shared/ipc';

let mainWindow: BrowserWindow | null = null;
let gateway: GatewayClient | null = null;
let midscene: MidsceneBridge | null = null;
let tray: TrayManager | null = null;
let canvas: CanvasManager | null = null;

/** 创建主窗口 */
function createMainWindow(): void {
  mainWindow = new BrowserWindow({
    width: 480,
    height: 600,
    title: 'Acolyte',
    show: false,
    webPreferences: {
      preload: path.join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  // 优先加载 vite dev server，失败则加载构建产物
  const isDev = !app.isPackaged;
  const rendererHtml = path.join(__dirname, '../renderer/index.html');
  if (isDev) {
    mainWindow.loadURL('http://localhost:5173').catch(() => {
      // Vite dev server 未启动，回退到构建产物
      mainWindow?.loadFile(rendererHtml);
    });
  } else {
    mainWindow.loadFile(rendererHtml);
  }

  mainWindow.on('close', (e) => {
    // 点关闭时隐藏到托盘，不退出
    e.preventDefault();
    mainWindow?.hide();
  });

  mainWindow.once('ready-to-show', () => {
    mainWindow?.show();
  });
}

/** 初始化 Gateway 连接 */
function initGateway(url: string, token?: string): void {
  if (gateway) gateway.stop();
  gateway = new GatewayClient({ url, token });

  // 注册桌面自动化命令
  gateway.registerCommand('desktop.action', async (params) => {
    const instruction = params.instruction as string;
    if (!midscene) throw new Error('Midscene 未初始化');
    return { result: await midscene.action(instruction) };
  });

  gateway.registerCommand('desktop.query', async (params) => {
    const question = params.question as string;
    if (!midscene) throw new Error('Midscene 未初始化');
    return { result: await midscene.query(question) };
  });

  // 注册 Canvas 命令
  gateway.registerCommand('canvas.present', async (params) => {
    if (!canvas) throw new Error('Canvas 未初始化');
    const url = params.url as string | undefined;
    if (url) {
      await canvas.navigate(url);
    } else {
      await canvas.present();
    }
    return { ok: true };
  });

  gateway.registerCommand('canvas.hide', async () => {
    canvas?.hide();
    return { ok: true };
  });

  gateway.registerCommand('canvas.navigate', async (params) => {
    if (!canvas) throw new Error('Canvas 未初始化');
    await canvas.navigate(params.url as string);
    return { ok: true };
  });

  gateway.registerCommand('canvas.eval', async (params) => {
    if (!canvas) throw new Error('Canvas 未初始化');
    // 兼容两种参数名: javaScript (OpenClaw工具) 和 js (CLI)
    const code = (params.javaScript ?? params.js) as string;
    if (!code) throw new Error('缺少 javaScript 参数');
    const result = await canvas.evaluate(code);
    return { result };
  });

  gateway.registerCommand('canvas.snapshot', async (params) => {
    if (!canvas) throw new Error('Canvas 未初始化');
    const rawFmt = (params.format as string ?? 'png').toLowerCase();
    // OpenClaw 工具传 "jpeg"，统一转为内部 "jpg"
    const format = (rawFmt === 'jpg' || rawFmt === 'jpeg') ? 'jpg' : 'png';
    const maxWidth = params.maxWidth as number | undefined;
    const quality = params.quality as number | undefined;
    const result = await canvas.snapshot(format, maxWidth, quality);
    // 返回格式需要和 OpenClaw 对齐: jpeg 而非 jpg
    return {
      format: format === 'jpg' ? 'jpeg' : 'png',
      base64: result.base64,
    };
  });

  // A2UI 命令
  gateway.registerCommand('canvas.a2ui.push', async (params) => {
    if (!canvas) throw new Error('Canvas 未初始化');
    await canvas.a2uiPush(params.text as string | undefined, params.jsonl as string | undefined);
    return { ok: true };
  });

  gateway.registerCommand('canvas.a2ui.pushJSONL', async (params) => {
    if (!canvas) throw new Error('Canvas 未初始化');
    // OpenClaw 工具传 { jsonl: "内容字符串" }
    const jsonl = params.jsonl as string | undefined;
    const jsonlPath = params.jsonlPath as string | undefined;
    if (jsonl) {
      await canvas.a2uiPush(undefined, jsonl);
    } else if (jsonlPath) {
      await canvas.a2uiPushJSONL(jsonlPath);
    } else {
      throw new Error('缺少 jsonl 或 jsonlPath 参数');
    }
    return { ok: true };
  });

  gateway.registerCommand('canvas.a2ui.reset', async () => {
    if (!canvas) throw new Error('Canvas 未初始化');
    await canvas.a2uiReset();
    return { ok: true };
  });

  // 状态变化通知 UI 和托盘
  gateway.on('status-changed', (status: string) => {
    tray?.setStatus(status as any);
    mainWindow?.webContents.send(IPC_CHANNELS.GATEWAY_STATUS_CHANGED, status);
  });

  // 命令执行日志通知 UI
  gateway.on('command-executed', (entry: any) => {
    mainWindow?.webContents.send(IPC_CHANNELS.COMMAND_LOG, entry);
  });

  // 发起连接
  gateway.start();
}

/** 注册 IPC 处理器 */
function setupIPC(): void {
  ipcMain.handle(IPC_CHANNELS.GATEWAY_CONNECT, async (_e, url: string, token?: string) => {
    initGateway(url, token);
  });

  ipcMain.handle(IPC_CHANNELS.GATEWAY_DISCONNECT, async () => {
    gateway?.stop();
  });

  ipcMain.handle(IPC_CHANNELS.GATEWAY_STATUS, async () => {
    return gateway?.getStatus() ?? 'disconnected';
  });
}

/** App 就绪 */
app.whenReady().then(() => {
  // 初始化 midscene
  midscene = new MidsceneBridge();

  // 初始化 Canvas
  canvas = new CanvasManager();

  // 注册 IPC
  setupIPC();

  // 创建托盘
  tray = new TrayManager({
    onShowWindow: () => mainWindow?.show(),
    onConnect: () => initGateway('ws://127.0.0.1:18789'),
    onDisconnect: () => gateway?.stop(),
  });
  tray.create();

  // 创建主窗口
  createMainWindow();

  // 自动连接本地 Gateway（从配置读取 token）
  const cfg = loadOpenClawConfig();
  const port = cfg?.gateway?.port ?? 18789;
  const token = cfg?.gateway?.auth?.token;
  initGateway(`ws://127.0.0.1:${port}`, token);

  console.log('[Acolyte] 启动完成');
});

// 所有窗口关闭时不退出（托盘常驻）
app.on('window-all-closed', () => {
  console.log('[Acolyte] window-all-closed 触发');
  // 不退出，托盘常驻
});

// 真正退出前清理
app.on('before-quit', (e) => {
  console.log('[Acolyte] before-quit 触发');
  gateway?.stop();
  tray?.destroy();
  canvas?.destroy();
});

app.on('will-quit', () => {
  console.log('[Acolyte] will-quit 触发');
});

app.on('quit', (_e, code) => {
  console.log('[Acolyte] quit 触发, code:', code);
});
