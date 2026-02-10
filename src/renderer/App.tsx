import React, { useState, useEffect } from 'react';
import { Header } from './components/Header';
import { TitleBar } from './components/TitleBar';
import { ConnectionPanel } from './components/ConnectionPanel';
import { StatusPanel } from './components/StatusPanel';
import { CommandLogPanel } from './components/CommandLogPanel';
import { CommandsPanel } from './components/CommandsPanel';
import { SettingsPanel } from './components/SettingsPanel';
import './styles.css';

type ConnectionStatus = 'disconnected' | 'connecting' | 'connected' | 'error';

interface CommandLogEntry {
  command: string;
  id: string;
  ok: boolean;
  error?: string;
  ts: number;
}

/** 已注册的命令数量 */
const REGISTERED_COMMANDS = 12;

const App: React.FC = () => {
  const [status, setStatus] = useState<ConnectionStatus>('disconnected');
  const [gatewayUrl, setGatewayUrl] = useState('ws://127.0.0.1:18789');
  const [token, setToken] = useState('');
  const [logs, setLogs] = useState<CommandLogEntry[]>([]);
  const [showSettings, setShowSettings] = useState(false);

  useEffect(() => {
    const gw = (window as any).acolyte?.gateway;

    // 拉取当前状态（多次拉取以覆盖握手时序）
    const pullStatus = () => {
      gw?.getStatus?.().then((s: ConnectionStatus) => { if (s) setStatus(s); });
    };
    pullStatus();
    const retryTimer = setTimeout(pullStatus, 2000);

    // 监听连接状态变化
    const cleanupStatus = gw?.onStatusChanged?.((s: ConnectionStatus) => setStatus(s));

    // 监听命令日志
    const cleanupLog = (window as any).acolyte?.commands
      ?.onLog?.((entry: CommandLogEntry) => {
        setLogs(prev => [entry, ...prev].slice(0, 50));
      });

    return () => {
      clearTimeout(retryTimer);
      cleanupStatus?.();
      cleanupLog?.();
    };
  }, []);

  return (
    <div className="app">
      <TitleBar status={status} onSettingsClick={() => setShowSettings(!showSettings)} />
      <main className="main">
        {showSettings ? (
          <SettingsPanel onClose={() => setShowSettings(false)} />
        ) : (
          <>
            <StatusPanel
              status={status}
              commandCount={REGISTERED_COMMANDS}
            />
            <ConnectionPanel
              status={status}
              gatewayUrl={gatewayUrl}
              token={token}
              onUrlChange={setGatewayUrl}
              onTokenChange={setToken}
            />
            <CommandLogPanel logs={logs} />
            <CommandsPanel />
          </>
        )}
      </main>
    </div>
  );
};

export default App;
