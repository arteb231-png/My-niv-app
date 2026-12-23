// The series' own surfaces: flat colours, facades, streets, sea and ice, Moon, Earth, kitchen.
uniform float level;   // height of the sea
uniform float frost;   // 0 summer .. 1 everything under snow and ice
uniform float crack;   // glowing cracks in the Moon
uniform float lamps;   // 1: windows and lamps are lit
uniform float power;   // 1: the Sun burns, 0: it is switched off (and the Moon has nothing to reflect)
vec3 hue(float s){int c=int(s+.5);return vec3(float(c>>16&255),float(c>>8&255),float(c&255))/255.;}
vec3 undim(vec3 c){return c/mix(vec3(1.),vec3(.249,.363,.647),storm);}
float swell(vec2 q){
    float r=length(q);
    return (1.-frost)*(1.-smoothstep(120.,260.,r))*(.20*sin(.55*q.x+1.7*tm)+.16*sin(.62*q.y-.4*q.x+1.3*tm)+.08*sin(1.7*q.y+1.1*q.x+2.3*tm));
}
float seabed(float z){return -1.2*smoothstep(11.,20.,z)-45.*smoothstep(18.,75.,z);}
void deform(inout vec3 p,inout vec3 n){p.y+=500.+level+swell(p.xz);}
float daylight(vec3 p,float nl){
    vec3 q=.5+.5*(solar*vec4(p,1.)).xyz;
    q.z-=.0009;
    float s=1.;
    if(all(lessThan(abs(q.xy-.5),vec2(.495)))){
        s=0.;
        for(int i=0;i<4;i++)s+=.25*texture(shade,q+vec3(vec2(i&1,i>>1)-.5,0.)*.0005);
    }
    vec3 a=.5+.5*(localSun*vec4(p,1.)).xyz;
    a.z-=.0012;
    if(all(lessThan(abs(a.xy-.5),vec2(.49))))s=min(s,texture(actor,a));
    return s*(.08+.92*smoothstep(-.08,.55,nl));
}
vec3 shaded(vec3 c,vec3 p,float nl){return c*mix(vec3(.44,.43,.68),vec3(1.15,1.07,.95),daylight(p,nl));}
float cracks(vec2 uv,float w){
    float a=textureLod(field,uv,0.).g,b=textureLod(field,uv*2.3+.37,0.).g;
    return max(smoothstep(w,0.,abs(a-.5)),.7*smoothstep(w,0.,abs(b-.5)));
}
vec3 rnd3(vec3 c){return fract(sin(vec3(dot(c,vec3(127.1,311.7,74.7)),dot(c,vec3(269.5,183.3,246.1)),dot(c,vec3(113.5,271.9,124.6))))*43758.5453);}
void paint(inout vec3 col,int k,vec3 p,vec3 n,float nl,float a,float grit){
    if(k<81)return;
    vec3 look=normalize(eye-p);
    if(dot(n,look)<0.&&k!=87){n=-n;nl=dot(n,light);}
    float facing=sat(dot(n,look));
    float snow=frost*smoothstep(.35,.6,n.y+.35*(a-.5));
    vec3 white=vec3(.97,1.,1.06);
    if(k==88){  // plain painted things
        vec3 c=hue(grain);
        c*=1.+.10*(a-.5);
        col=shaded(mix(c,white,snow),p,nl);
    }
    if(k==89)col=undim(hue(grain)*1.75);  // glowing things
    if(k==85){  // facade: spot = along, up, building number
        vec3 wall=hue(grain);
        vec2 q=spot.xy/vec2(2.7,4.4),c=floor(q),f=fract(q);
        float seam=smoothstep(.02,.008,min(f.y,1.-f.y)*1.6);
        wall*=1.-.16*seam;
        wall*=.95+.1*hash(c+spot.z);
        vec2 d=abs(f-vec2(.5,.53))-vec2(.27,.27);
        float w=max(d.x,d.y);
        vec3 body=shaded(wall,p,nl);
        body=mix(body,shaded(vec3(.99,.97,.93),p,nl),smoothstep(.05,.045,w));
        if(w<0.){
            float h=hash(c*1.7+spot.z*7.3);
            vec3 glass=mix(vec3(.16,.34,.55),vec3(.55,.83,1.),sat(f.y*1.1-.1+.25*sin(9.*(f.x+f.y)+6.*h)));
            float on=lamps*step(.36,h);
            vec3 warm=mix(vec3(1.35,.83,.34),vec3(1.5,1.13,.6),fract(h*7.));
            warm*=.75+.35*f.y;
            if(fract(h*13.)>.5)warm*=mix(1.,.62,step(.3,abs(f.x-.5)*2.));
            body=mix(glass*mix(.55,1.05,daylight(p,nl)),undim(warm*1.15),on);
            float bar=min(abs(f.x-.5)*2.7,abs(f.y-.60)*4.4);
            body=mix(body,shaded(vec3(.99,.97,.93),p,nl),smoothstep(.05,.035,bar));
            body=mix(body,white*mix(.6,1.,.5+.5*nl),frost*smoothstep(-.17,-.05,w+.16*(a-.5)));
        }
        float sill=smoothstep(.03,.0,abs(f.y-.235))*step(abs(f.x-.5),.33);
        body=mix(body,white*mix(.6,1.,daylight(p,nl)),frost*sill);
        float wet=p.y-level-swell(p.xz);
        body=mix(body,body*vec3(.55,.7,.85),smoothstep(.9,.3,wet));
        body=mix(body,vec3(1.,1.02,1.04),(1.-frost)*smoothstep(.30,.16,abs(wet-.12-.12*sin(1.7*p.x+2.1*p.z+3.*tm))));
        col=body;
    }
    if(k==86){  // street, promenade, beach, sea floor
        vec3 road=vec3(.33,.34,.43)*(1.+.12*grit);
        float dash=step(abs(p.z),.13)*step(fract(p.x*.16),.55);
        road=mix(road,vec3(.98,.93,.8),max(dash,step(abs(abs(p.z)-3.7),.09)));
        if(abs(p.x+22.)<2.6)road=mix(road,vec3(.98,.95,.9),step(.5,fract(p.z*.62)));
        vec2 tq=vec2(p.x,p.z)*.55;
        vec3 tile=mix(vec3(.90,.72,.55),vec3(.80,.60,.47),mod(floor(tq.x)+floor(tq.y),2.));
        vec3 yard=mix(vec3(.45,.68,.36),vec3(.36,.59,.33),step(.5,a));
        vec3 sand=mix(vec3(1.,.86,.60),vec3(.95,.77,.50),a);
        vec3 c=abs(p.z)<4.2?road:p.z>0.?tile:p.z>-8.?tile:yard;
        c=mix(c,sand,step(11.,p.z));
        c=mix(c,vec3(.86,.70,.55)*.5,.6*step(abs(p.z-11.),.16));
        float ripple=.5+.5*sin(1.3*p.z+3.*a+.5*sin(.5*p.x));
        c=mix(c,mix(vec3(.75,.62,.44),vec3(.86,.72,.5),ripple),smoothstep(-2.,-6.,p.y));
        float land=step(-1.6,p.y);
        col=shaded(mix(c,white,frost*land*smoothstep(.2,.5,.8+.8*(a-.5))),p,nl);
        float d=p.y-level;
        col=mix(col,col*vec3(.35,.62,.85),smoothstep(.3,-.2,d)*(1.-frost*.6));
    }
    if(k==81){  // sea, ice
        if(n.y<0.)n=-n;
        vec3 h=reflect(-look,n);
        float fr=pow(1.-sat(dot(n,look)),3.);
        float wave=p.y-level;
        col=mix(vec3(.03,.27,.52),vec3(.06,.54,.70),sat(.5+1.4*wave+1.8*(textureLod(field,p.xz*.013,0.).g-.5)));
        col=mix(col,vec3(.42,.78,.97),.55*fr);
        col+=(1.-.8*storm)*vec3(1.,.93,.75)*1.1*smoothstep(.93,.985,dot(h,sun))*(1.-smoothstep(60.,170.,length(p.xz)));
        float foam=textureLod(field,p.xz*.05+tm*.004,0.).b;
        col=mix(col,vec3(1.,1.02,1.03),smoothstep(.31,.4,wave+.12*(foam-.5)*2.)*.75);
        float deep=p.y-seabed(p.z);
        if(p.z>8.)col=mix(col,vec3(1.03,1.05,1.06),.85*(1.-smoothstep(0.,1.2,level))*smoothstep(.30,.12,abs(deep-.35-.15*sin(2.*tm+.6*p.x)-.4*(foam-.5))));
        vec3 ice=mix(vec3(.62,.83,.97),vec3(.88,.97,1.04),smoothstep(.42,.6,textureLod(field,p.xz*.02,0.).r));
        ice=mix(ice,vec3(.30,.58,.82),.75*cracks(p.xz*.0042,.018));
        ice=mix(ice,white,smoothstep(.55,.68,textureLod(field,p.xz*.011+.3,0.).r));
        ice*=mix(.72,1.05,daylight(p,dot(n,light)));
        if(eye.y<p.y)ice=mix(vec3(.25,.62,.80),vec3(.55,.92,1.02),a);
        col=mix(col,ice,smoothstep(.1,.8,frost+.5*(a-.5)*step(.01,frost)));
    }
    if(k==82){  // the Earth from space, spot = direction
        vec3 q=spot;
        float c=.5*sin(2.3*q.x+1.1)*cos(2.9*q.z-.4)+.35*sin(4.1*q.z+2.2*q.y)+.25*cos(5.*q.x-3.*q.y)+.16*sin(9.*q.y+4.*q.x);
        float land=smoothstep(.02,.05,c+2.2*smoothstep(.8,.95,abs(q.y)));
        vec3 sea=mix(vec3(.06,.36,.72),vec3(.1,.55,.86),smoothstep(-.4,.05,c));
        vec3 ground=mix(vec3(.32,.66,.28),vec3(.72,.66,.34),smoothstep(.2,.55,c));
        ground=mix(ground,vec3(.98,.98,1.02),smoothstep(.86,.9,abs(q.y)));
        sea=mix(sea,vec3(.66,.86,.98),frost);
        ground=mix(ground,vec3(.95,.98,1.04),frost);
        float lit=.46+.66*smoothstep(-.35,.5,nl)*(1.-.75*storm);
        col=mix(sea,ground,land)*lit;
        col+=vec3(.25,.5,.9)*.55*pow(1.-facing,3.);
        col=undim(col*mix(1.,.8,storm));
    }
    if(k==87){  // the Moon, spot = direction on it
        vec3 q=spot*3.1+7.3,c=floor(q);
        float d1=9.,d2=9.;vec3 id=vec3(0.);
        for(int i=0;i<27;i++){
            vec3 g=c+vec3(i%3-1,(i/3)%3-1,i/9-1);
            float d=length(g+.2+.6*rnd3(g)-q);
            if(d<d1){d2=d1;d1=d;id=g;}else if(d<d2)d2=d;
        }
        float size=.20+.24*rnd3(id).x;
        vec2 uv=vec2(atan(spot.z,spot.x)*.3183,spot.y);
        float patchy=textureLod(field,uv*.25,0.).r;
        vec3 c0=mix(vec3(.98,.90,.68),vec3(.86,.77,.60),smoothstep(.45,.6,patchy));
        c0=mix(c0,vec3(.74,.65,.56),.85*smoothstep(size,size-.05,d1));
        c0=mix(c0,vec3(1.08,1.02,.84),smoothstep(.06,.02,abs(d1-size-.03)));
        c0*=mix(vec3(.55,.52,.80),vec3(1.08),max(smoothstep(.1,.3,storm),smoothstep(-.35,.25,dot(n,light))));
        float gap=smoothstep(.035+.07*crack,.0,d2-d1);
        c0=mix(c0,vec3(1.9,.85,.2),gap*sat(crack*1.6)*step(.02,crack));
        col=undim(c0*mix(vec3(.26,.28,.42),vec3(1.),power));
    }
    if(k==90){  // kitchen floor
        vec2 t=p.xz/17.,f=abs(fract(t)-.5);
        vec3 c=mod(floor(t.x)+floor(t.y),2.)<.5?vec3(.97,.90,.78):vec3(.36,.68,.68);
        c*=1.+.10*(a-.5);
        c=mix(c,vec3(.62,.52,.47),smoothstep(.482,.489,max(f.x,f.y)));
        col=shaded(c,p,nl);
        vec3 h=reflect(-look,n);
        col+=.10*vec3(1.,.93,.8)*smoothstep(.2,.9,dot(h,light));
    }
    if(k==91){  // wood seen from very near
        vec2 q=spot.xz*vec2(.012,.075);
        float g=textureLod(field,q,0.).r,l=sin(60.*g+.35*spot.z);
        vec3 c=mix(vec3(.80,.48,.25),vec3(.93,.64,.36),smoothstep(-.5,.7,l));
        c=mix(c,vec3(.55,.29,.16),.6*smoothstep(.93,1.,l));
        col=shaded(c,p,nl);
    }
    if(k==92){  // wallpaper with small flowers
        vec2 q=spot.xy/13.;
        q.x+=.5*mod(floor(q.y),2.);
        vec2 f=fract(q)-.5;
        float an=atan(f.y,f.x),r=length(f);
        vec3 c=mix(vec3(.99,.86,.66),vec3(.98,.82,.60),step(.5,fract(spot.x/26.)));
        c=mix(c,vec3(.96,.52,.42),smoothstep(.012,-.012,r-.13-.05*cos(5.*an)));
        c=mix(c,vec3(1.,.88,.45),smoothstep(.01,-.01,r-.05));
        col=shaded(c,p,nl);
    }
    if(k==93){  // a drop of water: clear in the middle, bright rim
        float e=pow(1.-facing,2.2);
        vec3 back=mix(vec3(.45,.82,.93),vec3(.16,.55,.80),smoothstep(-.5,.7,n.y));
        col=mix(back,vec3(.93,1.05,1.1),e);
        vec3 h=normalize(light+look);
        col+=1.2*smoothstep(.965,.985,dot(n,h));
        col+=.35*vec3(.7,1.,1.)*smoothstep(.25,.9,dot(-n,light));
    }
    if(k==94){  // coffee
        vec3 h=reflect(-look,n);
        float r=length(spot.xz);
        col=mix(vec3(.24,.115,.06),vec3(.42,.22,.11),smoothstep(.5,1.,r+.12*(a-.5)));
        col=mix(col,vec3(.93,.74,.5),smoothstep(.88,.94,r+.05*sin(9.*atan(spot.z,spot.x)))*.9);
        col+=.55*vec3(1.,.93,.8)*smoothstep(.9,.97,dot(h,light));
        col=shaded(col,p,1.);
    }
    if(k==95){  // the Sun: burning, or off
        vec2 uv=vec2(atan(spot.z,spot.x)*.3183,spot.y);
        float f=textureLod(field,uv*.33+vec2(tm*.006,0.),0.).r+.5*textureLod(field,uv*.9-vec2(0.,tm*.01),0.).g-.25;
        vec3 fire=mix(vec3(1.7,.62,.08),vec3(2.1,1.55,.45),smoothstep(.35,.65,f));
        vec3 cold=mix(vec3(.23,.20,.30),vec3(.36,.31,.42),smoothstep(.35,.65,f));
        cold+=.35*vec3(.5,.6,1.)*pow(1.-facing,2.5);
        col=undim(mix(cold,fire,power));
    }
}
