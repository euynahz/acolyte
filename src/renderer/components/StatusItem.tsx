import React from 'react';

interface StatusItemProps {
  label: string;
  value: string;
}

export const StatusItem: React.FC<StatusItemProps> = ({ label, value }) => (
  <div className="status-item">
    <span className="status-label">{label}</span>
    <span className="status-value">{value}</span>
  </div>
);
