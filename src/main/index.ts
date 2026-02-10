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

import { app, BrowserWindow, ipcMain, desktopCapturer, screen, Notification } from 'electron';
import path from 'path';
import { spawn } from 'child_process';
import { GatewayClient } from './gateway';
import { MidsceneBridge } from './midscene';
import { TrayManager } from './tray';
import { CanvasManager } from './canvas';
import { CameraManager } from './camera';
import { getLocation } from './location';
import { runCommand } from './run';
import { takeScreenshot, recordScreen, listDisplays, hasFfmpeg } from './screen';
import { getAutoLaunchState, setAutoLaunch } from './auto-launch';
import { loadOpenClawConfig, loadAcolyteConfig, saveAcolyteConfig, MidsceneConfig, resolveMidsceneConfig } from './config';
import { IPC_CHANNELS } from '../shared/ipc';
import {
  ensureExecApprovals,
  readExecApprovalsSnapshot,
  redactExecApprovals,
  normalizeExecApprovals,
  saveExecApprovals,
  requireBaseHash,
  resolveExecApprovalsPath,
} from './exec-approvals';
import { loadWindowBounds, trackWindowBounds } from './window-state';
import { logger } from './logger';

let mainWindow: BrowserWindow | null = null;
let gateway: GatewayClient | null = null;
let midscene: MidsceneBridge | null = null;
let tray: TrayManager | null = null;
let canvas: CanvasManager | null = null;
let camera: CameraManager | null = null;

/** 创建主窗口 */
function createMainWindow(): void {
  const bounds = loadWindowBounds('main', { width: 420, height: 640 });

  mainWindow = new BrowserWindow({
    ...(bounds.x >= 0 ? { x: bounds.x, y: bounds.y } : {}),
    width: bounds.width,
    height: bounds.height,
    title: 'Acolyte',
    frame: false,
    transparent: false,
    resizable: true,
    minWidth: 360,
    minHeight: 400,
    show: false,
    backgroundColor: '#0a0a14',
    webPreferences: {
      preload: path.join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
  });

  // 恢复最大化状态
  if (bounds.maximized) {
    mainWindow.maximize();
  }

  // 自动追踪窗口位置
  trackWindowBounds('main', mainWindow);

  // 加载渲染页面
  const rendererHtml = path.join(__dirname, '../renderer/index.html');
  const isDev = !app.isPackaged;

  const loadRenderer = async () => {
    if (isDev) {
      // Dev 模式：先探测 Vite dev server 是否在跑
      try {
        const http = require('http');
        await new Promise<void>((resolve, reject) => {
          const req = http.get('http://localhost:5173', { timeout: 1000 }, (res: any) => {
            res.resume();
            resolve();
          });
          req.on('error', reject);
          req.on('timeout', () => { req.destroy(); reject(new Error('timeout')); });
        });
        await mainWindow!.loadURL('http://localhost:5173');
        return;
      } catch {
        // Vite 没跑，回退到构建产物
      }
    }
    await mainWindow!.loadFile(rendererHtml);
  };

  loadRenderer().catch((err) => {
    console.error('[Acolyte] 加载渲染页面失败:', err);
  });

  mainWindow.on('close', (e) => {
    // 点关闭时隐藏到托盘，不退出
    e.preventDefault();
    mainWindow?.hide();
  });

  mainWindow.once('ready-to-show', () => {
    mainWindow?.show();
  });

  // 页面加载完成后，推送当前 Gateway 状态
  mainWindow.webContents.on('did-finish-load', () => {
    const pushStatus = () => {
      const currentStatus = gateway?.getStatus() ?? 'disconnected';
      mainWindow?.webContents.send(IPC_CHANNELS.GATEWAY_STATUS_CHANGED, currentStatus);
    };
    setTimeout(pushStatus, 500);
    setTimeout(pushStatus, 1500);
    setTimeout(pushStatus, 3000);
  });
}

/** 初始化 Gateway 连接 */
function initGateway(url: string, token?: string): void {
  if (gateway) gateway.stop();
  gateway = new GatewayClient({ url, token });

  gateway.registerCommand('desktop.action', async (params) => {
    const instruction = params.instruction as string;
    if (!instruction) throw new Error('缺少 instruction 参数');
    if (!midscene) throw new Error('Midscene 未创建');
    // 异步模式：立即返回 taskId，不等 ensureMidscene
    const taskId = midscene.submitTask('action', instruction);
    return { taskId, status: 'pending', message: '任务已提交，用 desktop.result 轮询结果' };
  });

  gateway.registerCommand('desktop.query', async (params) => {
    const question = params.question as string;
    if (!question) throw new Error('缺少 question 参数');
    if (!midscene) throw new Error('Midscene 未创建');
    // 异步模式：立即返回 taskId，不等 ensureMidscene
    const taskId = midscene.submitTask('query', question);
    return { taskId, status: 'pending', message: '任务已提交，用 desktop.result 轮询结果' };
  });

  gateway.registerCommand('desktop.result', async (params) => {
    const taskId = params.taskId as string;
    if (!taskId) throw new Error('缺少 taskId 参数');
    if (!midscene) throw new Error('Midscene 未创建');
    const task = midscene.getTask(taskId);
    if (!task) return { error: '任务不存在或已过期' };
    return {
      taskId: task.id,
      type: task.type,
      status: task.status,
      result: task.result ?? null,
      error: task.error ?? null,
      elapsed: task.finishedAt ? task.finishedAt - task.createdAt : Date.now() - task.createdAt,
    };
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

  // 系统命令: system.run — 执行 shell 命令
  gateway.registerCommand('system.run', async (params) => {
    const command = params.command as string[] | undefined;
    const cwd = params.cwd as string | undefined;
    const env = params.env as Record<string, string> | undefined;
    const timeoutMs = params.timeoutMs as number | undefined;

    if (!command || !Array.isArray(command) || command.length === 0) {
      throw new Error('缺少 command 参数');
    }

    return await runCommand({ command, cwd, env, timeoutMs });
  });

  // 系统命令: system.which — 检查命令是否存在
  gateway.registerCommand('system.which', async (params) => {
    const name = params.name as string;
    if (!name) throw new Error('缺少 name 参数');

    return new Promise<Record<string, unknown>>((resolve) => {
      const proc = spawn('where', [name], {
        shell: true,
        windowsHide: true,
      });
      let stdout = '';
      proc.stdout?.on('data', (d) => { stdout += d.toString(); });
      proc.on('close', (code) => {
        const found = code === 0 && stdout.trim().length > 0;
        resolve({
          found,
          path: found ? stdout.trim().split('\n')[0].trim() : null,
        });
      });
      proc.on('error', () => {
        resolve({ found: false, path: null });
      });
    });
  });

  // 系统命令: screen.record — 屏幕截图
  gateway.registerCommand('screen.record', async (params) => {
    const screenIndex = (params.screenIndex as number) ?? 0;
    const durationMs = params.durationMs as number | undefined;
    const fps = params.fps as number | undefined;

    // 有 durationMs 且有 ffmpeg → 录屏，否则截图
    if (durationMs && durationMs > 0 && hasFfmpeg()) {
      const result = await recordScreen({ screenIndex, durationMs, fps });
      return { ...result, hasAudio: false };
    }

    const result = await takeScreenshot(screenIndex);
    return { ...result, durationMs: 0, hasAudio: false };
  });

  // 系统命令: system.notify — Windows 桌面通知
  gateway.registerCommand('system.notify', async (params) => {
    const title = (params.title as string) || 'Acolyte';
    const body = (params.body as string) || '';

    const notification = new Notification({
      title,
      body,
      silent: false,
    });
    notification.show();

    return { ok: true };
  });

  // 摄像头命令: camera.list
  gateway.registerCommand('camera.list', async () => {
    if (!camera) camera = new CameraManager();
    const devices = await camera.list();
    return { devices };
  });

  // 摄像头命令: camera.snap
  gateway.registerCommand('camera.snap', async (params) => {
    if (!camera) camera = new CameraManager();
    const result = await camera.snap({
      deviceId: params.deviceId as string | undefined,
      maxWidth: params.maxWidth as number | undefined,
      quality: params.quality as number | undefined,
    });
    return result;
  });

  // 摄像头命令: camera.clip
  gateway.registerCommand('camera.clip', async (params) => {
    if (!camera) camera = new CameraManager();
    const result = await camera.clip({
      deviceId: params.deviceId as string | undefined,
      durationMs: params.durationMs as number | undefined,
      maxWidth: params.maxWidth as number | undefined,
    });
    return result;
  });

  // 位置命令: location.get
  gateway.registerCommand('location.get', async (params) => {
    const timeoutMs = (params.timeoutMs as number) || 10000;
    const loc = await getLocation(timeoutMs);
    return loc;
  });

  // 系统命令: system.execApprovals.get — 读取 exec-approvals 配置
  gateway.registerCommand('system.execApprovals.get', async () => {
    ensureExecApprovals();
    const snapshot = readExecApprovalsSnapshot();
    return {
      path: snapshot.path,
      exists: snapshot.exists,
      hash: snapshot.hash,
      file: redactExecApprovals(snapshot.file),
    };
  });

  // 系统命令: system.execApprovals.set — 写入 exec-approvals 配置
  gateway.registerCommand('system.execApprovals.set', async (params) => {
    if (!params.file || typeof params.file !== 'object') {
      throw new Error('exec approvals file required');
    }
    ensureExecApprovals();
    const snapshot = readExecApprovalsSnapshot();
    requireBaseHash(params, snapshot);

    const normalized = normalizeExecApprovals(params.file);
    const currentSocketPath = snapshot.file.socket?.path?.trim();
    const currentToken = snapshot.file.socket?.token?.trim();
    const socketPath = normalized.socket?.path?.trim()
      ?? currentSocketPath ?? resolveExecApprovalsPath();
    const token = normalized.socket?.token?.trim()
      ?? currentToken ?? '';

    saveExecApprovals({
      ...normalized,
      socket: { path: socketPath, token },
    });

    const nextSnapshot = readExecApprovalsSnapshot();
    return {
      path: nextSnapshot.path,
      exists: nextSnapshot.exists,
      hash: nextSnapshot.hash,
      file: redactExecApprovals(nextSnapshot.file),
    };
  });

  // 状态变化通知 UI 和托盘
  gateway.on('status-changed', (status: string) => {
    tray?.setStatus(status as any);
    mainWindow?.webContents.send(IPC_CHANNELS.GATEWAY_STATUS_CHANGED, status);
    logger.logConnection(status);
  });

  // 命令执行日志通知 UI + 持久化
  gateway.on('command-executed', (entry: any) => {
    mainWindow?.webContents.send(IPC_CHANNELS.COMMAND_LOG, entry);
    logger.logCommand(entry);
    tray?.addCommandLog({
      command: entry.command,
      ok: entry.ok,
      ts: entry.ts,
    });
  });

  // 发起连接
  gateway.start();
}

/** 注册 IPC 处理器 */
function setupIPC(): void {
  // 窗口控制（无边框窗口）
  ipcMain.handle('window:minimize', () => mainWindow?.minimize());
  ipcMain.handle('window:maximize', () => {
    if (mainWindow?.isMaximized()) mainWindow.unmaximize();
    else mainWindow?.maximize();
  });
  ipcMain.handle('window:close', () => mainWindow?.hide());

  ipcMain.handle(IPC_CHANNELS.GATEWAY_CONNECT, async (_e, url: string, token?: string) => {
    initGateway(url, token);
  });

  ipcMain.handle(IPC_CHANNELS.GATEWAY_DISCONNECT, async () => {
    gateway?.stop();
  });

  ipcMain.handle(IPC_CHANNELS.GATEWAY_STATUS, async () => {
    return gateway?.getStatus() ?? 'disconnected';
  });

  ipcMain.handle('autoLaunch:get', () => getAutoLaunchState());
  ipcMain.handle('autoLaunch:set', (_e, enabled: boolean) => {
    setAutoLaunch(enabled);
    return getAutoLaunchState();
  });

  // Acolyte 配置读写
  ipcMain.handle(IPC_CHANNELS.ACOLYTE_CONFIG_GET, () => {
    return loadAcolyteConfig() ?? {};
  });

  ipcMain.handle(IPC_CHANNELS.ACOLYTE_CONFIG_SET, (_e, config: any) => {
    saveAcolyteConfig(config);
    return config;
  });

  // Midscene 视觉模型配置读写
  ipcMain.handle(IPC_CHANNELS.MIDSCENE_CONFIG_GET, () => {
    const acolyteCfg = loadAcolyteConfig();
    return acolyteCfg?.midscene ?? {};
  });

  ipcMain.handle(IPC_CHANNELS.MIDSCENE_CONFIG_SET, (_e, config: MidsceneConfig) => {
    const currentCfg = loadAcolyteConfig() ?? {};
    const newCfg = { ...currentCfg, midscene: { ...currentCfg.midscene, ...config } };
    saveAcolyteConfig(newCfg);

    // 重新初始化 midscene 以应用新配置
    const ocCfg = loadOpenClawConfig();
    midscene = new MidsceneBridge(resolveMidsceneConfig(ocCfg));
    midscene.preInit();

    return newCfg.midscene;
  });

  // 窗口置顶
  ipcMain.handle(IPC_CHANNELS.WINDOW_GET_ALWAYS_ON_TOP, () => {
    return mainWindow?.isAlwaysOnTop() ?? false;
  });

  ipcMain.handle(IPC_CHANNELS.WINDOW_SET_ALWAYS_ON_TOP, (_e, flag: boolean) => {
    mainWindow?.setAlwaysOnTop(flag);
    return flag;
  });
}

/** App 就绪 */
app.whenReady().then(() => {
  // 初始化日志系统
  logger.init();
  logger.log('INFO', 'Acolyte starting');

  // 先读取配置
  const cfg = loadOpenClawConfig();

  // 初始化 midscene（传入配置，启动时预初始化）
  midscene = new MidsceneBridge(resolveMidsceneConfig(cfg));
  // 预初始化：后台启动，不阻塞主流程（共享 initPromise）
  midscene.preInit();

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

  // 自动连接本地 Gateway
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
  logger.log('INFO', 'Acolyte shutting down');
  gateway?.stop();
  tray?.destroy();
  canvas?.destroy();
  camera?.destroy();
  logger.close();
});

app.on('will-quit', () => {
  console.log('[Acolyte] will-quit 触发');
});

app.on('quit', (_e, code) => {
  console.log('[Acolyte] quit 触发, code:', code);
});
