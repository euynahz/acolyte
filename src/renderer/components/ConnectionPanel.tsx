import React from 'react';

interface ConnectionPanelProps {
  status: string;
  gatewayUrl: string;
  token: string;
  onUrlChange: (v: string) => void;
  onTokenChange: (v: string) => void;
}

export const ConnectionPanel: React.FC<ConnectionPanelProps> = ({
  status, gatewayUrl, token, onUrlChange, onTokenChange,
}) => {
  const isConnected = status === 'connected';
  const isConnecting = status === 'connecting';

  const handleConnect = () => {
    (window as any).acolyte?.gateway?.connect(gatewayUrl, token);
  };

  const handleDisconnect = () => {
    (window as any).acolyte?.gateway?.disconnect();
  };

  return (
    <section className="panel">
      <h2>Gateway 连接</h2>
      <div className="form-group">
        <label>地址</label>
        <input
          value={gatewayUrl}
          onChange={e => onUrlChange(e.target.value)}
          disabled={isConnected || isConnecting}
          placeholder="ws://127.0.0.1:18789"
        />
      </div>
      <div className="form-group">
        <label>Token</label>
        <input
          type="password"
          value={token}
          onChange={e => onTokenChange(e.target.value)}
          disabled={isConnected || isConnecting}
          placeholder="从 openclaw.json 自动读取"
        />
      </div>
      <div className="btn-row">
        <button
          onClick={isConnected ? handleDisconnect : handleConnect}
          className={isConnected ? 'btn-danger' : 'btn-primary'}
          disabled={isConnecting}
        >
          {isConnecting ? '连接中...' : isConnected ? '断开连接' : '连接'}
        </button>
      </div>
    </section>
  );
};
