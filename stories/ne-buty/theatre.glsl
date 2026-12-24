uniform vec3 lampP[12];
uniform vec3 lampC[12];
uniform float stir;      // як сильно хвилюється натовп
uniform float cold;      // 0 весілля, 1 ліхтарики згасли
uniform vec4 loom;       // тінь ведмедя: центр xy, розмір, сила
uniform float flicker;
uniform vec4 spill0;    // точка й сила теплого відблиску рушія: на декораціях він зайвий, у них своє світло
int zone(vec3 p){return p.z<-9.12&&p.y>1.6&&abs(p.x)<5.7&&p.z>-17.?1:(p.y<1.55&&p.z<-.1&&abs(p.x)<5.6)||p.y<-.05?2:0;}
void deform(inout vec3 P,inout vec3 N){
    // Яма гойдається плавною хвилею: земля й стіни стоять, голови рухаються найбільше.
    float r=length(P.xz-vec2(0.,3.));
    if(P.z>.6&&r<10.4&&P.y>.35&&P.y<6.){
        float h=min(1.,(P.y-.35)/3.)*(1.-smoothstep(9.9,10.4,r))*smoothstep(.6,1.6,P.z);
        P.x+=h*stir*.10*sin(tm*2.3+P.x*1.1+P.z*.7);
        P.z+=h*stir*.07*sin(tm*3.1+P.x*.8-P.z*1.3);
        P.y+=h*stir*.10*abs(sin(tm*5.2+P.x*.9+P.z*1.7));
    }
}
vec3 lamps(vec3 P,vec3 n){
    int z=zone(P);
    vec3 s=z==0?vec3(.075,.092,.150)*(.62+.38*n.y)+vec3(.15,.20,.32)*sat(dot(n,light)):z==1?vec3(.050,.050,.075)*(.7+.3*n.y):vec3(.100,.088,.100);
    if(z==0)s*=1.-.42*smoothstep(10.8,12.5,length(P.xz-vec2(0.,3.)))*step(length(P.xz-vec2(0.,3.)),15.);
    for(int i=0;i<12;i++){
        vec3 d=lampP[i]-P;
        float r=dot(d,d);
        float same=zone(lampP[i])==z?1.:.10;
        s+=same*lampC[i]*(.20+.80*sat(dot(n,d)*inversesqrt(r+.01)))/(1.+.15*r)*exp(-.0032*r);
    }
    if(loom.w>0.&&P.z>-11.&&P.z<-8.6&&z==1){
        vec2 q=(P.xy-loom.xy)/loom.z;
        float f=min(length((q-vec2(0.,.15))*vec2(1.,1.05))-.50,length((q-vec2(0.,-.75))*vec2(.85,.6))-.60);
        for(int e=-1;e<=1;e+=2)f=min(f,length(q-vec2(.36*float(e),.60))-.17);
        s*=1.-loom.w*.90*(1.-smoothstep(-.03,.09,f));
    }
    return s;
}
bool hole(int k,vec3 Q,float v){
    if(k!=96||v<.5)return false;
    // Очниці, ніс і проломлена потилиця черепа. Q тут на одиничній сфері.
    vec2 e=(vec2(abs(Q.x)-.40,Q.y+.02))/vec2(.265,.27);
    vec2 o=Q.xy-vec2(0.,-.42);
    float g=atan(Q.y,Q.x+1e-5),jag=.50+.03*sin(g*5.+1.)+.022*sin(g*11.+2.);
    if(Q.z>0.)return dot(e,e)<1.||(abs(o.x)<.13*(1.-(o.y+.14)/.34)&&o.y>-.14&&o.y<.2);
    return length(Q.xy)<jag;
}
void colour(inout vec3 col,int k,vec3 P,vec3 n,float nl,float a,float grit,vec3 Q,float v){
    // Нічний тон рушій накладає після цього гака, тому готові кольори тут на нього поділено.
    vec3 E=mix(vec3(1.),vec3(.249,.363,.647),storm);
    float dist=length(eye-P);
    vec3 V=normalize(eye-P);
    if(k==20){
        vec3 b=mix(vec3(.155,.125,.10),vec3(.25,.205,.16),sat(a*1.2+grit*1.4));
        float straw=smoothstep(.62,.8,noise(P.xz*.9+vec2(0.,P.x*.3)));
        b=mix(b,vec3(.33,.27,.16),straw*.45);
        col=b*lamps(P,n)*1.9/E;
        return;
    }
    if(k==44){
        // Дошки: шви, цвяхи, сліди підошов.
        float w=P.y>3.?.34:.52;
        float id=floor(P.x/w),f=fract(P.x/w);
        float h=hash(vec2(id,floor((P.z+id*1.7)/3.4)));
        float seam=smoothstep(.055,.0,min(f,1.-f))+.8*smoothstep(.018,.0,abs(fract((P.z+id*1.7)/3.4)-.5)-.488+.018);
        float fade=1.-smoothstep(9.,26.,dist);
        float g=sin(P.x*61.+7.*noise(vec2(P.x*2.,P.z*.25)))*.5+.5;
        vec3 b=mix(vec3(.25,.165,.105),vec3(.40,.275,.175),h*.75+.25*a)*(.86+.20*g*fade)*(1.-.75*sat(seam)*fade);
        vec3 l=lamps(P,n);
        vec3 c=b*l*1.85;
        vec3 R=reflect(-V,n);
        for(int i=0;i<12;i++)if(zone(lampP[i])==zone(P+vec3(0.,.1,0.)))c+=lampC[i]*b*1.1*pow(sat(dot(R,normalize(lampP[i]-P))),14.)*exp(-.006*dot(lampP[i]-P,lampP[i]-P));
        col=c/E;
        return;
    }
    if(k==95){col=vec3(1.45,.92,.38)*flicker*exp(.0105*dist)/E;return;}
    if(k==94){col=vec3(1.5,.62,.10)*exp(.0105*dist)/E;return;}
    if(k==93){col=vec3(.24,.33,.52)*(.8+.4*a)/E;return;}
    if(k==110){
        vec3 lit=vec3(1.42,.80,.30)*(.72+.32*abs(Q.y)+.12*sin(Q.y*44.))*flicker*exp(.006*dist);
        vec3 dead=vec3(.30,.26,.23)*lamps(P,n)*1.5;
        col=mix(dead,lit,v)/E;return;
    }
    if(k<89||k>109)return;
    vec3 b=vec3(.2);
    float gloss=0.,pw=26.;
    bool back=dot(n,V)<0.;
    if(k==89)b=vec3(.20,.27,.13);
    if(k==90){b=vec3(.06,.09,.13);gloss=.6;n=normalize(n+vec3(.25*(noise(P.xz*.05+tm*.01)-.5),0.,.25*(noise(P.zx*.06)-.5)));}
    if(k==91)b=vec3(.42,.11,.12);
    if(k==92){b=vec3(.46,.045,.035);gloss=.9;pw=40.;}
    if(k==96){
        b=vec3(.70,.63,.49)*(.80+.34*a)+.05*grit;
        if(v>1.5||back)b=vec3(.085,.060,.050);
        else{
            float suture=smoothstep(.03,.0,abs(Q.x+.05*sin(Q.z*38.))-.004)*step(.5,v)*step(.45,Q.y);
            b*=1.-.55*suture;
        }
        gloss=.15;
    }
    if(k==97){b=vec3(.115,.115,.13);gloss=.5;}
    if(k==98){b=vec3(.42,.45,.50);gloss=1.;}
    if(k==99)b=mix(vec3(.33,.19,.16),vec3(.52,.43,.38),smoothstep(.35,.65,noise(P.xy*.35+P.z*.2)))*(.9+.2*a);
    if(k==100)b=mix(vec3(.40,.35,.28),vec3(.56,.50,.41),a)*(.88+.24*noise(P.xy*.7+P.zz*.6))+.05*grit;
    if(k==101)b=(v>1.5?vec3(.10,.095,.085):vec3(.30,.245,.16))*(.70+.40*a+.24*sin(P.y*23.+3.*noise(P.xz*.6)));
    if(k==102)b=vec3(.165,.108,.075)*(.82+.30*sin(37.*(P.y*.6+.3*P.x+.3*P.z)+4.*a));
    if(k==103){
        b=vec3(.80,.72,.56)*(.92+.14*noise(P.xz*2.+P.yy));
        if(v>.5&&abs(Q.x)<.42&&abs(Q.y)<.45){
            // Рядки репліки: суцільні «слова» різної довжини.
            float row=floor((Q.y+.45)*13.),f=fract((Q.y+.45)*13.);
            float word=step(.22,hash(vec2(floor(Q.x*17.+row*3.),row+v)));
            float end=step(Q.x,.42-.5*hash(vec2(row,v*7.)));
            b=mix(b,vec3(.12,.08,.07),.85*word*end*smoothstep(.30,.38,f)*(1.-smoothstep(.58,.66,f)));
        }
    }
    if(k==104)b=vec3(.42,.045,.055)*(.75+.35*a);
    if(k==105){
        // Хутро: темне, пасмами, з холодним краєм.
        float q=noise(vec2(P.x*4.+P.z*3.,P.y*2.2))+.5*noise(vec2(P.x*11.-P.z*9.,P.y*5.));
        b=vec3(.135,.098,.080)*(.45+1.1*q);
        n=normalize(n+.55*vec3(q-.75,.2,noise(P.yz*7.)-.5));
    }
    if(k==106)b=vec3(.29,.195,.125)*(.55+.62*noise(vec2(P.x*3.+P.z*17.,P.y*13.+P.z*2.))+.18*sin(31.*P.y+5.*a));
    if(k==107){b=vec3(.030,.026,.034);gloss=.12;}
    if(k==108){b=v>.5?vec3(.62,.50,.21):vec3(.46,.36,.20)*(.8+.35*a);gloss=v>.5?.9:0.;}
    if(k==109){
        b=vec3(.055,.085,.20);
        vec2 q=P.xz*.95,f=fract(q)-.5;
        float h=hash(floor(q)),r=length(f-.3*(vec2(h,fract(h*9.))-.5)),g=atan(f.y,f.x);
        if(abs(n.y)>.9&&P.y>8.)b=mix(vec3(.85,.62,.20),b,smoothstep(.0,.03,r-(.12+.07*cos(g*6.))*step(.35,h)));
    }
    vec3 q=lamps(P,back?-n:n);
    if(k==98)q=mix(q,vec3(dot(q,vec3(.3,.45,.25))),.7)+vec3(.04,.07,.12);
    vec3 c=b*q*1.75;
    if(gloss>0.){
        vec3 R=reflect(-V,n);
        for(int i=0;i<12;i++)if(zone(lampP[i])==zone(P))c+=gloss*lampC[i]*.45*pow(sat(dot(R,normalize(lampP[i]-P))),pw)*exp(-.006*dot(lampP[i]-P,lampP[i]-P));
        c+=gloss*vec3(.08,.10,.16)*pow(1.-sat(abs(dot(n,V))),3.);
    }
    if(k==105)c+=vec3(.16,.22,.36)*pow(1.-sat(dot(n,V)),2.2);
    col=c/E;
}
void finishPaint(inout vec3 col,int k,vec3 P,vec3 n,float nl,float a,float grit,vec3 Q,float v){
    colour(col,k,P,n,nl,a,grit,Q,v);
    if(k==20||k==44||(k>=89&&k<=109&&k<93)||k>=96){  // м'яке стискання світел: папір і кістка біля свічок не вигорають
        vec3 E=mix(vec3(1.),vec3(.249,.363,.647),storm),q=col*E;
        float y=max(q.r,max(q.g,q.b));
        if(y>.55&&!(k==110&&v>.5))q*=(.55+.42*(1.-exp(-(y-.55)/.42)))/y;
        col=q/E;
    }
    if(k>=89&&length(P.xz-vec2(0.,3.))>17.){  // з даху місто видно крізь імлу: забираємо дві третини туману рушія
        float d=length(eye-P),g=mix(1.-exp(-mix(.0068,.00153,wide)*max(0.,d-6.)),1.-exp(-.014*d),storm)*.72;
        vec3 hz=mix(air,vec3(.157,.261,.489),storm);
        col=max((col*mix(vec3(1.),vec3(.249,.363,.647),storm)-hz*g*.75)/(1.-g),0.)/mix(vec3(1.),vec3(.249,.363,.647),storm);
    }
    col-=vec3(2.61,1.22,.243)*spill0.w*exp(-length(P-spill0.xyz)*.174)*(.79+.61*sat(dot(n,normalize(spill0.xyz-P))))/mix(vec3(1.),vec3(.249,.363,.647),storm);
}
// Гак рушія не передає Q та v, а вирізати дірку можна лише у фрагментному шейдері, тому paint це макрос на місці виклику.
#define paint(col,k,P,n,nl,a,grit) {if(hole(k,Q,v))discard;finishPaint(col,k,P,n,nl,a,grit,Q,v);}
