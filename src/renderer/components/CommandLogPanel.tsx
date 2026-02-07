import React from 'react';

interface CommandLogEntry {
  command: string;
  id: string;
  ok: boolean;
  error?: string;
  ts: number;
}

interface CommandLogPanelProps {
  logs: CommandLogEntry[];
}

/** 命令执行日志面板 */
export const CommandLogPanel: React.FC<CommandLogPanelProps> = ({ logs }) => {
  if (logs.length === 0) {
    return (
      <section className="panel">
        <h2>命令日志</h2>
        <p className="empty-hint">暂无命令执行记录</p>
      </section>
    );
  }

  return (
    <section className="panel">
      <h2>命令日志</h2>
      <div className="log-list">
        {logs.map((entry, i) => (
          <div key={i} className={`log-entry ${entry.ok ? 'log-ok' : 'log-err'}`}>
            <span className="log-icon">{entry.ok ? '✅' : '❌'}</span>
            <span className="log-cmd">{entry.command}</span>
            <span className="log-time">
              {new Date(entry.ts).toLocaleTimeString()}
            </span>
            {entry.error && (
              <span className="log-error">{entry.error}</span>
            )}
          </div>
        ))}
      </div>
    </section>
  );
};
