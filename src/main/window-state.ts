/**
 * 窗口状态持久化
 * 保存/恢复窗口位置和大小
 */
import fs from 'fs';
import path from 'path';
import os from 'os';
import { screen } from 'electron';

export interface WindowBounds {
  x: number;
  y: number;
  width: number;
  height: number;
  maximized?: boolean;
}

const STATE_DIR = path.join(os.homedir(), '.openclaw', 'acolyte');

function stateFile(name: string): string {
  return path.join(STATE_DIR, `${name}-bounds.json`);
}

function ensureDir(): void {
  fs.mkdirSync(STATE_DIR, { recursive: true });
}

/** 检查 bounds 是否在某个显示器可见区域内 */
function isVisible(bounds: WindowBounds): boolean {
  const displays = screen.getAllDisplays();
  return displays.some((d) => {
    const { x, y, width, height } = d.workArea;
    return (
      bounds.x < x + width &&
      bounds.x + bounds.width > x &&
      bounds.y < y + height &&
      bounds.y + bounds.height > y
    );
  });
}

/** 加载窗口状态 */
export function loadWindowBounds(
  name: string,
  defaults: { width: number; height: number },
): WindowBounds {
  const file = stateFile(name);
  try {
    if (fs.existsSync(file)) {
      const raw = fs.readFileSync(file, 'utf8');
      const saved = JSON.parse(raw) as WindowBounds;
      if (saved.width > 0 && saved.height > 0 && isVisible(saved)) {
        return saved;
      }
    }
  } catch { /* ignore */ }
  return { x: -1, y: -1, ...defaults };
}

/** 保存窗口状态 */
export function saveWindowBounds(name: string, bounds: WindowBounds): void {
  try {
    ensureDir();
    fs.writeFileSync(stateFile(name), JSON.stringify(bounds, null, 2), 'utf8');
  } catch { /* ignore */ }
}

/** 自动追踪窗口位置变化并持久化 */
export function trackWindowBounds(
  name: string,
  win: import('electron').BrowserWindow,
): void {
  let saveTimer: NodeJS.Timeout | null = null;

  const debouncedSave = () => {
    if (saveTimer) clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      if (win.isDestroyed()) return;
      const maximized = win.isMaximized();
      if (maximized) {
        // 只保存 maximized 状态，不覆盖 bounds
        try {
          const file = stateFile(name);
          if (fs.existsSync(file)) {
            const prev = JSON.parse(
              fs.readFileSync(file, 'utf8'),
            ) as WindowBounds;
            saveWindowBounds(name, { ...prev, maximized: true });
          }
        } catch { /* ignore */ }
        return;
      }
      const bounds = win.getBounds();
      saveWindowBounds(name, { ...bounds, maximized: false });
    }, 500);
  };

  win.on('resize', debouncedSave);
  win.on('move', debouncedSave);
  win.on('maximize', debouncedSave);
  win.on('unmaximize', debouncedSave);
}
