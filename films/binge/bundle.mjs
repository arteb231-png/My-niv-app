// Збирає index.html: вбудовує style/kit/char6.js, style/kit/acting.js, за міткою //@@DRESS@@ — style/kit/dress.js (кожна — в ізольованій області) і words.json.
// node bundle.mjs
import fs from 'node:fs';
import path from 'node:path';
const ROOT = path.dirname(new URL(import.meta.url).pathname);
const KIT = path.resolve(ROOT, '../../style/kit');
function wrap(file) {
  const src = fs.readFileSync(path.join(KIT, file), 'utf8');
  const names = [...src.matchAll(/^export\s+(?:function|const|let)\s+([A-Za-z_$][\w$]*)/gm)].map((m) => m[1]);
  return `const { ${names.join(', ')} } = (() => {\n${src.replace(/^export /gm, '')}\nreturn { ${names.join(', ')} };\n})();`;
}
const words = JSON.parse(fs.readFileSync(path.join(ROOT, 'words.json'), 'utf8')).words.map((w) => ({ text: w.text, start: w.start, end: w.end }));
let src = fs.readFileSync(path.join(ROOT, 'index.src.html'), 'utf8');
for (const m of ['//@@CHAR6@@', '//@@ACTING@@', '//@@WORDS@@']) if (!src.includes(m)) throw new Error('немає мітки ' + m);
src = src.replace('//@@CHAR6@@', () => wrap('char6.js')).replace('//@@ACTING@@', () => wrap('acting.js')).replace('//@@WORDS@@', () => 'const WORDS_RAW = ' + JSON.stringify(words) + ';');
if (src.includes('//@@DRESS@@')) src = src.replace('//@@DRESS@@', () => wrap('dress.js'));
fs.writeFileSync(path.join(ROOT, 'index.html'), src);
console.log('index.html зібрано');
