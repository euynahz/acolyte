import React from 'react';

interface TitleBarProps {
  status: string;
  onSettingsClick?: () => void;
}

const statusDots: Record<string, string> = {
  disconnected: '⚪',
  connecting: '🟡',
  connected: '🟢',
  error: '🔴',
};

const getWin = () => (window as any).acolyte?.window;

export const TitleBar: React.FC<TitleBarProps> = ({ status, onSettingsClick }) => (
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
        onClick={() => onSettingsClick?.()}
        title="设置"
      >
        <svg width="10" height="10" viewBox="0 0 16 16">
          <path fill="currentColor" d="M8 4.5a3.5 3.5 0 100 7 3.5 3.5 0 000-7zM6 8a2 2 0 114 0 2 2 0 01-4 0z"/>
          <path fill="currentColor" d="M9.4 1.2a1.5 1.5 0 00-2.8 0l-.3.9a.5.5 0 01-.7.3l-.8-.5a1.5 1.5 0 00-2 2l.5.8a.5.5 0 01-.3.7l-.9.3a1.5 1.5 0 000 2.8l.9.3a.5.5 0 01.3.7l-.5.8a1.5 1.5 0 002 2l.8-.5a.5.5 0 01.7.3l.3.9a1.5 1.5 0 002.8 0l.3-.9a.5.5 0 01.7-.3l.8.5a1.5 1.5 0 002-2l-.5-.8a.5.5 0 01.3-.7l.9-.3a1.5 1.5 0 000-2.8l-.9-.3a.5.5 0 01-.3-.7l.5-.8a1.5 1.5 0 00-2-2l-.8.5a.5.5 0 01-.7-.3l-.3-.9z"/>
        </svg>
      </button>
      <button
        className="tb-btn"
        onClick={() => getWin()?.minimize()}
        title="最小化"
      >
        <svg width="10" height="1" viewBox="0 0 10 1">
          <rect fill="currentColor" width="10" height="1" />
        </svg>
      </button>
      <button
        className="tb-btn"
        onClick={() => getWin()?.maximize()}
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
        onClick={() => getWin()?.close()}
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
