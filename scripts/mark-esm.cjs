// Marks the compiled server (server-dist/) as ES modules. The project root is
// CommonJS so that hosting process managers can require() server.js.
const fs = require('fs');
const path = require('path');
const out = path.join(__dirname, '..', 'server-dist', 'package.json');
fs.writeFileSync(out, JSON.stringify({ type: 'module', private: true }, null, 2) + '\n');
console.log('Wrote server-dist/package.json');
