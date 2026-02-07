import React from 'react';
import { StatusItem } from './StatusItem';

interface StatusPanelProps {
  status: string;
  commandCount: number;
}

const statusLabels: Record<string, string> = {
  disconnected: '未连接',
  connecting: '连接中...',
  connected: '已连接',
  error: '错误',
};

export const StatusPanel: React.FC<StatusPanelProps> = ({
  status, commandCount,
}) => (
  <section className="panel">
    <h2>系统状态</h2>
    <div className="status-grid">
      <StatusItem
        label="Gateway"
        value={statusLabels[status] ?? status}
        className={status}
      />
      <StatusItem label="已注册命令" value={`${commandCount} 个`} />
      <StatusItem label="Canvas" value="就绪" />
      <StatusItem label="Midscene" value="待配置" />
    </div>
  </section>
);
