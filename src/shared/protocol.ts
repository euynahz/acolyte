/**
 * Gateway 连接状态
 */
export type ConnectionStatus = 'disconnected' | 'connecting' | 'connected' | 'error';

/**
 * Gateway 协议帧类型
 */
export interface WsRequest {
  type: 'req';
  id: string;
  method: string;
  params: Record<string, unknown>;
}

export interface WsResponse {
  type: 'res';
  id: string;
  ok: boolean;
  payload?: Record<string, unknown>;
  error?: string;
}

export interface WsEvent {
  type: 'event';
  event: string;
  payload: Record<string, unknown>;
  seq?: number;
}

export type WsFrame = WsRequest | WsResponse | WsEvent;
