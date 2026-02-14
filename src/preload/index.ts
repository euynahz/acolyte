/**
 * Preload 脚本 - 安全地暴露 IPC 接口给渲染进程
 */
import { contextBridge, ipcRenderer } from 'electron';
import { IPC_CHANNELS } from '../shared/ipc';

contextBridge.exposeInMainWorld('acolyte', {
  // 窗口控制（无边框窗口）
  // 注意: 不能用 "window" 作为属性名，contextBridge 代理下会与 globalThis.window 冲突
  win: {
    minimize: () => ipcRenderer.invoke('window:minimize'),
    maximize: () => ipcRenderer.invoke('window:maximize'),
    close: () => ipcRenderer.invoke('window:close'),
  },

  // Gateway 连接
  gateway: {
    connect: (url: string, token?: string) =>
      ipcRenderer.invoke(IPC_CHANNELS.GATEWAY_CONNECT, url, token),
    disconnect: () =>
      ipcRenderer.invoke(IPC_CHANNELS.GATEWAY_DISCONNECT),
    getStatus: () =>
      ipcRenderer.invoke(IPC_CHANNELS.GATEWAY_STATUS),
    onStatusChanged: (cb: (status: string) => void) => {
      const handler = (_: any, status: string) => cb(status);
      ipcRenderer.on(IPC_CHANNELS.GATEWAY_STATUS_CHANGED, handler);
      return () => ipcRenderer.removeListener(IPC_CHANNELS.GATEWAY_STATUS_CHANGED, handler);
    },
  },

  // 配置
  config: {
    get: () => ipcRenderer.invoke(IPC_CHANNELS.CONFIG_GET),
    set: (config: any) => ipcRenderer.invoke(IPC_CHANNELS.CONFIG_SET, config),
  },

  // 命令日志
  commands: {
    onLog: (cb: (entry: { command: string; id: string; ok: boolean; ts: number }) => void) => {
      const handler = (_: any, entry: any) => cb(entry);
      ipcRenderer.on(IPC_CHANNELS.COMMAND_LOG, handler);
      return () => ipcRenderer.removeListener(IPC_CHANNELS.COMMAND_LOG, handler);
    },
  },

  // Midscene
  midscene: {
    action: (instruction: string) =>
      ipcRenderer.invoke(IPC_CHANNELS.MIDSCENE_ACTION, instruction),
    getStatus: () =>
      ipcRenderer.invoke(IPC_CHANNELS.MIDSCENE_STATUS),
  },

  // Midscene 视觉模型配置
  midsceneConfig: {
    get: () => ipcRenderer.invoke(IPC_CHANNELS.MIDSCENE_CONFIG_GET),
    set: (config: any) => ipcRenderer.invoke(IPC_CHANNELS.MIDSCENE_CONFIG_SET, config),
  },

  // 自启动
  autoLaunch: {
    get: () => ipcRenderer.invoke('autoLaunch:get'),
    set: (enabled: boolean) => ipcRenderer.invoke('autoLaunch:set', enabled),
  },
});
