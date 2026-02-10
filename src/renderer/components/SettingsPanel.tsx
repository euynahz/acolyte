import React, { useState, useEffect } from 'react';

interface SettingsPanelProps {
  onClose: () => void;
}

export const SettingsPanel: React.FC<SettingsPanelProps> = ({ onClose }) => {
  const [autoLaunch, setAutoLaunch] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (window as any).acolyte?.autoLaunch?.get?.()
      .then((state: any) => {
        setAutoLaunch(state?.enabled ?? false);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const toggleAutoLaunch = async () => {
    const next = !autoLaunch;
    setAutoLaunch(next);
    await (window as any).acolyte?.autoLaunch?.set?.(next);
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
      </div>
    </div>
  );
};
