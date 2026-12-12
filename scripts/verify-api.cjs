const fs = require('node:fs');
const crypto = require('node:crypto');
const origin = JSON.parse(fs.readFileSync('docs/api-origin.json', 'utf8'));
for (const [file, expected] of Object.entries(origin.files)) {
  const actual = crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
  if (actual !== expected) throw new Error(`API original alterada: ${file}`);
}
console.log(`API original preservada: ${origin.commit}; ${Object.keys(origin.files).length} arquivos verificados.`);
