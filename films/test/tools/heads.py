import numpy as np, colorsys
from PIL import Image, ImageFilter
def ell(X,Y,cx,cy,rx,ry): return ((X-cx)/rx)**2+((Y-cy)/ry)**2<=1
def make(name, keep, erase, protect, skin_pt):
    im=np.asarray(Image.open(f'cards/{name}_1.png').convert('RGBA')).astype(float)
    H,W,_=im.shape; Y,X=np.mgrid[0:H,0:W]
    k=keep(X,Y); im[...,3]*=k
    rgb=im[...,:3]/255; mx=rgb.max(2); mn=rgb.min(2); S=(mx-mn)/(mx+1e-6); V=mx
    sx,sy=skin_pt; skin=np.median(im[sy-4:sy+4,sx-4:sx+4,:3].reshape(-1,3),0)
    d=np.abs(im[...,:3]-skin).sum(2)
    E=erase(X,Y)&(d>38)&~protect(S,V,X,Y)
    E=np.asarray(Image.fromarray((E*255).astype(np.uint8)).filter(ImageFilter.MaxFilter(5)))>0
    E&=erase(X,Y)
    out=im.copy(); out[E,:3]=skin
    o=Image.fromarray(out.astype(np.uint8),'RGBA')
    bl=o.filter(ImageFilter.GaussianBlur(2)); m=Image.fromarray((E*255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.5))
    o=Image.composite(bl,o,m); o.save(f'heads/{name}_head.png'); print(name, skin)
make('C01', lambda X,Y:((Y<255)|ell(X,Y,163,205,82,72))&(Y<273),
     lambda X,Y: ell(X,Y,163,182,80,60)|ell(X,Y,110,134,28,13)|ell(X,Y,209,132,29,13),
     lambda S,V,X,Y:(S<0.16)&(V>0.5)&(V<0.9), (165,250))
make('C04', lambda X,Y:(Y<305),
     lambda X,Y:(ell(X,Y,207,200,94,60)&(X>120)&(X<294))|ell(X,Y,263,128,33,13),
     lambda S,V,X,Y:np.zeros_like(X,bool), (205,265))
