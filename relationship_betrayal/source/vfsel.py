# vfsel.py <bx> "t1 t2 ..." → кома-список віртуальних кадрів (основних, без полів)
import json, sys
FR = [json.loads(l) for l in open(sys.argv[1] + '/frames.jsonl')]
out = []
for t in sys.argv[2].split():
    f = round(float(t) * 30); c = [r for r in FR if r.get('f') == f and not r.get('pad')]
    out += [str(r['vf']) for r in c]
print(','.join(out))
