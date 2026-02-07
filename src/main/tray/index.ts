/**
 * 系统托盘管理
 * 显示连接状态、提供快捷菜单
 */
import { Tray, Menu, nativeImage, app } from 'electron';
import path from 'path';
import type { ConnectionStatus } from '../../shared/protocol';

export class TrayManager {
  private tray: Tray | null = null;
  private status: ConnectionStatus = 'disconnected';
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

  /** 创建托盘图标 */
  create(): void {
    // 内嵌 16x16 PNG 图标（粉红色圆点）
    const PNG_B64 = 'iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAAANElEQVR4nGNgGLTgpWvCf2RMtkaSDCKkmaAhFBlArGachgwDAwY+Fog1BK9mfAYRrZHuAABfNB3AoMfAjwAAAABJRU5ErkJggg==';
    const icon = nativeImage.createFromBuffer(
      Buffer.from(PNG_B64, 'base64'),
    );
    this.tray = new Tray(icon);
    this.tray.setToolTip('Acolyte - OpenClaw Desktop');
    this.updateMenu();

    this.tray.on('click', () => {
      this.onShowWindow?.();
    });
  }

  /** 更新连接状态 */
  setStatus(status: ConnectionStatus): void {
    this.status = status;
    this.updateMenu();
    // 更新 tooltip
    const labels: Record<ConnectionStatus, string> = {
      disconnected: 'Acolyte - 未连接',
      connecting: 'Acolyte - 连接中...',
      connected: 'Acolyte - 已连接',
      error: 'Acolyte - 连接错误',
    };
    this.tray?.setToolTip(labels[status]);
  }

  /** 更新右键菜单 */
  private updateMenu(): void {
    const statusIcons: Record<ConnectionStatus, string> = {
      disconnected: '⚪',
      connecting: '🟡',
      connected: '🟢',
      error: '🔴',
    };
    const statusLabel = `${statusIcons[this.status]} ${this.status}`;
    const isConnected = this.status === 'connected';

    const menu = Menu.buildFromTemplate([
      { label: `状态: ${statusLabel}`, enabled: false },
      { type: 'separator' },
      {
        label: '打开主窗口',
        click: () => this.onShowWindow?.(),
      },
      { type: 'separator' },
      {
        label: isConnected ? '断开连接' : '连接 Gateway',
        click: () => {
          if (isConnected) {
            this.onDisconnect?.();
          } else {
            this.onConnect?.();
          }
        },
      },
      { type: 'separator' },
      {
        label: '退出',
        click: () => app.quit(),
      },
    ]);

    this.tray?.setContextMenu(menu);
  }

  /** 销毁托盘 */
  destroy(): void {
    this.tray?.destroy();
    this.tray = null;
  }
}
