const fs = require('fs');
const path = require('path');
const dir = 'D:\\nvm4w\\.npm-global\\node_modules\\openclaw\\dist';
const files = fs.readdirSync(dir).filter(f => f.endsWith('.js'));
for (const file of files) {
  const src = fs.readFileSync(path.join(dir, file), 'utf-8');
  if (src.includes('device.pair')) {
    const lines = src.split('\n');
    for (let i = 0; i < lines.length; i++) {
      if (lines[i].includes('device.pair')) {
        console.log(`${file}:${i+1}: ${lines[i].substring(0, 200)}`);
      }
    }
  }
}
