import React, { useState } from 'react';

interface MidsceneConfigProps {
  onInitialize: (config: {
    apiKey: string;
    modelName: string;
    baseUrl: string;
  }) => void;
}

export const MidscenePanel: React.FC<MidsceneConfigProps> = ({
  onInitialize,
}) => {
  const [apiKey, setApiKey] = useState('');
  const [modelName, setModelName] = useState('qwen3-vl-plus');
  const [baseUrl, setBaseUrl] = useState(
    'https://dashscope.aliyuncs.com/compatible-mode/v1',
  );

  return (
    <section className="panel">
      <h2>桌面自动化 (Midscene)</h2>
      <div className="form-group">
        <label>API Key</label>
        <input
          type="password"
          value={apiKey}
          onChange={e => setApiKey(e.target.value)}
          placeholder="通义千问 API Key"
        />
      </div>
      <div className="form-group">
        <label>模型</label>
        <input
          value={modelName}
          onChange={e => setModelName(e.target.value)}
          placeholder="qwen3-vl-plus"
        />
      </div>
      <div className="form-group">
        <label>API URL</label>
        <input
          value={baseUrl}
          onChange={e => setBaseUrl(e.target.value)}
        />
      </div>
      <button
        className="btn-primary"
        onClick={() => onInitialize({ apiKey, modelName, baseUrl })}
      >
        初始化 Midscene
      </button>
    </section>
  );
};
