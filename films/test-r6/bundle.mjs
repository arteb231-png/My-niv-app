// Збирає index.html: вбудовує style/kit/char6.js у index.src.html (сторінка відкривається подвійним кліком, без сервера).
// node bundle.mjs
import fs from 'node:fs';
import path from 'node:path';
const ROOT = path.dirname(new URL(import.meta.url).pathname);
const lib = fs.readFileSync(path.resolve(ROOT, '../../style/kit/char6.js'), 'utf8').replace(/^export /gm, '');
const src = fs.readFileSync(path.join(ROOT, 'index.src.html'), 'utf8');
if (!src.includes('//@@CHAR6@@')) throw new Error('немає мітки //@@CHAR6@@');
fs.writeFileSync(path.join(ROOT, 'index.html'), src.replace('//@@CHAR6@@', () => lib));
console.log('index.html зібрано');
