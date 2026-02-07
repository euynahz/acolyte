/**
 * IPC 通道定义 - 主进程与渲染进程通信
 */
export const IPC_CHANNELS = {
  // Gateway 连接
  GATEWAY_CONNECT: 'gateway:connect',
  GATEWAY_DISCONNECT: 'gateway:disconnect',
  GATEWAY_STATUS: 'gateway:status',
  GATEWAY_STATUS_CHANGED: 'gateway:status-changed',

  // 配置
  CONFIG_GET: 'config:get',
  CONFIG_SET: 'config:set',

  // midscene 桌面自动化
  MIDSCENE_ACTION: 'midscene:action',
  MIDSCENE_STATUS: 'midscene:status',

  // Canvas
  CANVAS_NAVIGATE: 'canvas:navigate',
  CANVAS_EVAL: 'canvas:eval',
  CANVAS_SNAPSHOT: 'canvas:snapshot',

  // 命令日志（主进程 → 渲染进程）
  COMMAND_LOG: 'command:log',
} as const;
