"""Розрізає озвучку на речення, вставляє паузи (Подихи, ефекти, титр) і пише:
audio/voice_timed.wav, src/timing.json (речення й слова в новому часі)."""
import json, subprocess, sys
import numpy as np

ROOT = sys.argv[1] if len(sys.argv) > 1 else '.'
SR = 48000
SENT = [
 "Ліна ховає під шапку сірник.",
 "Останній сухий сірник на триста кілометрів навколо.",
 "Бачите, годину тому полярна станція «Південь-сім» ще мала світло, тепло і каву.",
 "А потім вітер у сто сорок кілометрів на годину зірвав дах, як кришку з консерви.",
 "Генератор вибухнув!",
 "Термометр за вікном: мінус сорок.",
 "Літак рятувальників не злетить, поки не стихне буря. А це — три доби.",
 "Три доби. Мінус сорок. Один сірник. І пес на ім'я Бублик.",
 "Перша думка Ліни — врятувати станцію.",
 "Вона затикає дірку ковдрами, тягне дроти до генератора і каже: «Я його полагоджу. Тут рік моїх записів».",
 "Але станція тепер — металева коробка. А метал тепло не тримає. Він його краде.",
 "Тридцять шість і шість. Тридцять шість. Тридцять п'ять і вісім.",
 "Пальці не слухаються. А Бублик скавчить і шкребе лапою... не двері. Сніг.",
 "То як вижити три доби на морозі без вогню?",
 "Ну, відповідь — під ногами.",
 "Свіжий сніг — це на дев'яносто відсотків повітря. А повітря, замкнене між сніжинками, — найкраща ковдра у світі.",
 "Тож за метром снігу мінус сорок перетворюються на мінус два.",
 "Ліна кидає станцію. І починає копати.",
 "Вхід — нижче за лежанку: холодне повітря важке, воно стікає вниз і лишається біля входу.",
 "У стелі — дірка, щоб не задихнутися.",
 "Перша ніч. Тридцять п'ять і чотири. Вони живі.",
 "Друга ніч. Бублик раптом вискакує в бурю — і зникає.",
 "Ліна кличе. Відповідає тільки вітер.",
 "А потім вона перестає тремтіти. І це найстрашніше: тіло здається.",
 "І раптом — гавкіт. Далеко. І ще один звук. Двигун.",
 "Буря стихла раніше. Рятувальники вже поруч, але в білій пустелі вони не бачать печери.",
 "У Ліни один сірник. І рік записів.",
 "Вона рве зошити, складає сторінки... і чиркає.",
 "Рік роботи горить три хвилини — стовпом диму на півнеба.",
 "І по цьому диму до неї біжить Бублик. А за ним — снігохід.",
 "Рік записів згорів.",
 "Ліна — ні.",
]
# пауза ПІСЛЯ речення i (с); PRE — перед першим
PRE = 1.0
GAP = {2: .5, 4: 1.0, 5: 1.5, 8: 3.0, 11: 1.0, 13: 1.5, 14: 1.0, 17: 1.5, 18: 4.0, 20: 1.0, 21: 3.0,
       22: 1.5, 23: 4.0, 24: 5.0, 25: 1.0, 26: 1.0, 27: 1.5, 28: 2.0, 29: 4.0, 30: 3.0, 31: 1.5, 32: 6.0}

words, inTag = [], False  # ремарки [..] можуть бути з кількох слів
for w in json.load(open(f'{ROOT}/audio/words.json'))['words']:
    if w['type'] != 'word': continue
    if w['text'].startswith('['): inTag = True
    if not inTag: words.append(w)
    if w['text'].endswith(']'): inTag = False
groups, k = [], 0
for s in SENT:
    n = len(s.split())
    g = words[k:k + n]; k += n
    assert ' '.join(w['text'] for w in g) == s, (s, ' '.join(w['text'] for w in g))
    groups.append(g)
assert k == len(words)

raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', f'{ROOT}/audio/voice.mp3', '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'],
                     capture_output=True, check=True).stdout
a = np.frombuffer(raw, np.float32)
# межі різання — посередині тиші між реченнями
cuts = [0.0]
for i in range(len(groups) - 1):
    cuts.append((groups[i][-1]['end'] + groups[i + 1][0]['start']) / 2)
cuts.append(len(a) / SR)

out, t, sents, wout = [np.zeros(int(PRE * SR), np.float32)], PRE, [], []
for i, g in enumerate(groups):
    s0, s1 = cuts[i], cuts[i + 1]
    seg = a[int(s0 * SR):int(s1 * SR)].copy()
    f = int(0.01 * SR); seg[:f] *= np.linspace(0, 1, f); seg[-f:] *= np.linspace(1, 0, f)
    off = t - s0
    sents.append({'i': i + 1, 'text': SENT[i], 'start': round(g[0]['start'] + off, 3), 'end': round(g[-1]['end'] + off, 3)})
    for w in g:
        wout.append({'s': i + 1, 'w': w['text'], 'start': round(w['start'] + off, 3), 'end': round(w['end'] + off, 3)})
    out.append(seg); t += len(seg) / SR
    gap = GAP.get(i + 1, 0)
    out.append(np.zeros(int(gap * SR), np.float32)); t += gap
v = np.concatenate(out)
dur = len(v) / SR
import wave
with wave.open(f'{ROOT}/audio/voice_timed.wav', 'wb') as wf:
    wf.setnchannels(1); wf.setsampwidth(2); wf.setframerate(SR)
    wf.writeframes((np.clip(v, -1, 1) * 32767).astype('<i2').tobytes())
json.dump({'duration': round(dur, 3), 'sentences': sents, 'words': wout}, open(f'{ROOT}/src/timing.json', 'w'), ensure_ascii=False, indent=1)
print('duration', round(dur, 2))
for s in sents: print(f"{s['i']:2d} {s['start']:7.2f} {s['end']:7.2f}  {s['text'][:50]}")
