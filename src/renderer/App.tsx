import React, { useState, useEffect } from 'react';
import { Header } from './components/Header';
import { ConnectionPanel } from './components/ConnectionPanel';
import { StatusPanel } from './components/StatusPanel';
import { MidscenePanel } from './components/MidscenePanel';
import './styles.css';

type ConnectionStatus = 'disconnected' | 'connecting' | 'connected' | 'error';

const App: React.FC = () => {
  const [status, setStatus] = useState<ConnectionStatus>('disconnected');
  const [gatewayUrl, setGatewayUrl] = useState('ws://127.0.0.1:18789');
  const [token, setToken] = useState('');

  useEffect(() => {
    // 监听连接状态变化
    const cleanup = (window as any).acolyte?.gateway?.onStatusChanged?.(
      (s: ConnectionStatus) => setStatus(s)
    );
    return () => cleanup?.();
  }, []);

  return (
    <div className="app">
      <Header status={status} />
      <main className="main">
        <ConnectionPanel
          status={status}
          gatewayUrl={gatewayUrl}
          token={token}
          onUrlChange={setGatewayUrl}
          onTokenChange={setToken}
        />
        <StatusPanel status={status} />
        <MidscenePanel
          onInitialize={(config) => {
            (window as any).acolyte?.midscene?.action?.('initialize');
          }}
        />
      </main>
    </div>
  );
};

export default App;
