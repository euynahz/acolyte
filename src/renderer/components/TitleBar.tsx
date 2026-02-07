import React from 'react';

interface TitleBarProps {
  status: string;
}

const statusDots: Record<string, string> = {
  disconnected: '⚪',
  connecting: '🟡',
  connected: '🟢',
  error: '🔴',
};

const win = (window as any).acolyte?.window;

export const TitleBar: React.FC<TitleBarProps> = ({ status }) => (
  <div className="titlebar">
    <div className="titlebar-drag">
      <span className="titlebar-dot">
        {statusDots[status] || '⚪'}
      </span>
      <span className="titlebar-title">Acolyte</span>
      <span className="titlebar-version">v0.1.0</span>
    </div>
    <div className="titlebar-controls">
      <button
        className="tb-btn"
        onClick={() => win?.minimize()}
        title="最小化"
      >
        <svg width="10" height="1" viewBox="0 0 10 1">
          <rect fill="currentColor" width="10" height="1" />
        </svg>
      </button>
      <button
        className="tb-btn"
        onClick={() => win?.maximize()}
        title="最大化"
      >
        <svg width="10" height="10" viewBox="0 0 10 10">
          <rect fill="none" stroke="currentColor"
            x="0.5" y="0.5" width="9" height="9"
            strokeWidth="1" />
        </svg>
      </button>
      <button
        className="tb-btn tb-close"
        onClick={() => win?.close()}
        title="关闭"
      >
        <svg width="10" height="10" viewBox="0 0 10 10">
          <line stroke="currentColor" strokeWidth="1.2"
            x1="0" y1="0" x2="10" y2="10" />
          <line stroke="currentColor" strokeWidth="1.2"
            x1="10" y1="0" x2="0" y2="10" />
        </svg>
      </button>
    </div>
  </div>
);
