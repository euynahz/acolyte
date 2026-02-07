import React from 'react';
import { StatusItem } from './StatusItem';

interface StatusPanelProps {
  status: string;
}

export const StatusPanel: React.FC<StatusPanelProps> = ({ status }) => {
  return (
    <section className="panel">
      <h2>系统状态</h2>
      <div className="status-grid">
        <StatusItem
          label="Gateway"
          value={status}
        />
        <StatusItem
          label="Midscene"
          value="未初始化"
        />
        <StatusItem
          label="Canvas"
          value="未启用"
        />
      </div>
    </section>
  );
};
