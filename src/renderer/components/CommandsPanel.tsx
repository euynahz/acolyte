import React, { useState } from 'react';

/** Acolyte 已注册的全部命令 */
const COMMANDS = [
  { name: 'canvas.present', desc: '显示 Canvas 窗口' },
  { name: 'canvas.hide', desc: '隐藏 Canvas 窗口' },
  { name: 'canvas.navigate', desc: '导航到 URL' },
  { name: 'canvas.eval', desc: '执行 JavaScript' },
  { name: 'canvas.snapshot', desc: '截取快照' },
  { name: 'canvas.a2ui.push', desc: '推送 A2UI 内容' },
  { name: 'canvas.a2ui.pushJSONL', desc: '推送 JSONL' },
  { name: 'canvas.a2ui.reset', desc: '重置 A2UI' },
  { name: 'system.run', desc: '执行系统命令' },
  { name: 'system.which', desc: '查找命令路径' },
  { name: 'desktop.action', desc: '桌面操作' },
  { name: 'desktop.query', desc: '桌面查询' },
];

export const CommandsPanel: React.FC = () => {
  const [expanded, setExpanded] = useState(false);

  return (
    <section className="panel">
      <h2
        className="panel-toggle"
        onClick={() => setExpanded(!expanded)}
      >
        {expanded ? '▾' : '▸'} 已注册命令 ({COMMANDS.length})
      </h2>
      {expanded && (
        <div className="cmd-list">
          {COMMANDS.map(c => (
            <div key={c.name} className="cmd-item">
              <code className="cmd-name">{c.name}</code>
              <span className="cmd-desc">{c.desc}</span>
            </div>
          ))}
        </div>
      )}
    </section>
  );
};
