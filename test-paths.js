const path = require('path');
const mainDir = path.join(__dirname, 'dist/main');
const preloadPath = path.join(mainDir, '../preload/index.js');
const rendererPath = path.join(mainDir, '../renderer/index.html');
const fs = require('fs');

console.log('mainDir:', mainDir);
console.log('preloadPath:', preloadPath, '| exists:', fs.existsSync(preloadPath));
console.log('rendererPath:', rendererPath, '| exists:', fs.existsSync(rendererPath));
