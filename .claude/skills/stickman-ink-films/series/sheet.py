import sys,glob; from PIL import Image,ImageDraw
src,out,n,w=sys.argv[1],sys.argv[2],int(sys.argv[3]),int(sys.argv[4]); lo,hi=(int(sys.argv[5]),int(sys.argv[6])) if len(sys.argv)>6 else (0,9999)
F=[f for f in sorted(glob.glob(src+'/f*.*g')) if lo<=int(f[-8:-4])<=hi]; h=w*16//9; im=Image.new('RGB',(n*(w+2),((len(F)+n-1)//n)*(h+2))); d=ImageDraw.Draw(im)
for i,f in enumerate(F): x,y=(i%n)*(w+2),(i//n)*(h+2); im.paste(Image.open(f).convert('RGB').resize((w,h)),(x,y)); d.text((x+3,y+2),f[-8:-4],fill=(255,255,0))
im.save(out,quality=80)
