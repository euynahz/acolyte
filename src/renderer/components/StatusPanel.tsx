import React from 'react';
import { StatusItem } from './StatusItem';

interface StatusPanelProps {
  status: string;
}

/** 状态标签映射 */
const statusLabels: Record<string, string> = {
  disconnected: '未连接',
  connecting: '连接中...',
  connected: '已连接',
  error: '错误',
};

export const StatusPanel: React.FC<StatusPanelProps> = ({ status }) => {
  return (
    <section className="panel">
      <h2>系统状态</h2>
      <div className="status-grid">
        <StatusItem
          label="Gateway"
          value={statusLabels[status] ?? status}
          className={status}
        />
        <StatusItem
          label="Canvas"
          value="就绪"
        />
        <StatusItem
          label="Midscene"
          value="待加载"
        />
      </div>
    </section>
  );
};
