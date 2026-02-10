import React, { useState, useEffect } from 'react';

interface SettingsPanelProps {
  onClose: () => void;
}

export const SettingsPanel: React.FC<SettingsPanelProps> = ({ onClose }) => {
  const [autoLaunch, setAutoLaunch] = useState(false);
  const [loading, setLoading] = useState(true);

  const [apiKey, setApiKey] = useState('');
  const [modelName, setModelName] = useState('qwen3-vl-plus');
  const [baseUrl, setBaseUrl] = useState(
    'https://dashscope.aliyuncs.com/compatible-mode/v1',
  );
  const [saving, setSaving] = useState(false);
  const [showApiKey, setShowApiKey] = useState(false);

  useEffect(() => {
    (window as any).acolyte?.autoLaunch?.get?.()
      .then((state: any) => {
        setAutoLaunch(state?.enabled ?? false);
      })
      .catch(() => {})
      .finally(() => setLoading(false));

    (window as any).acolyte?.midsceneConfig?.get?.()
      .then((config: any) => {
        if (config.apiKey) setApiKey(config.apiKey);
        if (config.modelName) setModelName(config.modelName);
        if (config.baseUrl) setBaseUrl(config.baseUrl);
      })
      .catch(() => {});
  }, []);

  const toggleAutoLaunch = async () => {
    const next = !autoLaunch;
    setAutoLaunch(next);
    await (window as any).acolyte?.autoLaunch?.set?.(next);
  };

  const saveMidsceneConfig = async () => {
    setSaving(true);
    try {
      await (window as any).acolyte?.midsceneConfig?.set?.({
        apiKey,
        modelName,
        baseUrl,
      });
    } catch (e) {
      console.error('保存模型配置失败:', e);
    } finally {
      setSaving(false);
    }
  };

  if (loading) return null;

  return (
    <div className="panel settings-panel">
      <div className="panel-header">
        <span>⚙️ 设置</span>
        <button className="settings-close" onClick={onClose}>✕</button>
      </div>
      <div className="panel-body">
        <div className="setting-row">
          <span>开机自启动</span>
          <label className="toggle">
            <input
              type="checkbox"
              checked={autoLaunch}
              onChange={toggleAutoLaunch}
            />
            <span className="toggle-slider" />
          </label>
        </div>

        <div className="settings-section">
          <div className="settings-section-title">可视化模型 (Midscene)</div>
          <div className="form-group">
            <label>API Key</label>
            <div className="password-input">
              <input
                type={showApiKey ? 'text' : 'password'}
                value={apiKey}
                onChange={e => setApiKey(e.target.value)}
                placeholder="通义千问 API Key"
              />
              <button
                className="toggle-password"
                onClick={() => setShowApiKey(!showApiKey)}
              >
                {showApiKey ? '👁️' : '🔒'}
              </button>
            </div>
          </div>
          <div className="form-group">
            <label>模型名称</label>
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
              placeholder="https://dashscope.aliyuncs.com/compatible-mode/v1"
            />
          </div>
          <button
            className="btn-primary"
            onClick={saveMidsceneConfig}
            disabled={saving}
          >
            {saving ? '保存中...' : '保存模型配置'}
          </button>
        </div>
      </div>
    </div>
  );
};
