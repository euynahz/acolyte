import React from 'react';

interface StatusItemProps {
  label: string;
  value: string;
  className?: string;
}

export const StatusItem: React.FC<StatusItemProps> = ({ label, value, className }) => (
  <div className="status-item">
    <span className="status-label">{label}</span>
    <span className={`status-value ${className ?? ''}`}>{value}</span>
  </div>
);


