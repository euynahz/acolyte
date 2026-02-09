/**
 * Windows 位置服务模块
 * 优先用 Windows Location API，降级到 IP 定位
 */

export interface LocationResult {
  latitude: number;
  longitude: number;
  accuracy: number;
  source: 'gps' | 'wifi' | 'ip' | 'unknown';
  timestamp: number;
}

/** 通过 IP 定位获取大致位置 */
async function ipGeolocate(): Promise<LocationResult> {
  const https = await import('https');

  return new Promise((resolve, reject) => {
    https.get('https://ipapi.co/json/', (res) => {
      let data = '';
      res.on('data', (chunk: string) => { data += chunk; });
      res.on('end', () => {
        try {
          const json = JSON.parse(data);
          resolve({
            latitude: json.latitude,
            longitude: json.longitude,
            accuracy: 5000, // IP 定位精度约 5km
            source: 'ip',
            timestamp: Date.now(),
          });
        } catch (e) {
          reject(new Error('IP 定位解析失败'));
        }
      });
    }).on('error', reject);
  });
}

/** 获取当前位置（Windows: IP 定位降级） */
export async function getLocation(
  timeoutMs = 10000,
): Promise<LocationResult> {
  // Windows 没有原生 Geolocation API 可在 main 进程用
  // 先用 IP 定位，后续可扩展 Windows Location API (UWP)
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const result = await ipGeolocate();
    return result;
  } finally {
    clearTimeout(timer);
  }
}
