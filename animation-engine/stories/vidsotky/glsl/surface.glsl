// Flat printed tones, ruled ink in the shadows, firelight on top. Colours are display values, as in the rest of the engine.
float band(float x){return .64*smoothstep(-.03,.045,x)+.36*smoothstep(.40,.47,x);}
float ruled(float u,float d,float dark){               // parallel strokes that keep their spacing on the screen
    float l=log2(max(1e-5,.0135*lens*d)),f=floor(l),w=l-f,s=u/exp2(f),i=floor(s+.5),e=abs(s-i),aa=.9*fwidth(s)+.02;
    float th=.40*dark*(mod(i,2.)>.5?1.-w:1.);
    return th<.03?0.:smoothstep(th+aa,th-aa,e);
}
vec3 lit(vec3 c,vec3 n,vec3 V,float dist,float sh,vec3 q,float gloss,float ink_){
    vec3 L=mix(ambDown,ambUp,.5+.5*n.y),S=vec3(0.);
    float nl=dot(n,light);
    L+=sunTint*band(nl)*sh;
    S+=sunTint*sh*smoothstep(.93,.96,dot(n,normalize(light+V)));
    for(int i=0;i<lamps;i++){
        vec3 d=lampAt[i].xyz-P;float r=length(d),a=sq(sat(1.-r/lampAt[i].w));
        if(a<=.002)continue;
        d/=r;a*=1./(1.+.09*r*r)*1.25;
        L+=lampTint[i]*a*(.22+.78*band(dot(n,d)+.12));
        S+=lampTint[i]*a*smoothstep(.90,.95,dot(n,normalize(d+V)));
    }
    if(beamAt.w>0.){
        vec3 d=beamAt.xyz-P;float r=length(d);d/=r;
        float a=sq(sat(1.-r/beamAt.w))*smoothstep(beamDir.w,beamDir.w+.22,dot(-d,beamDir.xyz));
        L+=beamTint*a*(.12+.88*band(dot(n,d)));S+=beamTint*a*smoothstep(.90,.95,dot(n,normalize(d+V)));
    }
    L+=bolt*vec3(.75,.85,1.1)*(.35+.65*smoothstep(-.1,.2,n.y*.7+.3*n.x));
    float dark=1.-smoothstep(.16,.66,lum(L));
    L*=1./(1.+.55*max(0.,lum(L)-.80));                                       // bright light saturates like paint, not like film
    vec3 o=c*L+S*gloss;
    if(ink_*hatch>0.&&dark>.01){
        vec3 b=abs(n);
        float u=b.y>.72?q.x*.8+q.z*.6:q.y*.78+(b.x>b.z?q.z:q.x)*.62;
        float w=b.y>.72?q.z*.8-q.x*.6:q.y*.62-(b.x>b.z?q.z:q.x)*.78;
        u+=.05*(noise(q.xy*.31+q.z*.17)-.5);
        float s=ruled(u,dist,smoothstep(.0,.75,dark)),x=ruled(w,dist,smoothstep(.62,1.,dark)*.8);
        o=mix(o,o*.34+vec3(.010,.008,.018),max(s,x)*ink_*hatch*smoothstep(150.,40.,dist));
    }
    float nv=sat(dot(n,V)),back=smoothstep(-.35,.55,dot(-V,light));
    o+=(skyGlow*.95+.05)*smoothstep(.66,.76,1.-nv)*back*(.25+.75*sh)*(1.-clouds*.85)*.55;   // the low sun cuts people out of the dusk
    return o;
}
vec4 row(int i){return texelFetch(table,ivec2(i,int(seedValue+.5)),0);}
float seg(vec2 p,vec2 a,vec2 b,float w){return bar(p,a,b)-w;}
void lay(inout vec3 c,vec3 paint,float d,float a){float e=max(.0006,.75*length(vec2(dFdx(Q.x),dFdy(Q.y))));c=mix(c,paint,a*smoothstep(e,-e,d));}
vec3 packed_(float s){int c=int(s+.5);return vec3(float(c>>16&255),float(c>>8&255),float(c&255))/255.;}

// A grown-up face, drawn with a brush on the sculpted head. Q is the head at rest, eyes at (+-.082,.032).
vec3 visage(vec3 base,inout float glossy){
    vec4 skin=row(0),hair=row(1),eye=row(2),brow_=row(3),mouth_=row(4),iris=row(5),age=row(6),lip=row(7),more=row(8);
    vec3 c=skin.rgb,line_=vec3(.075,.045,.05);
    vec2 p=Q.xy,q=vec2(abs(p.x),p.y);
    float side=p.x<0.?-1.:1.;
    c=mix(c,c*vec3(1.05,.80,.74),.55*smoothstep(.06,.01,length((q-vec2(.115,-.055))*vec2(.8,1.))));
    c=mix(c,c*vec3(1.05,.78,.72),.55*smoothstep(.045,.01,length(p-vec2(0.,-.055))));
    if(skin.a>0.){
        float jaw=smoothstep(-.055,-.125,p.y+.55*sq(q.x*2.2)-.10*smoothstep(.13,.19,q.x))*(1.-smoothstep(.052,.036,length((p-vec2(0.,-.148))*vec2(.62,1.5))));
        c=mix(c,mix(c*.52,hair.rgb,.35),skin.a*jaw*(.72+.28*step(.5,hash(floor(p*330.)))));
    }
    float masked=more.x;
    if(masked>0.&&Q.z<.03){c=vec3(.075,.062,.066);lay(c,vec3(.16,.13,.12),abs(p.x)-.0022,.8);for(int i=0;i<9;i++)lay(c,vec3(.20,.16,.14),seg(p,vec2(-.012,.21-.05*float(i)),vec2(.012,.20-.05*float(i)),.0022),.8);return c;}
    if(Q.z<.03)return c;
    if(masked>0.){
        c=skin.rgb*0.+vec3(.075,.062,.066);
        float hole=oval((q-vec2(.082,.036))*mat2(.965,.26,-.26,.965),vec2(.061,.034));
        lay(c,vec3(.02,.015,.018),hole-.007,1.);lay(c,skin.rgb*.62,hole,1.);
        lay(c,vec3(.022,.017,.020),seg(q,vec2(.022,.068),vec2(.088,.112),.0042),.95);lay(c,vec3(.17,.14,.14),seg(q,vec2(.024,.077),vec2(.086,.119),.0022),.8);   // leather creased like angry brows
        lay(c,vec3(.022,.017,.020),seg(q,vec2(.010,.052),vec2(.013,.088),.0022),.9);
        lay(c,vec3(.03,.024,.028),abs(p.x)-.0022,step(p.y,-.02)*.9);
        for(int i=0;i<5;i++)lay(c,vec3(.20,.16,.14),seg(p,vec2(-.010,-.05-.036*float(i)),vec2(.010,-.058-.036*float(i)),.0020),.9);
        if(hole>.012)return c;
    }
    if(age.x>0.&&masked<=0.){
        vec3 fold=mix(c,line_,.62);
        for(int i=0;i<3;i++)lay(c,fold,seg(p,vec2(-.07,.165+.024*float(i)+.004*sin(p.x*40.+float(i))),vec2(.07,.166+.024*float(i)),.0016),age.x*.8);
        for(int i=-1;i<2;i++)lay(c,fold,seg(q,vec2(.138,.030+.010*float(i)),vec2(.165,.032+.020*float(i)),.0014),age.x);
        lay(c,fold,seg(q,vec2(.046,-.062),vec2(.078,-.128),.0020),age.x);
    }
    if(masked<=0.)lay(c,mix(c,line_,.55),seg(q,vec2(.040,-.066),vec2(.062,-.105),.0016),.55);
    if(masked<=0.)lay(c,mix(c,line_,.7),oval(q-vec2(.019,-.079),vec2(.0085,.0048)),1.);                               // nostrils
    // eyes
    vec2 e=vec2(q.x-.082,p.y-.032);
    float open=side<0.?eye.x:eye.y,w=.044*iris.a,h=.0235*iris.a*open;
    float in_=e.x/w,lidUp=h*(1.-in_*in_)*(1.05-.22*in_)+.0035*in_,lidLo=-.62*h*(1.-in_*in_)*(1.-.12*in_)+.0035*in_;
    lidUp-=.46*h*sat(brow_.z)*sat(.55-.8*in_)*(1.-in_*in_);                                               // anger presses the inner corner down
    c=mix(c,c*vec3(.72,.60,.66),.62*smoothstep(.062,.020,length(e*vec2(.85,1.25)-vec2(-.006,.004))));      // the socket
    lay(c,mix(c,line_,.55),max(abs(e.y-lidLo+.017+.004*in_)-.0014,abs(e.x+.004)-w*.78),age.y);
    float in_eye=max(max(e.y-lidUp,lidLo-e.y),abs(e.x)-w);
    if(open>.06){
        lay(c,vec3(.86,.83,.77),in_eye,1.);
        vec2 g=e-vec2(eye.z*side,eye.w)*vec2(.019,.011);
        float ball=length(g);vec3 before=c;
        vec3 ir=mix(iris.rgb*.55,iris.rgb*1.25,smoothstep(.004,-.014,g.y));
        lay(c,line_,max(ball-.0205*iris.a,in_eye),1.);lay(c,ir,max(ball-.0180*iris.a,in_eye),1.);
        lay(c,line_*.4,max(ball-.0095*iris.a*brow_.a,in_eye),1.);
        lay(c,vec3(.0),max(max(e.y-lidUp,-(e.y-lidUp+.006)),in_eye),.45);
        lay(c,vec3(1.),length(g-vec2(-.0065*side,.0075))-.0042,step(in_eye,0.));
        if(lamps>0)lay(c,vec3(1.,.75,.35),length(g-vec2(.0075*side,-.006))-.0024,.85*step(in_eye,0.));
    }
    lay(c,line_,max(abs(e.y-lidUp-.0015)-(.0038+.0016*in_),abs(e.x-.003)-w*1.07),1.);
    lay(c,line_,max(abs(e.y-lidLo)-.0013,abs(e.x-.004)-w*.8),.75);
    lay(c,mix(c,line_,.6),max(abs(e.y-lidUp-.0125-.004*open)-.0014,abs(e.x)-w*.82),.8);
    if(masked>0.)return c;
    // brows: a wedge that is thick at the nose
    float t=(q.x-.030)/.118;
    float mid=.074+.019*sin(3.14*sat(t))+mix(brow_.x-.019*brow_.z,brow_.y+.004*brow_.z,sat(t)),th=.0125*hair.a*mix(1.,.28,sat(t));
    float strand=.0034*(noise(vec2(q.x*1.6+p.y*1.1,p.y*.5)+side*.3)-.5)*2.;
    {float d=max(abs(p.y-mid)-th-strand,max(-t,t-1.)*.118);lay(c,hair.rgb*.85,d,1.);
    c=mix(c,hair.rgb*.55,smoothstep(.0,-.004,d)*.6*smoothstep(.2,.9,sin(q.x*430.+(p.y-mid)*620.)));}
    lay(c,mix(c,line_,.65),seg(q,vec2(.011,.066),vec2(.014,.092),.0019),sat(brow_.z));
    // mouth
    float y0=-.146,mw=mouth_.x*(1.),x=p.x/mw,cu=mouth_.z,smirk=lip.a;
    float level=y0+cu*(x*x-.35)*.023+smirk*x*.012,op=mouth_.y*.062;
    if(op<.004){
        c=mix(c,lip.rgb,.70*smoothstep(.0,-.004,max(abs(p.y-level-.001)-.0105*(1.-x*x),abs(p.x)-mw)));
        lay(c,line_,max(abs(p.y-level)-(.0028+.0014*(1.-x*x)),abs(p.x)-mw),1.);
        lay(c,mix(c,line_,.5),seg(p,vec2(-.022,y0-.027),vec2(.022,y0-.027),.0018),.7);
    }else{
        float up_=level+op*.28*(1.-x*x),lo_=level-op*(1.-x*x);
        float d=max(max(p.y-up_,lo_-p.y),abs(p.x)-mw);
        lay(c,lip.rgb*.9,d-.0085,.9);lay(c,line_,d-.0030,1.);
        vec3 inside=vec3(.17,.045,.05);
        lay(inside,vec3(.62,.24,.24),oval(p-vec2(0.,level-op*.86),vec2(mw*.62,op*.38)),1.);
        if(mouth_.w>.05){
            lay(inside,vec3(.90,.86,.76),up_-.0135*mouth_.w-p.y<0.?p.y-up_:.01,1.);
            float gap=abs(fract(p.x/.0135)-.5);
            if(p.y>up_-.0135*mouth_.w)inside*=mix(.72,1.,smoothstep(.46,.40,gap));
        }
        if(d<0.)c=mix(c,inside,smoothstep(0.,-.0015,d));
    }
    if(age.z>0.)c=mix(c,c*vec3(.42,.36,.36),.75*age.z*smoothstep(.55,.66,noise(vec2(p.x*.42+p.y*.2,p.y*.26)+seedValue*.31)));  // smears of soot
    glossy=mix(.03,.20,age.w);
    return c;
}
float drawn(sampler2DShadow s,mat4 m,vec3 p,float r,float b){return shadow(s,m*vec4(p,1.),r,b);}
vec4 surface(vec3 n,vec3 V,float dist){
    vec3 c=k>=120&&k!=121?packed_(v):vec3(.5),q=Q;
    float gloss=.06,ink_=1.,grit=texture(field,(P.xz+.48*P.yy)*.13).b-.5;
    if(k==160)return vec4(c*1.35,dist);                                       // a light, flat
    if(k==161){                                                               // a page on a screen: its own light
        vec2 z=vec2(textureSize(pages,0).xy);z=abs(Q.xy-.5)*z-.5*z+100.;        // the glass has round corners
        if(min(z.x,z.y)>0.&&length(z)>100.)discard;
        vec3 s=texture(pages,vec3(Q.x,1.-Q.y,floor(Q.z+.5))).rgb;
        vec3 r=reflect(-V,n);
        if(v<.999){
            vec3 o=mix(vec3(.006,.006,.009),min(heaven(r),vec3(.40))*.16,.7);
            for(int i=0;i<lamps;i++){vec3 d=lampAt[i].xyz-P;float a=dot(normalize(d),r);o+=lampTint[i]*(.75*smoothstep(.9965,.9985,a)+.12*smoothstep(.95,1.,a));}
            return vec4(mix(o,s*1.10+.030,sat(v)),dist);
        }
        float g=smoothstep(.72,1.,dot(r,normalize(vec3(.35,.8,.45))));
        return vec4(s*1.10+.030+.10*g*(1.-lum(s)),dist);
    }
    if(k==165){                                                               // a drop of water: light gathers at the bottom, fire glows from below
        vec3 a=normalize(cross(vec3(0.,1.,0.),V)),b=cross(V,a);vec3 m=vec3(dot(n,a),dot(n,b),dot(n,V));
        vec3 o=mix(vec3(.10,.24,.52),vec3(.55,.84,1.12),smoothstep(-.35,.95,.55*m.z-.75*m.y));
        o=mix(o,vec3(.05,.12,.30),smoothstep(.45,.10,m.z)*.7);
        o+=vec3(1.,.42,.12)*.75*smoothstep(.50,.92,-m.y);
        o=mix(o,vec3(1.35),smoothstep(.27,.20,length((m.xy-vec2(-.40,.38))*vec2(1.25,.72))));
        o=mix(o,vec3(1.1),.8*smoothstep(.09,.05,length(m.xy-vec2(.38,-.52))));
        return vec4(o,dist);
    }
    if(k==162)return vec4(texture(portal,vec2(Q.x,Q.y)).rgb,-dist);           // another shot, live: skips the grade
    float sh=drawn(shade,solar,P+.05*n,.00041,.0011);
    sh=min(sh,drawn(actor,localSun,P+.012*n,.0011,.0011));
    if(k==121){c=visage(c,gloss);ink_=.40;}
    if(k==122){                                                               // hair, beard, fur
        float s=sin(atan(q.x,q.z)*47.+q.y*26.+7.*noise(q.xy*.32+.2*q.z));
        c*=1.-.45*smoothstep(.55,.9,s);c+=c*.55*smoothstep(.75,.95,sin(atan(q.x,q.z)*21.-q.y*14.));gloss=.12;
    }
    if(k==123){                                                               // steel
        vec3 r=reflect(-V,n);
        float s=smoothstep(-.12,.02,r.y)*.55+smoothstep(.34,.40,r.y)*.45;
        c*=mix(.42,1.25,s);c=mix(c,air_(r)*1.05,.30*smoothstep(-.05,.2,r.y));gloss=.95;ink_=.55;
    }
    if(k==124){                                                               // timber: grain along local y
        float g=q.x*19.+q.z*17.+.7*sin(q.y*2.3+q.x*9.)+5.*noise(q.xy*vec2(.5,.07));
        c*=.90+.16*sin(g*3.1);c=mix(c,c*.42,smoothstep(.90,.97,sin(g*2.1+1.)));
    }
    if(k==125){                                                               // old plaster
        float a=texture(field,(P.xy+P.zy*vec2(1.,0.))*.045).r;
        c*=.93+.34*(a-.5);c=mix(c,c*.70,smoothstep(.60,.68,a)*.55);c*=mix(.80,1.,smoothstep(0.,2.2,P.y));
    }
    if(k==126){                                                               // roof tiles: q.x along the eaves, q.y down the slope
        vec2 t=vec2(q.x*2.3,q.y*2.6);t.x+=.5*mod(floor(t.y),2.);
        vec2 f=fract(t);float id=hash(floor(t)+3.7);
        c*=.76+.42*id;c*=.62+.45*smoothstep(.0,.25,f.y);c*=mix(1.,.55,smoothstep(.44,.5,abs(f.x-.5)));
    }
    if(k==127){                                                               // stone blocks
        vec3 b=abs(n);vec2 t=(b.y>.7?P.xz:b.x>b.z?P.zy:P.xy)*vec2(.62,1.25);t.x+=.5*mod(floor(t.y),2.);
        vec2 f=abs(fract(t)-.5);float id=hash(floor(t)+1.3);
        c*=.86+.24*id;c=mix(c,c*.52,smoothstep(.455,.485,max(f.x*1.0,f.y*.98)));
    }
    if(k==128){                                                               // the square: cobbles and mud
        vec2 t=P.xz*2.5;t.x+=.5*mod(floor(t.y),2.)+.16*sin(t.y*3.);
        vec2 f=fract(t)-.5;float id=hash(floor(t)),r=length(f*vec2(1.,1.12)+.10*(id-.5)),mud=smoothstep(.50,.62,texture(field,P.xz*.021).r+.18*(length(P.xz)<5.?1.:0.));
        c*=.84+.30*id;c=mix(c,c*.46,smoothstep(.37,.45,r)*smoothstep(95.,30.,dist));c*=1.+.20*(.35-r);
        c=mix(c,vec3(.23,.17,.13)*(1.+.7*grit),mud*.85);
        float pool=wet*smoothstep(.47,.56,texture(field,P.xz*.034+.3).g);
        if(pool>0.){vec3 r_=reflect(-V,normalize(n+.05*vec3(noise(P.xz*.7+tm*.31)-.5,0.,noise(P.zx*.7-tm*.27)-.5)));c=mix(c,heaven(vec3(r_.x,abs(r_.y),r_.z))*.75,pool*.7);ink_=1.-pool;}
        q=P;
    }
    if(k==129){                                                               // straw and thatch
        float s=sin(q.x*61.+13.*sin(q.y*7.+q.z*5.))*sin(q.y*23.+q.z*47.);
        c*=.80+.42*s;
    }
    if(k==133){                                                               // asphalt with fresh white bays
        c*=.94+.55*grit;
        vec2 b=vec2(P.x-lampAt[15].x,P.z-lampAt[15].z);                       // lampAt[15] holds the car park's origin
        float x=abs(fract(b.x/6.2+.5)-.5)*6.2,z=abs(b.y);
        float l=step(x,.085)*step(z,11.4)*step(1.4,z);l=max(l,step(abs(z-1.4),.085)*step(abs(b.x),40.));
        c=mix(c,vec3(.88,.88,.85),l*(.86+.5*grit));ink_=0.;q=P;gloss=0.;
    }
    if(k==135){c=texture(pages,vec3(Q.x,1.-Q.y,floor(Q.z+.5))).rgb;ink_=0.;q=P;}
    if(k==136){                                                               // hills: tufts of grass drawn as strokes
        float a=texture(field,P.xz*.019).r;
        c*=.82+.50*(a-.3);float s=sin(P.x*3.1+4.*sin(P.z*1.3))*sin(P.z*4.3+P.x);c=mix(c,c*.62,smoothstep(.55,.8,s)*smoothstep(70.,14.,dist));
        q=P;
    }
    if(k==134||k==132){                                                       // car body, car glass: a clean modern gloss
        vec3 r=reflect(-V,n);float s=smoothstep(-.02,.03,r.y);
        c=mix(c*.80,c*1.06+(k==134?.34:.13),s);ink_=0.;gloss=.35;
    }
    if(k==164){                                                               // flood water
        vec2 p=P.xz;float w1=noise(p*.030+vec2(tm*.018,tm*.007)),w2=noise(p*.085-vec2(tm*.026,-tm*.012)),w3=noise(p*.24+vec2(-tm*.04,tm*.05));
        vec3 m=normalize(vec3((w1-.5)*.9+(w2-.5)*.8+(w3-.5)*.5,2.1,(w2-.5)*.9+(w1-.5)*.6-(w3-.5)*.5)*vec3(1.+2.*bolt+wet*1.6,1.,1.+wet*1.6));
        vec3 r=reflect(-V,m);r.y=abs(r.y)+.02;
        float f=pow(1.-sat(dot(m,V)),3.);
        vec3 s=heaven(normalize(r));
        c=mix(c*(lum(ambUp)*1.5+.10),s,.30+.62*f);
        float crest=smoothstep(.60,.66,w2*.55+w3*.45),rule=ruled(P.x*.35+P.z*.93+1.6*w1,dist,.42);
        c=mix(c,skyLow*.9+.18,crest*(.25+.5*wet));c=mix(c,c*.58,rule*.6*smoothstep(170.,25.,dist)*(1.-f*.4));
        c=mix(c,air_(-V),1.-exp(-haze*dist));
        return vec4(c,dist);
    }
    c*=mix(1.,.72,wet*(k==132||k==134?0.:1.));gloss=mix(gloss,max(gloss,.42),wet);
    vec3 o=lit(c,n,V,dist,sh,q,gloss,ink_);
    // people stand on the ground
    if((k==128||k==136||k==133||k==124)&&n.y>.6&&dist<90.){
        float occ=0.;
        for(int i=0;i<count;i++){vec3 a=pads[2*i],d=pads[2*i+1]-a,e=P-a;if(dot(e,e)>5.)continue;e-=d*sat(dot(e,d)/max(.001,dot(d,d)));float r=dot(e,e)+2.*sq(e.y);occ=max(occ,.55*exp(-r*30.)+.30*exp(-r*6.));}
        o*=1.-occ;
    }
    o=mix(o,air_(-V),1.-exp(-haze*max(0.,dist-7.)));
    return vec4(o,dist);
}
