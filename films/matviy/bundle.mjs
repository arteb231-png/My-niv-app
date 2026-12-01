// Збирає index.html: вбудовує style/kit/char6.js і words.json у index.src.html (відкривається подвійним кліком).
// node bundle.mjs
import fs from 'node:fs';
import path from 'node:path';
const ROOT = path.dirname(new URL(import.meta.url).pathname);
const lib = fs.readFileSync(path.resolve(ROOT, '../../style/kit/char6.js'), 'utf8').replace(/^export /gm, '');
const words = JSON.parse(fs.readFileSync(path.join(ROOT, 'words.json'), 'utf8')).words;
let src = fs.readFileSync(path.join(ROOT, 'index.src.html'), 'utf8');
for (const m of ['//@@CHAR6@@', '//@@WORDS@@']) if (!src.includes(m)) throw new Error('немає мітки ' + m);
src = src.replace('//@@CHAR6@@', () => lib).replace('//@@WORDS@@', () => 'const WORDS_RAW = ' + JSON.stringify(words.map((w) => ({ text: w.text, start: w.start, end: w.end }))) + ';');
fs.writeFileSync(path.join(ROOT, 'index.html'), src);
console.log('index.html зібрано');
