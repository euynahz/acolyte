/**
 * 开机自启动模块
 * Windows: Electron app.setLoginItemSettings
 */
import { app } from 'electron';

export interface AutoLaunchState {
  enabled: boolean;
  openAtLogin: boolean;
}

export function getAutoLaunchState(): AutoLaunchState {
  const settings = app.getLoginItemSettings();
  return {
    enabled: settings.openAtLogin,
    openAtLogin: settings.openAtLogin,
  };
}

export function setAutoLaunch(enabled: boolean): void {
  app.setLoginItemSettings({
    openAtLogin: enabled,
    openAsHidden: true,
  });
}
