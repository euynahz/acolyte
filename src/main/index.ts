/**
 * Acolyte - Electron 主进程入口
 * OpenClaw Windows Desktop Client
 */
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

  // 开发模式加载 vite dev server，生产模式加载打包文件
  const isDev = !app.isPackaged;
  if (isDev) {
    mainWindow.loadURL('http://localhost:5173');
  } else {
    mainWindow.loadFile(path.join(__dirname, '../renderer/index.html'));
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
  gateway.registerCommand('canvas.present', async () => {
    canvas?.present();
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
    const result = await canvas.evaluate(params.js as string);
    return { result };
  });

  gateway.registerCommand('canvas.snapshot', async () => {
    if (!canvas) throw new Error('Canvas 未初始化');
    const base64 = await canvas.snapshot();
    return { image: base64 };
  });

  // 状态变化通知 UI 和托盘
  gateway.on('status-changed', (status: string) => {
    tray?.setStatus(status as any);
    mainWindow?.webContents.send(IPC_CHANNELS.GATEWAY_STATUS_CHANGED, status);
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
  // 不退出，托盘常驻
});

// 真正退出前清理
app.on('before-quit', () => {
  gateway?.stop();
  tray?.destroy();
  canvas?.destroy();
});
