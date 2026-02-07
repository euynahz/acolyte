import React from 'react';

interface HeaderProps {
  status: string;
}

const statusDots: Record<string, string> = {
  disconnected: '⚪',
  connecting: '🟡',
  connected: '🟢',
  error: '🔴',
};

export const Header: React.FC<HeaderProps> = ({ status }) => (
  <header className="header">
    <div>
      <h1>{statusDots[status] || '⚪'} Acolyte</h1>
      <span className="subtitle">OpenClaw Desktop Client v0.1.0</span>
    </div>
  </header>
);
