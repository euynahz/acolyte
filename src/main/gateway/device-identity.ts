/**
 * 设备身份管理
 * 生成/加载 Ed25519 密钥对，签名认证
 */
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import os from 'os';

export interface DeviceIdentity {
  deviceId: string;
  publicKeyPem: string;
  privateKeyPem: string;
}

const ED25519_SPKI_PREFIX = Buffer.from('302a300506032b6570032100', 'hex');

/** Base64URL 编码 */
function base64UrlEncode(buf: Buffer): string {
  return buf.toString('base64')
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replace(/=+$/g, '');
}

/** 从 PEM 提取原始公钥 */
function derivePublicKeyRaw(pem: string): Buffer {
  const spki = crypto.createPublicKey(pem).export({
    type: 'spki', format: 'der',
  });
  if (spki.length === ED25519_SPKI_PREFIX.length + 32
    && spki.subarray(0, ED25519_SPKI_PREFIX.length).equals(ED25519_SPKI_PREFIX)) {
    return spki.subarray(ED25519_SPKI_PREFIX.length);
  }
  return spki;
}

/** 计算设备 ID（公钥的 SHA256 指纹） */
function fingerprintPublicKey(pem: string): string {
  const raw = derivePublicKeyRaw(pem);
  return crypto.createHash('sha256').update(raw).digest('hex');
}

/** 生成新的 Ed25519 密钥对 */
function generateIdentity(): DeviceIdentity {
  const { publicKey, privateKey } = crypto.generateKeyPairSync('ed25519');
  const publicKeyPem = publicKey.export({ type: 'spki', format: 'pem' }).toString();
  const privateKeyPem = privateKey.export({ type: 'pkcs8', format: 'pem' }).toString();
  return {
    deviceId: fingerprintPublicKey(publicKeyPem),
    publicKeyPem,
    privateKeyPem,
  };
}

const DEFAULT_DIR = path.join(os.homedir(), '.openclaw', 'identity');
const DEFAULT_FILE = path.join(DEFAULT_DIR, 'device.json');

/** 加载或创建设备身份 */
export function loadOrCreateDeviceIdentity(filePath = DEFAULT_FILE): DeviceIdentity {
  try {
    if (fs.existsSync(filePath)) {
      const raw = fs.readFileSync(filePath, 'utf8');
      const parsed = JSON.parse(raw);
      if (parsed?.version === 1 && parsed.deviceId && parsed.publicKeyPem && parsed.privateKeyPem) {
        return {
          deviceId: fingerprintPublicKey(parsed.publicKeyPem),
          publicKeyPem: parsed.publicKeyPem,
          privateKeyPem: parsed.privateKeyPem,
        };
      }
    }
  } catch { /* 忽略读取错误 */ }

  const identity = generateIdentity();
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  const stored = {
    version: 1,
    deviceId: identity.deviceId,
    publicKeyPem: identity.publicKeyPem,
    privateKeyPem: identity.privateKeyPem,
    createdAtMs: Date.now(),
  };
  fs.writeFileSync(filePath, JSON.stringify(stored, null, 2) + '\n');
  return identity;
}

/** 构建签名载荷（与 OpenClaw 一致） */
export function buildAuthPayload(params: {
  deviceId: string;
  clientId: string;
  clientMode: string;
  role: string;
  scopes: string[];
  signedAtMs: number;
  token: string | null;
  nonce?: string;
}): string {
  const version = params.nonce ? 'v2' : 'v1';
  const base = [
    version,
    params.deviceId,
    params.clientId,
    params.clientMode,
    params.role,
    params.scopes.join(','),
    String(params.signedAtMs),
    params.token ?? '',
  ];
  if (version === 'v2') base.push(params.nonce ?? '');
  return base.join('|');
}

/** 用私钥签名 */
export function signPayload(privateKeyPem: string, payload: string): string {
  const key = crypto.createPrivateKey(privateKeyPem);
  return base64UrlEncode(crypto.sign(null, Buffer.from(payload, 'utf8'), key));
}

/** 导出 Base64URL 格式的原始公钥 */
export function publicKeyBase64Url(pem: string): string {
  return base64UrlEncode(derivePublicKeyRaw(pem));
}
