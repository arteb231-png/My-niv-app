#!/usr/bin/env python3
"""tools/subs.py — subtitles from a voice timing JSON (tools/vo.py): .srt export + an ASS style for burned-in captions.
  python3 tools/subs.py out/film_vo_timing.json --srt out/film_vo.srt [--max-chars 30]
Each line is split into cues of at most 2 lines x max-chars (at sentence / comma / dash boundaries), timed in proportion to
the characters inside the measured line (start..end), so captions follow the real voice. Stress marks are removed.
Burn-in is done by tools/mux.sh (SUBS=<srt>); the style (phone-readable: big bold, outline, raised above the app UI) is FORCE_STYLE below.
WORD-HIGHLIGHT captions (.ass, TikTok/Shorts style): python3 tools/subs.py out/film_vo_timing.json --ass out/film_vo.ass [--w 1080 --h 1920]
  each cue is shown whole; the word being spoken turns yellow (per-word timing = the REAL word onsets when the timing JSON has
  phrase 'words' (ElevenLabs alignment, vo.py), else the syllable share of the cue, internal pauses kept);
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
def cues(T,maxc=30,offset=0.0,with_words=False):
    out=[]
    for p in T['phrases']:
        cs=chunks(p.get('text',''),maxc); n=sum(len(c) for c in cs) or 1; t=p['start']; dur=p['end']-p['start']
        pw=[w for w in (p.get('words') or []) if w.get('w')]; wi=0
        for c in cs:
            d=dur*len(c)/n; nw=len(c.split()); ws=None
            if pw and len(pw)>=wi+nw:                      # real word timings (ElevenLabs alignment, vo.py): use them
                ws=[(x['start']+offset,x['end']+offset) for x in pw[wi:wi+nw]]; wi+=nw
                a0,b0=ws[0][0],ws[-1][1]
            else: a0,b0=t+offset,t+d+offset
            out.append((a0,b0,wrap(c,maxc),ws)); t+=d
    # hold each cue a little into the pause (readability), never into the next cue
    res=[]
    for i,(a,b,t,ws) in enumerate(out):
        nxt=out[i+1][0] if i+1<len(out) else b+0.6; e=(a,min(b+0.25,nxt-0.02),t); res.append(e+(ws,) if with_words else e)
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
# Caption looks (Dec 2026). SUBS_LOOK=live (default) | calm | static   (SUBS_ANIM=0 = static)
#  live   — TikTok/Shorts energy: a new page pops in with a spring (80 % -> 106 % -> 100 %, fade 60 ms); the spoken word SNAPS to
#           yellow, hops up and grows (100 -> 110 -> 103 %, kept small so it never touches the neighbours) on its own layer, so the neighbours never shift (word positions are
#           measured with the same font libass uses); the page leaves faster than it came (70 ms fade).
#  calm   — quiet version: page arrives from 94 % with an ease-out, the highlight cross-fades in over 80 ms.
#  static — the original captions: the spoken word turns yellow, nothing moves.
# Word timing: the REAL onsets when the timing JSON has phrase 'words' (ElevenLabs alignment), else the syllable estimate.
HI_MS=80; IN_MS=100; OUT_MS=70; IN_SCALE=94
FONT_FILES=['/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf','/usr/share/fonts/TTF/DejaVuSans-Bold.ttf','/Library/Fonts/DejaVuSans-Bold.ttf']
def _measure(fs,font_file=None):
    """width(text) in ASS pixels for the Cap style (bold, spacing 1) + line height; libass sizes a font so ascent+descent = fs."""
    try:
        from PIL import ImageFont
        ff=font_file or next((f for f in FONT_FILES if os.path.exists(f)),None)
        if not ff:
            r=os.popen('fc-match -f "%{file}" "DejaVu Sans:bold" 2>/dev/null').read().strip(); ff=r if r and os.path.exists(r) else None
        if not ff: return None
        F=ImageFont.truetype(ff,fs); a,d=F.getmetrics(); F=ImageFont.truetype(ff,fs*fs/(a+d)); a,d=F.getmetrics()
        return (lambda t: F.getlength(t)+len(t)), a+d
    except Exception: return None
def write_ass(T,path,maxc=None,W=1080,H=1920,ypos=0.665,hi='#FFD84A',fg='#FFFFFF',ink='#1E1410',font='DejaVu Sans',anim=None,look=None):
    look=look or os.environ.get('SUBS_LOOK','live')
    if anim is False or (anim is None and os.environ.get('SUBS_ANIM','1')=='0'): look='static'
    portrait=H>W; fs=int(round(H*(0.039 if portrait else 0.058))); ol=max(3,int(fs*0.09)); shd=max(1,int(fs*0.035))
    if not maxc: maxc=max(12,int((W-100)/(0.68*fs)))   # characters per line that fit the frame width (2 lines per cue)
    M=_measure(fs) if look=='live' else None
    if look=='live' and not M: look='calm'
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
    HIDE='{\\1a&HFF&\\3a&HFF&\\4a&HFF&}'; SHOW='{\\1a&H00&\\3a&H00&\\4a&H80&}'
    D=lambda L,t0,t1,tx: ev.append(f"Dialogue: {L},{ass_ts(t0)},{ass_ts(t1)},Cap,,0,0,0,,{tx}")
    for a,b,txt,ws in cues(T,maxc,with_words=True):
        lines=txt.split('\n'); words=word_times(txt,a,b-0.25 if b-a>0.5 else b)
        if ws and len(ws)==len(words): words=[(w,max(a,s0),e0) for (w,_,_),(s0,e0) in zip(words,ws)]   # real onsets
        pos=[]                                                     # live: centre of every word on screen
        if look=='live':
            tw,LH=M; nl=len(lines)
            for li,L in enumerate(lines):
                yc=y+(li-(nl-1)/2)*LH; xx=x-tw(L)/2
                for wd in L.split(' '):
                    if wd: pos.append((xx+tw(wd)/2-0.5,yc))
                    xx+=tw(wd+' ')
            if len(pos)!=len(words): look_c='calm'
            else: look_c='live'
        else: look_c=look
        last=len(words)-1
        def page(k,mode):
            parts=[]; n=0
            for L in lines:
                seg=[]
                for ww in L.split():
                    if n==k and mode=='hide': seg.append(HIDE+ww+SHOW)
                    elif n==k and mode=='fade': seg.append('{\\1c'+wc+'&\\t(0,'+str(HI_MS)+',\\1c'+hc+'&)}'+ww+'{\\1c'+wc+'&}')
                    elif n==k: seg.append('{\\1c'+hc+'&}'+ww+'{\\1c'+wc+'&}')
                    else: seg.append(ww)
                    n+=1
                parts.append(' '.join(seg))
            return '\\N'.join(parts)
        for k,(w,t0,t1) in enumerate(words):
            end=words[k+1][1] if k+1<len(words) else b
            out='\\fad(0,'+str(OUT_MS)+')' if k==last else ''
            P=f'\\an5\\pos({x},{y})'
            if look_c=='static':
                D(0,t0,end,'{'+P+'}'+page(k,'snap'))
            elif look_c=='calm':
                fx=''
                if k==0: fx+='\\fad('+str(IN_MS)+',0)\\fscx'+str(IN_SCALE)+'\\fscy'+str(IN_SCALE)+'\\t(0,'+str(IN_MS+60)+',0.45,\\fscx100\\fscy100)'
                if k==last: fx+='\\fad(0,'+str(OUT_MS)+')' if k else '\\fad('+str(IN_MS)+','+str(OUT_MS)+')'
                D(0,t0,end,'{'+P+fx+'}'+page(k,'fade'))
            else:
                t_hop=t0
                if k==0:                                           # page pop: the whole page springs in with the first word yellow
                    tp=min(end,t0+0.14)
                    fadeout=OUT_MS if (k==last and tp>=end) else 0
                    D(0,t0,tp,'{'+P+'\\fad(60,'+str(fadeout)+')\\fscx80\\fscy80\\t(0,80,0.6,\\fscx106\\fscy106)\\t(80,140,\\fscx100\\fscy100)}'+page(k,'snap'))
                    t_hop=tp
                if t_hop<end:
                    wx,wy=pos[k]
                    D(0,t_hop,end,'{'+P+out+'}'+page(k,'hide'))
                    pk=100+min(10,int(1800/max(1,M[0](w)))); rest=100+min(3,int(600/max(1,M[0](w))))   # growth <= ~9 px a side: long words pop less
                    hop='\\an5\\move('+f'{wx:.1f},{wy+10:.1f},{wx:.1f},{wy:.1f}'+',0,110)\\1c'+hc+f'&\\t(0,70,0.7,\\fscx{pk}\\fscy{pk+2})\\t(70,190,1.3,\\fscx{rest}\\fscy{rest+1})'
                    D(1,t_hop,end,'{'+hop+out+'}'+w)
    os.makedirs(os.path.dirname(os.path.abspath(path)),exist_ok=True); open(path,'w',encoding='utf-8').write(head+'\n'.join(ev)+'\n'); return path,len(ev)
if __name__=='__main__':
    ap=argparse.ArgumentParser(); ap.add_argument('timing'); ap.add_argument('--srt',default=''); ap.add_argument('--ass',default=''); ap.add_argument('--max-chars',type=int,default=30)
    ap.add_argument('--w',type=int,default=1080); ap.add_argument('--h',type=int,default=1920); ap.add_argument('--ypos',type=float,default=0.665)
    a=ap.parse_args(); T=json.load(open(a.timing,encoding='utf-8'))
    if a.srt: p,n=write_srt(T,a.srt,a.max_chars); print('srt',p,n,'cues')
    if a.ass: p,n=write_ass(T,a.ass,None,a.w,a.h,a.ypos); print('ass',p,n,'word events')
    if not a.srt and not a.ass: ap.error('give --srt and/or --ass')
