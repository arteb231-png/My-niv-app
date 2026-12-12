#!/bin/bash
cd "$(dirname "$0")" && python3 - <<'P'
import json
e=json.load(open('eng.json')); s=open('main.tpl.js').read()
e['arm']=e['arm'].replace('// ---------- персонажі (§8–§10) ----------\n','')
e['post']=e['post'].replace('// ---------- постобробка ----------\n','')
e['render']=e['render'].replace('// ---------- рендер: розчинення + розмиття руху ----------\n','')
for k,v in e.items(): s=s.replace('{{%s}}'%k,v.rstrip())
assert '{{' not in s; open('src/main.js','w').write(s)
P
