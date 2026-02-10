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

  // Acolyte 配置
  ACOLYTE_CONFIG_GET: 'acolyte:config:get',
  ACOLYTE_CONFIG_SET: 'acolyte:config:set',

  // Midscene 视觉模型配置
  MIDSCENE_CONFIG_GET: 'midscene:config:get',
  MIDSCENE_CONFIG_SET: 'midscene:config:set',

  // 窗口
  WINDOW_SET_ALWAYS_ON_TOP: 'window:setAlwaysOnTop',
  WINDOW_GET_ALWAYS_ON_TOP: 'window:getAlwaysOnTop',
} as const;
