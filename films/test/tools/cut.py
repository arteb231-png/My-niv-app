import sys, numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage as nd
U='/root/.claude/uploads/47936f84-2f2b-542a-9ab9-4a488b55bf19/'
def cut(sheet, name, cols=4, rows=2, scale=2, thr=232):
    im=np.asarray(Image.open(U+sheet+'-image.jpg').convert('RGB')).astype(np.int16)
    H,W,_=im.shape
    white=(im.min(2)>thr)&((im.max(2)-im.min(2))<18)
    lab,_=nd.label(white)
    border=set(np.unique(np.concatenate([lab[0],lab[-1],lab[:,0],lab[:,-1]])))-{0}
    bg=np.isin(lab,list(border))
    bg=nd.binary_dilation(bg,iterations=1)            # з'їсти залишок «наліпки»
    fg=~bg
    fl,n=nd.label(fg)
    objs=nd.find_objects(fl); areas=nd.sum(fg,fl,range(1,n+1)); cents=nd.center_of_mass(fg,fl,range(1,n+1))
    cw,ch=W/cols,H/rows
    for r in range(rows):
        for c in range(cols):
            ids=[i+1 for i,(cy,cx) in enumerate(cents) if areas[i]>40 and int(cx//cw)==c and int(cy//ch)==r]
            m=np.isin(fl,ids)
            ys,xs=np.where(m); y0,y1,x0,x1=ys.min(),ys.max()+1,xs.min(),xs.max()+1
            rgb=im[y0:y1,x0:x1].astype(np.uint8); a=(m[y0:y1,x0:x1]*255).astype(np.uint8)
            rgb=rgb.copy(); rgb[a==0]=(42,29,23)
            img=Image.fromarray(np.dstack([rgb,a]),'RGBA')
            img=img.resize((img.width*scale,img.height*scale),Image.LANCZOS)
            A=img.getchannel('A').filter(ImageFilter.GaussianBlur(0.8))
            img.putalpha(A)
            img=img.filter(ImageFilter.UnsharpMask(radius=2,percent=60,threshold=2))
            p=f'cards/{name}_{r*cols+c+1}.png'; img.save(p); print(p,img.size)
cut(sys.argv[1],sys.argv[2])
