/**
 * 开发模式启动脚本
 * 同时启动 Vite dev server 和 Electron
 */
import { execSync, spawn } from 'child_process';
import path from 'path';

const root = path.resolve(__dirname, '..');

// 0. Windows 控制台中文编码修复
if (process.platform === 'win32') {
  try { execSync('chcp 65001', { stdio: 'ignore' }); } catch {}
}

// 1. 编译主进程和 preload
console.log('[dev] 编译主进程...');
execSync('npx tsc -p tsconfig.main.json', {
  cwd: root,
  stdio: 'inherit',
});

console.log('[dev] 编译 preload...');
execSync('npx tsc -p tsconfig.preload.json', {
  cwd: root,
  stdio: 'inherit',
});

// 2. 启动 Vite dev server
console.log('[dev] 启动 Vite...');
const vite = spawn('npx', ['vite'], {
  cwd: root,
  stdio: 'pipe',
  shell: true,
});

// 等待 Vite 就绪后启动 Electron
vite.stdout?.on('data', (data: Buffer) => {
  const text = data.toString();
  process.stdout.write(text);
  if (text.includes('Local:')) {
    startElectron();
  }
});

vite.stderr?.on('data', (data: Buffer) => {
  process.stderr.write(data);
});

let electronStarted = false;

function startElectron() {
  if (electronStarted) return;
  electronStarted = true;

  console.log('[dev] 启动 Electron...');
  const electron = spawn('npx', ['electron', '.'], {
    cwd: root,
    stdio: 'inherit',
    shell: true,
  });

  electron.on('close', () => {
    vite.kill();
    process.exit(0);
  });
}
