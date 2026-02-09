/**
 * 屏幕录制/截图模块
 * 截图: PowerShell 脚本
 * 录屏: ffmpeg gdigrab (有 ffmpeg 时可用)
 */
import { spawn } from 'child_process';
import { screen } from 'electron';
import path from 'path';
import fs from 'fs';
import os from 'os';
import crypto from 'crypto';

const SCRIPTS_DIR = path.join(__dirname, '../../scripts');

let ffmpegAvailable: boolean | null = null;
export function hasFfmpeg(): boolean {
  if (ffmpegAvailable !== null) return ffmpegAvailable;
  try {
    const { execSync } = require('child_process');
    execSync('ffmpeg -version', { stdio: 'ignore', windowsHide: true });
    ffmpegAvailable = true;
  } catch {
    ffmpegAvailable = false;
  }
  return ffmpegAvailable;
}

export function listDisplays() {
  const displays = screen.getAllDisplays();
  const primary = screen.getPrimaryDisplay();
  return displays.map((d, i) => ({
    index: i,
    width: d.bounds.width,
    height: d.bounds.height,
    x: d.bounds.x,
    y: d.bounds.y,
    primary: d.id === primary.id,
  }));
}

export function takeScreenshot(
  screenIndex = 0,
): Promise<{ base64: string; format: string }> {
  const tmpFile = path.join(
    os.tmpdir(), `acolyte-screen-${crypto.randomUUID()}.png`,
  );
  const scriptPath = path.join(SCRIPTS_DIR, 'screenshot.ps1');

  return new Promise((resolve, reject) => {
    const proc = spawn('powershell', [
      '-NoProfile', '-ExecutionPolicy', 'Bypass',
      '-File', scriptPath,
      '-OutPath', tmpFile,
      '-ScreenIndex', String(screenIndex),
    ], { windowsHide: true });

    let stderr = '';
    proc.stderr?.on('data', (d: Buffer) => { stderr += d.toString(); });

    proc.on('close', (code) => {
      if (code !== 0 || !fs.existsSync(tmpFile)) {
        reject(new Error(`截屏失败: ${stderr || 'exit ' + code}`));
        return;
      }
      const buf = fs.readFileSync(tmpFile);
      try { fs.unlinkSync(tmpFile); } catch { /* */ }
      resolve({ base64: buf.toString('base64'), format: 'png' });
    });

    proc.on('error', (err) => reject(err));
  });
}

export function recordScreen(opts: {
  screenIndex?: number;
  durationMs?: number;
  fps?: number;
} = {}): Promise<{ base64: string; format: string; durationMs: number }> {
  if (!hasFfmpeg()) {
    throw new Error('ffmpeg 未安装，录屏不可用');
  }

  const duration = (opts.durationMs ?? 5000) / 1000;
  const fps = opts.fps ?? 15;
  const tmpFile = path.join(
    os.tmpdir(), `acolyte-rec-${crypto.randomUUID()}.mp4`,
  );

  return new Promise((resolve, reject) => {
    const args = [
      '-f', 'gdigrab',
      '-framerate', String(fps),
      '-t', String(duration),
      '-i', 'desktop',
      '-c:v', 'libx264',
      '-preset', 'ultrafast',
      '-pix_fmt', 'yuv420p',
      '-y', tmpFile,
    ];
    const proc = spawn('ffmpeg', args, { windowsHide: true });

    let stderr = '';
    proc.stderr?.on('data', (d: Buffer) => { stderr += d.toString(); });

    proc.on('close', (code) => {
      if (code !== 0 || !fs.existsSync(tmpFile)) {
        reject(new Error(`录屏失败: ${stderr || 'exit ' + code}`));
        return;
      }
      const buf = fs.readFileSync(tmpFile);
      try { fs.unlinkSync(tmpFile); } catch { /* */ }
      resolve({
        base64: buf.toString('base64'),
        format: 'mp4',
        durationMs: opts.durationMs ?? 5000,
      });
    });

    proc.on('error', (err) => reject(err));
  });
}