"""Narration: hand-placed stress (+ before the vowel), exact word times from the model's own durations."""
import json, sys, wave, re
import numpy as np
import onnxruntime as ort
from piper_tts import PiperVoice, SynthesisConfig
from concurrent.futures import ThreadPoolExecutor
O, M, T = "oleksa", "mykyta", "tetiana"
# voice, text, pace (length scale), silence after
SEG = [
 (O, "Ус+е м+істо будув+ало в+ежі вг+ору.", .95, .18),
 (O, "А Ост+ап коп+ав ун+из.", 1.02, .42),
 (O, "Бо в+ін поб+ачив у телеск+оп к+амінь завб+ільшки з г+ору.", .95, .22),
 (O, "І лет+ів т+ой к+амінь пр+осто сюд+и!", .95, .38),
 (O, "Сус+ідка М+арта регот+ала:", .95, .10),
 (T, "Ост+апе, т+и щ+о, карт+оплина?", 1.0, .42),
 (O, "А мільйон+ер М+акс збудув+ав склян+у в+ежу до с+амих хм+ар.", .95, .15),
 (M, "Б+ункер, із краєв+идом!", 1.02, .22),
 (O, "І вс+і поб+ігли до М+акса.", .95, .45),
 (O, "У понед+ілок на н+ебі з'яв+илася ц+ятка.", .98, .22),
 (O, "У вівт+орок, др+уге с+онце.", 1.0, .25),
 (O, "А в с+ереду зам+овкли птах+и.", 1.06, .38),
 (O, "І М+арта тих+енько пост+укала в л+юк.", 1.05, .75),
 (O, "Уд+ар!", 1.0, .35),
 (O, "Н+ебо спалахн+уло.", .98, .22),
 (O, "Вогн+яна хв+иля змел+а л+іс, в+ежу і в+есь краєв+ид.", .95, .35),
 (O, "А тод+і наст+ала н+іч, на ц+ілий р+ік.", 1.10, .55),
 (O, "", 0, 0),
 (O, "В+ижили т+ільки т+і, хт+о б+ув під земл+ею.", 1.0, .28),
 (O, "Нав+іть М+акс із гост+ями: +їхній л+іфт уп+ав у підв+ал.", .97, .50),
 (O, "Стрив+ай, чом+у?", 1.0, .22),
 (O, "Бо ґр+унт, як т+ермос.", 1.0, .30),
 (O, "Нагор+і п+екло, а за к+ілька м+етрів угл+иб, прохол+одно, м+ов у п+огребі.", .97, .50),
 (O, "І ц+е вж+е бул+о!", .98, .22),
 (O, "Шістдес+ят ш+ість мільй+онів р+оків том+у вп+ав астер+оїд.", .95, .28),
 (O, "Велет+енські диноз+аври зн+икли.", 1.0, .28),
 (O, "А дрібн+і звір+ята перес+иділи в н+орах.", .97, .25),
 (O, "І серед н+их, сх+оже, н+аші пр+едки.", 1.0, .60),
 (O, "Мин+ув р+ік.", 1.05, .25),
 (O, "Л+юк відчин+ився.", 1.0, .28),
 (O, "А з п+опелу стирч+ав п+ерший п+аросток.", .98, .35),
 (O, "М+арта нахил+илася:", .98, .12),
 (T, "Карт+оплина!", 1.12, .40),
 (O, "Ост+ап усміхн+увся:", 1.0, .22),
 (O, "Рідн+я.", 1.18, 0),
]
VOW = set("aɛɪiuoɔɑəeyɐʊ")
SR = 22050
V = {k: PiperVoice.load(k + ".onnx", include_alignments=True) for k in (O, M, T)}

def phon(v, marked):
    toks = marked.split()
    plain = marked.replace("+", "")
    ps = V[v].phonemize(plain)
    line = "".join("".join(p) + (" " if i < len(ps) - 1 else "") for i, p in enumerate(ps))
    out = line.split()
    assert len(out) == len(toks), (toks, out)
    out = [q.replace("zd̪d", "zd").replace("zd\u032ad", "zd") for q in out]
    res = []
    for w, q in zip(toks, out):
        if "+" in w:
            n = len(re.findall("[аеєиіїоуюяАЕЄИІЇОУЮЯ]", w[: w.index("+")]))
            q = q.replace("ˈ", "").replace("ˌ", "")
            idx = [i for i, c in enumerate(q) if c in VOW]
            total = len(re.findall("[аеєиіїоуюяАЕЄИІЇОУЮЯ]", w))
            assert len(idx) == total, (w, q)
            q = q[: idx[n]] + "ˈ" + q[idx[n]:]
        else:
            q = q.replace("ˈ", "").replace("ˌ", "") 
        res.append(q)
    return toks, res

def say(v, marked, pace, seed=0):
    toks, qs = phon(v, marked)
    ph = list(" ".join(qs))
    voice = V[v]
    ids = voice.phonemes_to_ids(ph)
    a, n = voice.phoneme_ids_to_audio(ids, SynthesisConfig(length_scale=pace * .93, noise_scale=.6, noise_w_scale=.7), include_alignments=True)
    a = np.asarray(a).ravel(); n = np.asarray(n).ravel()
    m = voice.config.phoneme_id_map
    pos = 0; t = 0; spans = []; cur = None
    def take(p, pad=True):
        nonlocal pos, t
        k = len(m[p]) + (len(m["_"]) if pad else 0)
        d = int(n[pos:pos + k].sum()); pos += k; t += d
        return t - d, t
    take("^"); s = None; e = None
    for c in ph:
        x, y = take(c)
        if c == " ":
            spans.append((s, e)); s = None
        elif c not in ",.!?:;":
            s = x if s is None else s; e = y
    spans.append((s, e))
    assert pos + len(m["$"]) == len(ids) and len(spans) == len(toks)
    return a, [(w.replace("+", ""), s / SR, e / SR) for w, (s, e) in zip(toks, spans)]

if __name__ == "__main__":
    for v, x, p, g in SEG:
        print(v[0], " ".join(phon(v, x)[1]))
