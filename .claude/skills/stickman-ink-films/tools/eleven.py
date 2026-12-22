#!/usr/bin/env python3
"""tools/eleven.py — ElevenLabs client for the kit: voice with character timings + sound effects + ambience loops.

Used by tools/vo.py (--engine elevenlabs, the default when $ELEVENLABS_API_KEY is set) and tools/sfx.py (SFX_ENGINE=auto|eleven).
Only the standard library is needed (urllib); mp3 is decoded with ffmpeg.

  export ELEVENLABS_API_KEY=...                      # read ONLY from the environment, never written anywhere
  python3 tools/eleven.py check                      # key, voice and model reachable? (GET /v1/user, /v1/voices/<id>, /v1/models)
  python3 tools/eleven.py say "Привіт!" /tmp/hi.wav  # one line with the film voice (+ /tmp/hi.align.json)
  python3 tools/eleven.py sfx "door creaks open" /tmp/door.wav --dur 2

Defaults (override in the voice script "eleven": {...}, or with the environment):
  voice  Леонід Поліщук   ELEVENLABS_VOICE_ID = hIe25X4hL68hNwSL41Ll
  model  eleven_v4        ELEVENLABS_MODEL    = eleven_v4
  sfx    eleven_text_to_sound_v3   ELEVENLABS_SFX_MODEL
  host   https://api.elevenlabs.io  ELEVENLABS_API_BASE (regional hosts work too)
Voice: POST /v1/text-to-speech/{voice}/with-timestamps; if the model is refused there (v4 is documented on the Text to Dialogue
API), the same line goes through POST /v1/text-to-dialogue/with-timestamps with one input. Both return the audio plus
per-character start/end times, which vo.py turns into word timings (camera beats on real word onsets) and lip shapes.
Sound effects: POST /v1/sound-generation (text, duration_seconds 0.5–30, prompt_influence, loop). Everything is cached by a
hash of the request in out/_eleven_cache/ (ELEVEN_CACHE), so re-renders cost nothing.
"""
import os, sys, json, time, base64, hashlib, subprocess, tempfile, urllib.request, urllib.error

HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
VOICE = os.environ.get('ELEVENLABS_VOICE_ID', 'hIe25X4hL68hNwSL41Ll')      # Леонід Поліщук
MODEL = os.environ.get('ELEVENLABS_MODEL', 'eleven_v4')
SFX_MODEL = os.environ.get('ELEVENLABS_SFX_MODEL', 'eleven_text_to_sound_v3')
BASE = os.environ.get('ELEVENLABS_API_BASE', 'https://api.elevenlabs.io').rstrip('/')
FORMAT = os.environ.get('ELEVENLABS_FORMAT', 'mp3_44100_128')
CACHE = os.environ.get('ELEVEN_CACHE', os.path.join(ROOT, 'out', '_eleven_cache'))

def key(): return os.environ.get('ELEVENLABS_API_KEY', '').strip()
def available(): return bool(key())

class ElevenError(RuntimeError): pass

def _req(method, path, body=None, query=None, raw=False, timeout=180):
    if not key(): raise ElevenError('ELEVENLABS_API_KEY is not set')
    url = BASE + path + ('?' + '&'.join(f'{k}={v}' for k, v in query.items()) if query else '')
    data = json.dumps(body).encode() if body is not None else None
    hdr = {'xi-api-key': key(), 'Accept': '*/*'}
    if data is not None: hdr['Content-Type'] = 'application/json'
    last = None
    for att in range(6):
        try:
            r = urllib.request.urlopen(urllib.request.Request(url, data=data, headers=hdr, method=method), timeout=timeout)
            b = r.read(); return b if raw else json.loads(b.decode())
        except urllib.error.HTTPError as e:
            msg = e.read().decode(errors='ignore')[:400]; last = ElevenError(f'HTTP {e.code} {path}: {msg}'); last.code = e.code; last.body = msg
            if e.code in (429, 500, 502, 503, 504) and att < 5:
                time.sleep(min(30, 3 * (att + 1)) if e.code != 429 else min(60, 8 * (att + 1))); continue
            raise last
        except (urllib.error.URLError, TimeoutError, ConnectionError) as e:
            last = ElevenError(f'network error {path}: {e}'); last.code = 0
            if att < 4: time.sleep(4 * (att + 1)); continue
            raise last
    raise last

def mp3_to_wav(mp3_bytes, wav_path, sr=48000):
    with tempfile.NamedTemporaryFile(suffix='.mp3', delete=False) as f: f.write(mp3_bytes); src = f.name
    try: subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', src, '-ar', str(sr), '-ac', '1', '-f', 'wav', wav_path], check=True)
    finally: os.remove(src)

def _decode_audio(b, wav_path):
    if FORMAT.startswith('pcm_'):
        sr = int(FORMAT.split('_')[1]); subprocess.run(['ffmpeg', '-y', '-v', 'error', '-f', 's16le', '-ar', str(sr), '-ac', '1', '-i', '-', '-ar', '48000', '-ac', '1', '-f', 'wav', wav_path], input=b, check=True)
    else: mp3_to_wav(b, wav_path)

# ---------------- voice ----------------
def tts(text, wav_path, voice=None, model=None, settings=None, language='uk', prev_text=None, next_text=None, seed=None):
    """One line -> wav_path (48 kHz mono) + returns alignment {'characters', 'character_start_times_seconds', 'character_end_times_seconds'}"""
    voice = voice or VOICE; model = model or MODEL; s = settings or {}
    body = {'text': text, 'model_id': model}
    if language: body['language_code'] = language
    vs = {k: s[k] for k in ('stability', 'similarity_boost', 'style', 'speed', 'use_speaker_boost') if k in s}
    if vs: body['voice_settings'] = vs
    if prev_text: body['previous_text'] = prev_text[-100:]
    if next_text: body['next_text'] = next_text[:100]
    if seed is not None: body['seed'] = int(seed) % 4294967295
    q = {'output_format': FORMAT}
    try: r = _req('POST', f'/v1/text-to-speech/{voice}/with-timestamps', body, q)
    except ElevenError as e:
        refused = getattr(e, 'code', 0) in (400, 422) and ('model' in getattr(e, 'body', '').lower())
        if not refused: raise
        # the model is served on the Text to Dialogue API (eleven_v4): one input = one voice line
        db = {'inputs': [{'text': text, 'voice_id': voice}], 'model_id': model}
        if language: db['language_code'] = language
        st = {}
        if 'stability' in s: st['stability'] = s['stability']
        if 'similarity_boost' in s: st['similarity'] = s['similarity_boost']
        if st: db['settings'] = st
        if prev_text: db['previous_text'] = prev_text[-100:]
        if next_text: db['future_text'] = next_text[:100]
        if seed is not None: db['seed'] = int(seed) % 4294967295
        r = _req('POST', '/v1/text-to-dialogue/with-timestamps', db, q)
    b = base64.b64decode(r['audio_base64'])
    if len(b) < 800: raise ElevenError('empty audio')
    _decode_audio(b, wav_path)
    return r.get('alignment') or r.get('normalized_alignment') or None

# ---------------- sound effects ----------------
def sfx(prompt, wav_path=None, dur=None, loop=False, influence=0.45, model=None):
    """text -> sound effect wav (cached). Returns the cached wav path (copied to wav_path if given)."""
    model = model or SFX_MODEL
    req = {'text': prompt, 'loop': bool(loop), 'prompt_influence': float(influence), 'model_id': model}
    if dur: req['duration_seconds'] = max(0.5, min(30.0, float(dur)))
    h = hashlib.sha1(json.dumps(req, sort_keys=True, ensure_ascii=False).encode()).hexdigest()[:16]
    os.makedirs(CACHE, exist_ok=True); cw = os.path.join(CACHE, f'sfx_{h}.wav')
    if not (os.path.exists(cw) and os.path.getsize(cw) > 1000):
        b = _req('POST', '/v1/sound-generation', req, {'output_format': FORMAT}, raw=True)
        if len(b) < 800: raise ElevenError('empty sound')
        tmp = cw + '.tmp.wav'; _decode_audio(b, tmp); os.replace(tmp, cw)
        json.dump(req, open(cw[:-4] + '.json', 'w', encoding='utf-8'), ensure_ascii=False)
        print(f'  eleven sfx: "{prompt[:60]}" ({req.get("duration_seconds","auto")} s{", loop" if loop else ""})', flush=True)
    if wav_path:
        import shutil; os.makedirs(os.path.dirname(os.path.abspath(wav_path)) or '.', exist_ok=True); shutil.copy(cw, wav_path)
    return cw

# Prompts for the kit's named effects (tools/sfx.py LIB names): (prompt, seconds). Cartoon-film flavour, no music, no voices
# unless the sound IS a voice. A cue can always carry its own "prompt" instead.
SFX_PROMPTS = {
 'whip': ('very fast cartoon whoosh, quick air swish for a whip pan, clean, no music', 0.6),
 'swoosh': ('short soft swoosh of a hand swiping through the air, cartoon, clean', 0.6),
 'whoosh': ('big airy whoosh passing by, cinematic but light, cartoon, clean', 1.2),
 'step': ('single footstep of a sneaker on pavement, close, dry', 0.5),
 'footsteps': ('four light footsteps of a person walking on pavement, close, dry', 2.0),
 'thud': ('soft heavy body thud falling onto a wooden floor, cartoon, dry', 0.8),
 'impact': ('cartoon punchy hit impact, wooden slam, short, dry', 0.7),
 'pop': ('cartoon bubble pop, bright and short, idea appears', 0.5),
 'plop': ('small object plops into water, soft, cartoon', 0.6),
 'cough': ('adult man coughs two or three times, close, dry room', 1.4),
 'ding': ('bright small bell ding, idea, clean, cartoon', 1.0),
 'bell': ('small door bell rings twice, clean', 1.5),
 'laugh': ('short warm hearty laugh of an adult man, ha-ha-ha, close, dry', 1.6),
 'chuckle': ('small amused chuckle of an adult man, close, dry', 0.9),
 'gasp': ('sharp surprised gasp of a person, close, dry', 0.7),
 'paper': ('paper page turned and rustled, close', 0.8),
 'rustle': ('clothes and bag rustle, close, quiet', 0.8),
 'door': ('wooden door creaks open and shuts, indoor', 1.8),
 'splash': ('water splash, small, cartoon', 1.0),
 'pour': ('pouring sugar or salt from a jar into a bowl, close', 1.4),
 'boing': ('comic cartoon spring boing', 0.8),
 'comic_boing': ('comic cartoon spring boing', 0.8),
 'beep': ('short phone notification beep, soft', 0.5),
 'alarm': ('small kitchen timer alarm ringing, short', 1.5),
}
# Ambience beds (tools/sfx.py kinds): seamless 30 s loops, quiet, no music.
AMB_PROMPTS = {
 'country': 'calm Ukrainian village yard ambience in summer, soft wind in trees, distant birds, a far rooster, no music, no voices up close',
 'park': 'city park ambience, birds in trees, soft wind, distant children playing, far traffic, no music',
 'night': 'quiet village night ambience, crickets, soft wind, a distant dog barks once, no music',
 'street': 'quiet small town street ambience, distant traffic hum, occasional passing car, footsteps of passers-by, no music',
 'market': 'busy open-air farmers market ambience, crowd murmur of many indistinct voices, vendors far away, occasional clinks of jars and scales, no music',
 'station': 'small railway station platform ambience, distant announcements unintelligible, soft hum, a train passing far away, pigeons, no music',
 'rooftop': 'rooftop ambience, steady wind, distant city hum below, no music',
 'river': 'calm riverbank ambience, gentle water lapping, reeds in the wind, birds, no music',
 'room': 'quiet apartment room tone, very soft distant street outside the window, no music',
 'kitchen': 'quiet home kitchen ambience, fridge hum, soft clock ticking, distant street, no music',
 'office': 'quiet office ambience, soft air conditioning hum, occasional keyboard typing far away, no music',
 'cafe': 'small cozy cafe ambience, quiet indistinct conversations, cups and spoons clinking, espresso machine far away, no music',
 'bus': 'inside a city bus while driving, engine hum, soft rattles, muffled traffic, no music, no announcements',
}

def main():
    import argparse
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter); sp = ap.add_subparsers(dest='cmd', required=True)
    sp.add_parser('check')
    p = sp.add_parser('say'); p.add_argument('text'); p.add_argument('out'); p.add_argument('--voice', default=None); p.add_argument('--model', default=None)
    p = sp.add_parser('sfx'); p.add_argument('prompt'); p.add_argument('out'); p.add_argument('--dur', type=float, default=None); p.add_argument('--loop', action='store_true')
    a = ap.parse_args()
    if a.cmd == 'check':
        if not available(): sys.exit('ELEVENLABS_API_KEY is not set')
        try: u = _req('GET', '/v1/user'); s = u.get('subscription', {}); print(f"key ok · tier {s.get('tier','?')} · characters {s.get('character_count','?')}/{s.get('character_limit','?')}")
        except ElevenError as e: print('user:', e)
        try: v = _req('GET', f'/v1/voices/{VOICE}'); print(f"voice ok · {v.get('name')} ({VOICE})")
        except ElevenError as e: print('voice:', e)
        try:
            M = _req('GET', '/v1/models'); ids = [m.get('model_id') for m in M]
            print('model', MODEL, 'available' if MODEL in ids else 'NOT in /v1/models: ' + ', '.join(i for i in ids if i))
        except ElevenError as e: print('models:', e)
    elif a.cmd == 'say':
        al = tts(a.text, a.out, a.voice, a.model); json.dump(al, open(os.path.splitext(a.out)[0] + '.align.json', 'w', encoding='utf-8'), ensure_ascii=False); print('->', a.out)
    elif a.cmd == 'sfx': sfx(a.prompt, a.out, a.dur, a.loop); print('->', a.out)

if __name__ == '__main__': main()
