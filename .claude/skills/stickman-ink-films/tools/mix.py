#!/usr/bin/env python3
"""tools/mix.py — final audio mix from READY files (ElevenLabs downloads, studio takes): voice + ambience bed + sound cues.
Remotion's idea of "volume as a function of time" done with ffmpeg: the bed is ducked under the voice (side-chain), cues sit on the
first syllable of a word from the voice timing, every layer fades in/out (no clicks), the sum is limited to -1 dBFS.

  python3 tools/mix.py --vo out/bazar_vo.wav --timing out/bazar_vo_timing.json --bed el/amb_market.mp3 \
      --cue el/sack.mp3@twist:мішок,-6 --cue el/coins.mp3@twist:купив+0.1,-8 --cue el/whip.mp3@7.15,-12 --out out/bazar_mix.wav

Cue syntax: FILE@WHEN[,DB]   WHEN = seconds (7.15) | phrase:word (twist:мішок) | phrase (start of the line), optional +/-offset s.
Or --cues cues.json = [{"file":..., "at":"twist:мішок", "offset":0.0, "db":-6, "fade":0.03}, ...].
Options: --bed-db -14 (bed level before ducking)  --duck 4 (ratio, 1 = off)  --total S (default: voice length + 0.5 s)
         --lufs -16 (loudness target of the final mix, 0 = leave as is).  Then: tools/mux.sh frames out.mp4 out/x_mix.wav
"""
import argparse, json, os, re, subprocess, sys, unicodedata

def norm(w): return re.sub(r'[^\w]', '', unicodedata.normalize('NFC', w.lower().replace('\u0301', '')))

def dur_of(path):
    r = subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', path], capture_output=True, text=True)
    try: return float(r.stdout.strip())
    except ValueError: sys.exit(f'mix: cannot read {path}')

def when_to_s(when, T):
    m = re.match(r'^(.*?)([+-]\d+(?:\.\d+)?)?$', when.strip()); base, off = m.group(1), float(m.group(2) or 0)
    try: return float(base) + off
    except ValueError: pass
    if T is None: sys.exit(f'mix: "{when}" needs --timing')
    pid, _, word = base.partition(':')
    ph = next((p for p in T['phrases'] if p.get('id') == pid), None)
    if not ph: sys.exit(f'mix: no phrase "{pid}" in the timing JSON ({", ".join(p.get("id","?") for p in T["phrases"])})')
    if not word: return ph['start'] + off
    for w in ph.get('words') or []:
        if norm(w.get('w', '')) == norm(word): return w['start'] + off
    # no real word timings: share of the line by characters
    txt = ph.get('text', ''); i = norm(txt).find(norm(word))
    if i < 0: sys.exit(f'mix: word "{word}" not in phrase "{pid}"')
    return ph['start'] + (ph['end'] - ph['start']) * i / max(1, len(norm(txt))) + off

def parse_cue(s):
    f, _, rest = s.partition('@'); when, _, db = rest.partition(',')
    return {'file': f, 'at': when, 'db': float(db) if db else -6.0}

def main():
    ap = argparse.ArgumentParser(); ap.add_argument('--vo'); ap.add_argument('--timing'); ap.add_argument('--bed'); ap.add_argument('--bed-db', type=float, default=-14)
    ap.add_argument('--cue', action='append', default=[]); ap.add_argument('--cues'); ap.add_argument('--duck', type=float, default=4)
    ap.add_argument('--total', type=float); ap.add_argument('--lufs', type=float, default=-16); ap.add_argument('--out', required=True)
    a = ap.parse_args()
    T = json.load(open(a.timing, encoding='utf-8')) if a.timing else None
    cues = [parse_cue(c) for c in a.cue] + (json.load(open(a.cues, encoding='utf-8')) if a.cues else [])
    total = a.total or ((dur_of(a.vo) if a.vo else (T or {}).get('total', 10)) + 0.5)
    ins, fl, mixin = [], [], []; nin = [0]
    def add(*args): ins.extend(args); nin[0] += 1; return nin[0] - 1
    R = 'aresample=48000,aformat=channel_layouts=stereo'
    if a.vo:
        add('-i', a.vo); fl.append(f'[0:a]{R},apad=whole_dur={total:.3f},asplit=2[v][vk]'); mixin.append('[v]')
    if a.bed:
        k = add('-stream_loop', '-1', '-i', a.bed)
        fo = max(0.0, total - 0.8)
        fl.append(f'[{k}:a]{R},atrim=0:{total:.3f},afade=t=in:d=0.4,afade=t=out:st={fo:.3f}:d=0.8,volume={a.bed_db}dB[b0]')
        if a.vo and a.duck > 1: fl.append(f'[b0][vk]sidechaincompress=threshold=0.05:ratio={a.duck}:attack=30:release=400[b]')
        else: fl.append('[b0]anull[b]')
        mixin.append('[b]')
    if a.vo and not (a.bed and a.duck > 1): fl.append('[vk]anullsink')
    report = []
    for c in cues:
        if not os.path.exists(c['file']): sys.exit(f'mix: cue file {c["file"]} not found')
        t = when_to_s(str(c['at']), T) + float(c.get('offset', 0)); ms = max(0, int(round(t * 1000)))
        k = add('-i', c['file']); d = dur_of(c['file']); fd = float(c.get('fade', 0.03))
        fl.append(f'[{k}:a]{R},afade=t=in:d={fd},afade=t=out:st={max(0, d - 0.08):.3f}:d=0.08,volume={c.get("db", -6)}dB,adelay={ms}|{ms}[c{k}]')
        mixin.append(f'[c{k}]'); report.append(f'  cue {os.path.basename(c["file"])} at {t:.2f} s ({c["at"]}), {c.get("db", -6)} dB')
    if not mixin: sys.exit('mix: nothing to mix')
    fl.append(f'{"".join(mixin)}amix=inputs={len(mixin)}:normalize=0:duration=longest,atrim=0:{total:.3f},alimiter=limit=0.89[m]')
    tmp = a.out + '.tmp.wav'
    cmd = ['ffmpeg', '-y', '-hide_banner', '-loglevel', 'error', *ins, '-filter_complex', ';'.join(fl), '-map', '[m]', tmp]
    r = subprocess.run(cmd, capture_output=True, text=True)
    if r.returncode: sys.exit('mix: ffmpeg failed:\n' + r.stderr[-1500:])
    if a.lufs:
        r = subprocess.run(['ffmpeg', '-y', '-hide_banner', '-loglevel', 'error', '-i', tmp, '-af', f'loudnorm=I={a.lufs}:TP=-1.5:LRA=11', '-ar', '48000', a.out], capture_output=True, text=True)
        os.remove(tmp)
        if r.returncode: sys.exit('mix: loudnorm failed:\n' + r.stderr[-800:])
    else: os.replace(tmp, a.out)
    print(f'mix: {a.out}  {total:.2f} s  layers {len(mixin)}' + ('' if not report else '\n' + '\n'.join(report)))

if __name__ == '__main__': main()
