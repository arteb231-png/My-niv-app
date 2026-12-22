# series/shoot.py OUT ep:seg:a:b [...]   повний рендер 1080x1920 у JPEG q0.97 (швидше за PNG); пропускає готові кадри
import sys,os,base64,time; sys.path.insert(0,'engine'); from kitserve import serve,open_page,browser
out=sys.argv[1]; step=int(os.environ.get('STEP','1')); W,H=(540,960) if os.environ.get('DRAFT') else (1080,1920); X='&draft=1&w=540&h=960' if W==540 else ''
with serve() as base, browser() as b:
    for j in sys.argv[2:]:
        ep,seg,a,z=map(int,j.split(':')); d=f'{out}/e{ep}'; os.makedirs(d,exist_ok=True); fr=[f for f in range(a,z+1,step) if not os.path.exists(f'{d}/f{f:04d}.jpg')]
        if not fr: continue
        logs=[]; pg=open_page(b,f'{base}/scene/nv/index.html?ep={ep}&seg={seg}&qamask=0{X}',W,H,logs); t=time.time()
        for f in fr:
            u=pg.evaluate("async f=>{ await window.renderFrame(f,false); return document.querySelector('canvas').toDataURL('image/jpeg',0.97); }",f)
            p=f'{d}/f{f:04d}.jpg'; open(p+'.tmp','wb').write(base64.b64decode(u.split(',')[1])); os.replace(p+'.tmp',p)
        print(j,len(fr),'кадрів',round((time.time()-t)/len(fr),2),'с/кадр',[l for l in logs if l.startswith('ERR')][:2],flush=True); pg.close()
print('DONE',flush=True)
