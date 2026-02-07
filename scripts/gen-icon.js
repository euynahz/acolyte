// 生成简单的 16x16 ICO 格式托盘图标
const fs = require('fs');
const path = require('path');

// 16x16 RGBA 像素数据（红色圆点）
const size = 16;
const pixels = Buffer.alloc(size * size * 4);

for (let y = 0; y < size; y++) {
  for (let x = 0; x < size; x++) {
    const cx = x - 7.5, cy = y - 7.5;
    const dist = Math.sqrt(cx * cx + cy * cy);
    const i = (y * size + x) * 4;
    if (dist < 6) {
      pixels[i] = 233;     // R
      pixels[i + 1] = 69;  // G
      pixels[i + 2] = 96;  // B
      pixels[i + 3] = 255; // A
    } else if (dist < 7) {
      pixels[i] = 200;
      pixels[i + 1] = 50;
      pixels[i + 2] = 80;
      pixels[i + 3] = 128;
    }
  }
}

// PNG 格式（Electron nativeImage 支持）
// 用最简单的方式：写 raw RGBA 然后让 Electron 处理
const outDir = path.join(__dirname, '..', 'assets');
fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(path.join(outDir, 'tray-icon.rgba'), pixels);
console.log('RGBA icon data written');
