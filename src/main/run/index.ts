/**
 * system.run 命令执行模块
 * 对齐 OpenClaw 官方 Node 的 runCommand 实现
 */
import { spawn } from 'child_process';

const OUTPUT_CAP = 200_000; // 200KB

export interface RunParams {
  command: string[];
  cwd?: string;
  env?: Record<string, string>;
  timeoutMs?: number;
}

export interface RunResult {
  stdout: string;
  stderr: string;
  exitCode: number | undefined;
  success: boolean;
  timedOut: boolean;
  truncated: boolean;
  error: string | null;
}

export function runCommand(params: RunParams): Promise<RunResult> {
  const { command, cwd, env, timeoutMs } = params;
  const [cmd, ...args] = command;
  const timeout = timeoutMs ?? 30000;

  return new Promise((resolve) => {
    let stdout = '';
    let stderr = '';
    let outputLen = 0;
    let truncated = false;
    let timedOut = false;
    let settled = false;

    const onChunk = (chunk: Buffer, target: 'stdout' | 'stderr') => {
      if (outputLen >= OUTPUT_CAP) { truncated = true; return; }
      const remaining = OUTPUT_CAP - outputLen;
      const slice = chunk.length > remaining
        ? chunk.subarray(0, remaining) : chunk;
      const str = slice.toString('utf8');
      outputLen += slice.length;
      if (target === 'stdout') stdout += str;
      else stderr += str;
      if (chunk.length > remaining) truncated = true;
    };

    const finalize = (
      exitCode: number | undefined, error: string | null,
    ) => {
      if (settled) return;
      settled = true;
      if (timer) clearTimeout(timer);
      resolve({
        stdout, stderr, exitCode, truncated, timedOut,
        success: exitCode === 0 && !timedOut && !error,
        error,
      });
    };

    const child = spawn(cmd, args, {
      cwd: cwd || undefined,
      env: env ? { ...process.env, ...env } : process.env,
      stdio: ['ignore', 'pipe', 'pipe'],
      shell: true,
      windowsHide: true,
    });

    child.stdout?.on('data', (c) => onChunk(c, 'stdout'));
    child.stderr?.on('data', (c) => onChunk(c, 'stderr'));

    let timer: NodeJS.Timeout | undefined;
    if (timeout > 0) {
      timer = setTimeout(() => {
        timedOut = true;
        try { child.kill('SIGKILL'); } catch { /* */ }
      }, timeout);
    }

    child.on('error', (err) => finalize(undefined, err.message));
    child.on('exit', (code) => finalize(code ?? undefined, null));
  });
}
