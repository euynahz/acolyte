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
          disabled={isConnected}
          placeholder="ws://127.0.0.1:18789"
        />
      </div>
      <div className="form-group">
        <label>Token</label>
        <input
          type="password"
          value={token}
          onChange={e => onTokenChange(e.target.value)}
          disabled={isConnected}
          placeholder="可选"
        />
      </div>
      <button
        onClick={isConnected ? handleDisconnect : handleConnect}
        className={isConnected ? 'btn-danger' : 'btn-primary'}
      >
        {isConnected ? '断开' : '连接'}
      </button>
    </section>
  );
};
