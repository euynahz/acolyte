/**
 * Windows 摄像头模块
 * 通过 Electron 隐藏窗口 + navigator.mediaDevices 采集
 * camera.list / camera.snap / camera.clip
 */
import { BrowserWindow } from 'electron';

export interface CameraDevice {
  deviceId: string;
  label: string;
  facing: 'front' | 'back' | 'unknown';
}

export interface SnapResult {
  images: Array<{
    facing: string;
    base64: string;
    mimeType: string;
    width: number;
    height: number;
  }>;
}

export interface ClipResult {
  base64: string;
  mimeType: string;
  durationMs: number;
}

export class CameraManager {
  private win: BrowserWindow | null = null;

  /** 确保隐藏窗口已创建 */
  private async ensureWindow(): Promise<BrowserWindow> {
    if (this.win && !this.win.isDestroyed()) {
      return this.win;
    }

    this.win = new BrowserWindow({
      show: false,
      width: 320,
      height: 240,
      webPreferences: {
        contextIsolation: false,
        nodeIntegration: false,
      },
    });

    // 加载一个最小 HTML，只需要 mediaDevices API
    await this.win.loadURL('data:text/html,<html><body></body></html>');
    return this.win;
  }

  /** 在隐藏窗口中执行 JS */
  private async exec<T>(code: string): Promise<T> {
    const win = await this.ensureWindow();
    return await win.webContents.executeJavaScript(code);
  }

  /** camera.list — 列出摄像头 */
  async list(): Promise<CameraDevice[]> {
    const devices = await this.exec<CameraDevice[]>(`
      (async () => {
        await navigator.mediaDevices.getUserMedia({ video: true })
          .then(s => s.getTracks().forEach(t => t.stop()));
        const all = await navigator.mediaDevices.enumerateDevices();
        return all
          .filter(d => d.kind === 'videoinput')
          .map(d => ({
            deviceId: d.deviceId,
            label: d.label || 'Camera',
            facing: 'unknown',
          }));
      })()
    `);
    return devices;
  }

  /** camera.snap — 拍照，返回 base64 JPEG */
  async snap(opts: {
    deviceId?: string;
    maxWidth?: number;
    quality?: number;
  } = {}): Promise<SnapResult> {
    const maxW = opts.maxWidth ?? 1280;
    const quality = opts.quality ?? 80;
    const deviceConstraint = opts.deviceId
      ? `{ deviceId: { exact: '${opts.deviceId}' } }`
      : '{ facingMode: "user" }';

    const result = await this.exec<SnapResult>(`
      (async () => {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: ${deviceConstraint},
        });
        const track = stream.getVideoTracks()[0];
        const settings = track.getSettings();
        const w = Math.min(settings.width || 1280, ${maxW});
        const h = Math.round(
          w * (settings.height || 720) / (settings.width || 1280)
        );

        const video = document.createElement('video');
        video.srcObject = stream;
        video.muted = true;
        await video.play();
        // 等几帧让摄像头稳定
        await new Promise(r => setTimeout(r, 500));

        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(video, 0, 0, w, h);

        track.stop();

        const dataUrl = canvas.toDataURL(
          'image/jpeg', ${quality / 100}
        );
        const base64 = dataUrl.split(',')[1];

        return {
          images: [{
            facing: 'front',
            base64,
            mimeType: 'image/jpeg',
            width: w,
            height: h,
          }],
        };
      })()
    `);
    return result;
  }

  /** camera.clip — 录制短视频，返回 base64 webm */
  async clip(opts: {
    deviceId?: string;
    durationMs?: number;
    maxWidth?: number;
  } = {}): Promise<ClipResult> {
    const duration = opts.durationMs ?? 5000;
    const maxW = opts.maxWidth ?? 1280;
    const deviceConstraint = opts.deviceId
      ? `{ deviceId: { exact: '${opts.deviceId}' } }`
      : '{ facingMode: "user" }';

    const result = await this.exec<ClipResult>(`
      (async () => {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: ${deviceConstraint},
          audio: false,
        });

        const recorder = new MediaRecorder(stream, {
          mimeType: 'video/webm;codecs=vp8',
        });
        const chunks = [];
        recorder.ondataavailable = e => {
          if (e.data.size > 0) chunks.push(e.data);
        };

        const done = new Promise(resolve => {
          recorder.onstop = () => resolve(null);
        });

        recorder.start();
        await new Promise(r => setTimeout(r, ${duration}));
        recorder.stop();
        await done;

        stream.getTracks().forEach(t => t.stop());

        const blob = new Blob(chunks, { type: 'video/webm' });
        const buf = await blob.arrayBuffer();
        const bytes = new Uint8Array(buf);
        let binary = '';
        for (let i = 0; i < bytes.length; i++) {
          binary += String.fromCharCode(bytes[i]);
        }
        const base64 = btoa(binary);

        return {
          base64,
          mimeType: 'video/webm',
          durationMs: ${duration},
        };
      })()
    `);
    return result;
  }

  /** 销毁隐藏窗口 */
  destroy(): void {
    if (this.win && !this.win.isDestroyed()) {
      this.win.close();
    }
    this.win = null;
  }
}
