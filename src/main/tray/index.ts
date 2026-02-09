/**
 * 系统托盘管理（增强版）
 * 连接状态、最近命令、自启动开关、快捷操作
 */
import { Tray, Menu, nativeImage, app } from 'electron';
import path from 'path';
import type { ConnectionStatus } from '../../shared/protocol';
import { getAutoLaunchState, setAutoLaunch } from '../auto-launch';

interface CommandLogEntry {
  command: string;
  ok: boolean;
  ts: number;
}

export class TrayManager {
  private tray: Tray | null = null;
  private status: ConnectionStatus = 'disconnected';
  private recentCommands: CommandLogEntry[] = [];
  private onShowWindow?: () => void;
  private onConnect?: () => void;
  private onDisconnect?: () => void;

  constructor(callbacks: {
    onShowWindow?: () => void;
    onConnect?: () => void;
    onDisconnect?: () => void;
  }) {
    this.onShowWindow = callbacks.onShowWindow;
    this.onConnect = callbacks.onConnect;
    this.onDisconnect = callbacks.onDisconnect;
  }

  create(): void {
    const PNG_B64 = 'iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAAANElEQVR4nGNgGLTgpWvCf2RMtkaSDCKkmaAhFBlArGachgwDAwY+Fog1BK9mfAYRrZHuAABfNB3AoMfAjwAAAABJRU5ErkJggg==';
    const icon = nativeImage.createFromBuffer(
      Buffer.from(PNG_B64, 'base64'),
    );
    this.tray = new Tray(icon);
    this.tray.setToolTip('Acolyte - OpenClaw Desktop');
    this.updateMenu();
    this.tray.on('click', () => this.onShowWindow?.());
  }

  setStatus(status: ConnectionStatus): void {
    this.status = status;
    this.updateMenu();
    const labels: Record<ConnectionStatus, string> = {
      disconnected: 'Acolyte - 未连接',
      connecting: 'Acolyte - 连接中...',
      connected: 'Acolyte - 已连接',
      error: 'Acolyte - 连接错误',
    };
    this.tray?.setToolTip(labels[status]);
  }

  /** 记录最近命令（最多保留 5 条） */
  addCommandLog(entry: CommandLogEntry): void {
    this.recentCommands.unshift(entry);
    if (this.recentCommands.length > 5) {
      this.recentCommands.length = 5;
    }
    this.updateMenu();
  }

  private updateMenu(): void {
    const statusIcons: Record<ConnectionStatus, string> = {
      disconnected: '⚪',
      connecting: '🟡',
      connected: '🟢',
      error: '🔴',
    };
    const statusLabel = `${statusIcons[this.status]} ${this.status}`;
    const isConnected = this.status === 'connected';
    const autoLaunch = getAutoLaunchState();

    const recentItems: Electron.MenuItemConstructorOptions[] =
      this.recentCommands.length > 0
        ? [
            { type: 'separator' },
            { label: '最近命令', enabled: false },
            ...this.recentCommands.map((c) => {
              const icon = c.ok ? '✅' : '❌';
              const time = new Date(c.ts).toLocaleTimeString();
              return {
                label: `${icon} ${c.command} (${time})`,
                enabled: false,
              } as Electron.MenuItemConstructorOptions;
            }),
          ]
        : [];

    const menu = Menu.buildFromTemplate([
      { label: `状态: ${statusLabel}`, enabled: false },
      { label: `v${app.getVersion()}`, enabled: false },
      ...recentItems,
      { type: 'separator' },
      { label: '打开主窗口', click: () => this.onShowWindow?.() },
      {
        label: isConnected ? '断开连接' : '连接 Gateway',
        click: () => {
          if (isConnected) this.onDisconnect?.();
          else this.onConnect?.();
        },
      },
      { type: 'separator' },
      {
        label: '开机自启动',
        type: 'checkbox',
        checked: autoLaunch.enabled,
        click: (item) => setAutoLaunch(item.checked),
      },
      { type: 'separator' },
      { label: '退出', click: () => app.quit() },
    ]);

    this.tray?.setContextMenu(menu);
  }

  destroy(): void {
    this.tray?.destroy();
    this.tray = null;
  }
}
