import numpy as np
from PIL import Image, ImageDraw, ImageFilter
def make(name, poly, samples):
    im=Image.open(f'cards/{name}_1.png').convert('RGBA'); W,H=im.size
    m=Image.new('L',(W,H),0); ImageDraw.Draw(m).polygon(poly,fill=255)
    a=np.asarray(im.getchannel('A')).astype(float)/255; M=np.asarray(m).astype(float)/255
    out=np.asarray(im).copy(); out[...,3]=(a*M*255).astype(np.uint8)
    # контур уздовж лінії зрізу (лише там, де під нею була фігура)
    e=Image.new('L',(W,H),0); ImageDraw.Draw(e).line(poly+[poly[0]],fill=255,width=4)
    E=(np.asarray(e)>0)&(a>0.5)&(M>0.5)
    out[E]=[42,29,23,255]
    Image.fromarray(out,'RGBA').save(f'heads/{name}_torso.png')
    rgb=np.asarray(im.convert('RGB')).astype(int)
    for k,(x,y) in samples.items():
        c=np.median(rgb[y-3:y+4,x-3:x+4].reshape(-1,3),0).astype(int); print(name,k,'#%02x%02x%02x'%tuple(c))
make('C01',[(118,255),(204,255),(214,286),(262,300),(270,320),(268,360),(270,590),(268,640),(52,640),(50,590),(52,360),(50,320),(58,300),(106,286)],
     {'sleeve':(80,420),'sleeveSh':(250,430),'pants':(130,700),'pantsSh':(200,700),'shoe':(100,860),'skin':(72,610)})
make('C04',[(180,292),(228,292),(234,334),(266,342),(280,372),(280,505),(298,508),(298,600),(108,600),(110,508),(128,505),(128,372),(142,342),(174,334)],
     {'sleeve':(136,380),'sleeveSh':(282,380),'shorts':(150,560),'shortsSh':(270,560),'cuff':(150,595),'skin':(150,520),'skinSh':(160,700),'sock':(185,760)})
