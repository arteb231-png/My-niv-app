# озвучка прямо через api.elevenlabs.io (ключ підставляє середовище): пакет реплік на голос/серію -> out/raw/<id>.mp3 + .json (формат split_voice.py)
import json,os,re,sys,base64,subprocess
API='https://api.elevenlabs.io/v1'; os.makedirs('out/raw',exist_ok=True)
def post(path,body):
    r=subprocess.run(['curl','-sS','-m','110','-w','\n%{http_code}','-H','Content-Type: application/json','--data-binary','@-',API+path],input=json.dumps(body).encode(),capture_output=True); o=r.stdout; i=o.rfind(b'\n'); return int(o[i+1:] or 0),o[:i],r.stderr
def words(al):
    W=[];cur='';a=b=0
    for c,s,e in zip(al['characters'],al['character_start_times_seconds'],al['character_end_times_seconds']):
        if c.isspace():
            if cur: W.append(dict(type='word',text=cur,start=a,end=b)); cur=''
        else:
            if not cur: a=s
            cur+=c; b=e
    if cur: W.append(dict(type='word',text=cur,start=a,end=b))
    return W
def speak(name,voice,text,model='eleven_v4'):
    j=f'out/raw/{name}.json'
    if os.path.exists(j): return name,'є'
    c,o,er=post(f'/text-to-speech/{voice}/with-timestamps?output_format=mp3_44100_128',{'text':text,'model_id':model,'language_code':'uk'})
    if c!=200: return name,f'ПОМИЛКА {c} {o[:300]!r} {er[:100]!r}'
    d=json.loads(o); open(f'out/raw/{name}.mp3','wb').write(base64.b64decode(d['audio_base64'])); W=words(d['alignment'])
    dur=float(subprocess.run(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',f'out/raw/{name}.mp3'],capture_output=True,text=True).stdout)
    json.dump(dict(generation_id=name,url='',words=W,duration_secs=dur,voice=dict(voice_id=voice)),open(j,'w'),ensure_ascii=False); return name,f'{dur:.1f} с, {len(W)} слів, {len(text)} симв.'
if __name__=='__main__' and sys.argv[1:]==['test']: print(speak('t_radio','7NEjtweQMPrrrzXYKNvs','[tired] [hopeful] Станція дев’ять, тут Станція десять. Є хто живий?'))
