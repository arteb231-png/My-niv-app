#!/usr/bin/env python3
"""tools/subs.py — subtitles from a voice timing JSON (tools/vo.py): .srt export + an ASS style for burned-in captions.
  python3 tools/subs.py out/film_vo_timing.json --srt out/film_vo.srt [--max-chars 30]
Each line is split into cues of at most 2 lines x max-chars (at sentence / comma / dash boundaries), timed in proportion to
the characters inside the measured line (start..end), so captions follow the real voice. Stress marks are removed.
Burn-in is done by tools/mux.sh (SUBS=<srt>); the style (phone-readable: big bold, outline, raised above the app UI) is FORCE_STYLE below.
WORD-HIGHLIGHT captions (.ass, TikTok/Shorts style): python3 tools/subs.py out/film_vo_timing.json --ass out/film_vo.ass [--w 1080 --h 1920]
  each cue is shown whole; the word being spoken turns yellow (per-word timing = syllable share of the cue, internal pauses kept);
  placed centred at ~66 % of the height (safe zone: above the characters' feet / phone UI, below faces in close-ups);
  ink outline + soft shadow. tools/mux.sh prefers it automatically (it rebuilds the .ass for the film's real size).
"""
import os, json, re, sys, argparse, unicodedata
FORCE_STYLE='FontName=DejaVu Sans,Bold=1,Fontsize={fs},PrimaryColour=&H00FFFFFF,OutlineColour=&H00201418,BackColour=&H80000000,BorderStyle=1,Outline={ol},Shadow=1,Alignment=2,MarginV={mv},MarginL=40,MarginR=40,WrapStyle=0'
def style_for(w,h,pos='low'):
    # libass scales srt styles to PlayResY=288: fontsize in those units. 9:16 -> bigger relative size (phones)
    portrait=h>w; fs=13 if portrait else 15; mv=int(288*(0.20 if portrait else 0.08)) if pos=='low' else int(288*0.6)
    return FORCE_STYLE.format(fs=fs,ol=2.2 if portrait else 1.8,mv=mv)
def clean(t): return unicodedata.normalize('NFC',''.join(c for c in unicodedata.normalize('NFD',t) if c!='\u0301')).replace('…','...').strip()
def chunks(text,maxc):
    text=clean(text); lim=maxc*2
    if len(text)<=lim: return [text]
    parts=re.split(r'(?<=[.!?…])\s+|(?<=[,;:—–-])\s+',text); out=[]; cur=''
    for p in parts:
        if not p: continue
        if len(cur)+1+len(p)<=lim: cur=(cur+' '+p).strip()
        else:
            if cur: out.append(cur)
            while len(p)>lim:
                cut=p.rfind(' ',0,lim); cut=cut if cut>0 else lim; out.append(p[:cut]); p=p[cut:].strip()
            cur=p
    if cur: out.append(cur)
    return out
def wrap(t,maxc):
    if len(t)<=maxc: return t
    mid=len(t)//2; best=None
    for i,c in enumerate(t):
        if c==' ' and (best is None or abs(i-mid)<abs(best-mid)): best=i
    return t if best is None else t[:best]+'\n'+t[best+1:]
def ts(s): s=max(0,s); h=int(s//3600); m=int(s%3600//60); sec=s%60; return f'{h:02d}:{m:02d}:{int(sec):02d},{int(round((sec-int(sec))*1000))%1000:03d}'
def cues(T,maxc=30,offset=0.0):
    out=[]
    for p in T['phrases']:
        cs=chunks(p.get('text',''),maxc); n=sum(len(c) for c in cs) or 1; t=p['start']; dur=p['end']-p['start']
        for c in cs:
            d=dur*len(c)/n; out.append((t+offset,t+d+offset,wrap(c,maxc))); t+=d
    # hold each cue a little into the pause (readability), never into the next cue
    res=[]
    for i,(a,b,t) in enumerate(out):
        nxt=out[i+1][0] if i+1<len(out) else b+0.6; res.append((a,min(b+0.25,nxt-0.02),t))
    return res
def write_srt(T,path,maxc=30):
    cs=cues(T,maxc)
    os.makedirs(os.path.dirname(os.path.abspath(path)),exist_ok=True)
    with open(path,'w',encoding='utf-8') as f:
        for i,(a,b,t) in enumerate(cs,1): f.write(f'{i}\n{ts(a)} --> {ts(b)}\n{t}\n\n')
    return path,len(cs)
VOW=re.compile(r'[аеєиіїоуюяaeiouy]',re.I)
def ass_color(hexrgb,alpha=0): h=hexrgb.lstrip('#'); return f'&H{alpha:02X}{h[4:6]}{h[2:4]}{h[0:2]}'.upper()
def ass_ts(s):
    s=max(0,s); h=int(s//3600); m=int(s%3600//60); sec=s%60; cs=int(round((sec-int(sec))*100)); sec=int(sec)
    if cs==100: cs=0; sec+=1
    return f'{h:d}:{m:02d}:{sec:02d}.{cs:02d}'
def word_times(text,a,b):
    """per-word (start,end) inside a cue: weight = syllables + 0.4 (+ 1.2 after , . ! ? —: a short pause)"""
    ws=text.replace('\n',' ').split(); wt=[]
    for w in ws: wt.append(max(1,len(VOW.findall(w)))+0.4+(1.2 if re.search(r'[,.!?…;:—–]$',w) else 0))
    tot=sum(wt) or 1; t=a; out=[]
    for w,k in zip(ws,wt): d=(b-a)*k/tot; out.append((w,t,t+d)); t+=d
    return out
def write_ass(T,path,maxc=None,W=1080,H=1920,ypos=0.665,hi='#FFD84A',fg='#FFFFFF',ink='#1E1410',font='DejaVu Sans'):
    portrait=H>W; fs=int(round(H*(0.039 if portrait else 0.058))); ol=max(3,int(fs*0.09)); shd=max(1,int(fs*0.035))
    if not maxc: maxc=max(12,int((W-100)/(0.68*fs)))   # characters per line that fit the frame width (2 lines per cue)
    head=f"""[Script Info]
ScriptType: v4.00+
PlayResX: {W}
PlayResY: {H}
WrapStyle: 0
ScaledBorderAndShadow: yes

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Cap,{font},{fs},{ass_color(fg)},{ass_color(hi)},{ass_color(ink)},{ass_color('#000000',0x80)},-1,0,0,0,100,100,1,0,1,{ol},{shd},5,60,60,0,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""
    x=W//2; y=int(H*ypos); ev=[]; hc='&H'+ass_color(hi)[4:]; wc='&H'+ass_color(fg)[4:]   # override colours: &HBBGGRR&
    for a,b,txt in cues(T,maxc):
        lines=txt.split('\n'); words=word_times(txt,a,b-0.25 if b-a>0.5 else b); idx=0
        for k,(w,t0,t1) in enumerate(words):
            parts=[]; n=0
            for li,L in enumerate(lines):
                lw=L.split(); seg=[]
                for j,ww in enumerate(lw):
                    seg.append(('{\\1c'+hc+'&}'+ww+'{\\1c'+wc+'&}') if n==k else ww); n+=1
                parts.append(' '.join(seg))
            end=words[k+1][1] if k+1<len(words) else b
            ev.append(f"Dialogue: 0,{ass_ts(t0)},{ass_ts(end)},Cap,,0,0,0,,{{\\an5\\pos({x},{y})}}"+'\\N'.join(parts))
    os.makedirs(os.path.dirname(os.path.abspath(path)),exist_ok=True); open(path,'w',encoding='utf-8').write(head+'\n'.join(ev)+'\n'); return path,len(ev)
if __name__=='__main__':
    ap=argparse.ArgumentParser(); ap.add_argument('timing'); ap.add_argument('--srt',default=''); ap.add_argument('--ass',default=''); ap.add_argument('--max-chars',type=int,default=30)
    ap.add_argument('--w',type=int,default=1080); ap.add_argument('--h',type=int,default=1920); ap.add_argument('--ypos',type=float,default=0.665)
    a=ap.parse_args(); T=json.load(open(a.timing,encoding='utf-8'))
    if a.srt: p,n=write_srt(T,a.srt,a.max_chars); print('srt',p,n,'cues')
    if a.ass: p,n=write_ass(T,a.ass,None,a.w,a.h,a.ypos); print('ass',p,n,'word events')
    if not a.srt and not a.ass: ap.error('give --srt and/or --ass')
