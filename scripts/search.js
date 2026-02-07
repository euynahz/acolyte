const fs = require('fs');
const src = fs.readFileSync(
  'D:\\nvm4w\\.npm-global\\node_modules\\openclaw\\docs\\gateway\\configuration.md',
  'utf-8'
);
const lines = src.split('\n');
for (let i = 0; i < lines.length; i++) {
  if (lines[i].includes('tools.nodes') || lines[i].includes('tools.node')) {
    console.log(`${i+1}: ${lines[i].substring(0, 200)}`);
  }
}
