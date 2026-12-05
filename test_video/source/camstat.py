import json, sys, numpy as np
d = json.load(open(sys.argv[1])); P = np.array([x['p'] for x in d]); Q = np.array([x['q'] for x in d]); px = np.array([x['px'] for x in d])
v = np.linalg.norm(np.diff(P, axis=0), axis=1) * 30; v[111] = v[110]
dots = np.abs(np.sum(Q[1:] * Q[:-1], axis=1)).clip(0, 1); w = np.degrees(2 * np.arccos(dots)) * 30; w[111] = w[110]
cuts = {111}
for name, arr in [('м/с', v), ('°/с', w)]:
    a = np.diff(arr) * 30; a[[c for c in cuts if c < len(a)]] = 0; a[[c - 1 for c in cuts]] = 0
    print(name, 'макс', arr.max().round(1), '| найбільші стрибки прискорення (кадр: зміна/с):', sorted([(int(i), round(float(a[i]), 0)) for i in np.argsort(-np.abs(a))[:6]]))
for f in range(0, 299, 10):
    print('%5.2fs  v=%6.2f м/с  ω=%6.1f °/с  розмиття=%5.1f px' % (f / 30, v[f], w[f], px[f]))
