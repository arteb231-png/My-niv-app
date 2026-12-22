// Sets sit 300 units apart on X: 0 town, 1 dig, 2 bunker, 3 ashes, 4 dinosaurs.
uniform float heat;
uniform float rock;
int area(vec3 p){return p.y>300.?9:int(floor((p.x+150.)/300.));}
float rbox(vec2 p,vec2 c,vec2 h,float r){vec2 d=abs(p-c)-h+r;return length(max(d,0.))+min(max(d.x,d.y),0.)-r;}
float capsule(vec2 p,vec2 a,vec2 b,float r){vec2 d=b-a;return length(p-a-d*sat(dot(p-a,d)/dot(d,d)))-r;}
float hollow(vec3 P){
    int s=area(P);
    vec2 p=vec2(P.x-300.*float(s),P.y);
    float w=.09*sin(p.y*2.3+p.x)+.06*sin(p.x*3.1-p.y*1.7);
    if(s==1)return rbox(p,vec2(0.,-3.6),vec2(1.55,5.5),.5)+w;
    if(s==2)return min(min(rbox(p,vec2(0.,-6.6),vec2(3.9,2.6),.6),rbox(p,vec2(-2.4,-1.5),vec2(.95,3.4),.2)),
                       min(rbox(p,vec2(11.,-6.6),vec2(3.9,2.6),.6),rbox(p,vec2(11.,-1.5),vec2(1.5,3.4),.2)))+.5*w;
    if(s==4){
        vec2 q=(p-vec2(0.,-5.2))/vec2(3.3,1.9);
        return min((length(q)-1.)*1.9,capsule(p,vec2(-2.3,-4.4),vec2(-5.4,.6),.62))+w;
    }
    return 1.;
}
void deform(inout vec3 p,inout vec3 n){}
vec3 swatch(int k){
    if(k==80)return vec3(.13,.47,.24); if(k==81)return vec3(.37,.72,.24); if(k==82)return vec3(.40,.23,.16);
    if(k==83)return vec3(1.,.88,.67);  if(k==84)return vec3(.97,.56,.50); if(k==85)return vec3(.42,.68,.88);
    if(k==86)return vec3(.88,.24,.19); if(k==87)return vec3(.12,.49,.55); if(k==88)return vec3(1.,.74,.08);
    if(k==89)return vec3(.56,.62,.71); if(k==90)return vec3(.13,.10,.18); if(k==91)return vec3(.68,.41,.22);
    if(k==92)return vec3(.47,.27,.17); if(k==93)return vec3(.30,.17,.15); if(k==98)return vec3(1.,.70,.14);
    if(k==100)return vec3(.40,.37,.42);if(k==101)return vec3(.15,.12,.16);if(k==102)return vec3(.86,.62,.33);
    if(k==103)return vec3(.42,.92,.18);if(k==104)return vec3(.30,.66,.42);if(k==105)return vec3(.93,.88,.60);
    if(k==106)return vec3(.66,.41,.25);if(k==107)return vec3(1.,.83,.62); if(k==108)return vec3(1.,.97,.92);
    if(k==109)return vec3(.92,.15,.18);if(k==110)return vec3(.18,.44,.86);if(k==113)return vec3(.98,.50,.62);
    if(k==114)return vec3(.52,.38,.74);if(k==116)return vec3(.60,.59,.63);if(k==117)return vec3(.48,.28,.16);
    return vec3(.8);
}
vec3 fire(vec3 P){
    float f=noise(P.xy*.021+vec2(.13*tm,-.31*tm))*.6+noise(P.zy*.047+vec2(0.,-.5*tm))*.4;
    return mix(vec3(1.35,.24,.05),vec3(2.1,1.42,.38),smoothstep(.38,.66,f));
}
vec3 soil(vec3 P,float grit,float pebbles){
    vec2 p=P.xy;
    float y=p.y+.38*sin(p.x*.55)+.22*sin(p.x*1.31+1.)+.5*(noise(p*.02)-.5);
    vec3 c=vec3(.50,.29,.17);
    if(y<-1.1)c=vec3(.62,.36,.20);
    if(y<-3.4)c=vec3(.54,.27,.20);
    if(y<-6.4)c=vec3(.42,.22,.23);
    if(y<-10.2)c=vec3(.33,.20,.27);
    if(y<-14.5)c=vec3(.25,.18,.28);
    c*=.90+.22*smoothstep(.0,.18,abs(fract(y*.62)-.5));
    vec2 g=p*.92;vec2 id=floor(g);
    float r=hash(id+7.);
    if(r>.60&&pebbles>.5){
        vec2 o=vec2(hash(id+3.),hash(id+11.))*.5+.25;
        vec2 d=(fract(g)-o)*vec2(1.,1.35);
        float l=length(d)+.03*sin(atan(d.y,d.x)*3.+r*40.),s=.09+.12*fract(r*17.);
        if(l<s+.045)c=mix(c,ink,.75);
        if(l<s)c=mix(vec3(.50,.45,.50),vec3(.83,.74,.68),smoothstep(-.12,.12,d.y-d.x));
    }
    int s=area(P);
    if(s==4&&p.y<-9.){ // fossils-to-be stay plain
        c*=.96;
    }
    return c+.07*grit;
}
void paint(inout vec3 col,int k,vec3 P,vec3 n,float nl,float a,float grit){
    int s=area(P);
    vec3 night=mix(vec3(1.),vec3(.249,.363,.647),storm);
    if(k==20){
        float w=sat((col.r-.36)/.70);
        float f=noise(P.xz*.013)*.7+noise(P.xz*.06)*.3;
        vec3 b=mix(vec3(.23,.55,.21),vec3(.55,.80,.24),smoothstep(.38,.62,f));
        if(s==0){
            float road=smoothstep(2.4,1.9,abs(P.x-15.-.05*(P.z+16.)*0.-(P.z<-9.?0.:(P.z+9.)*-.55)))*smoothstep(-15.,-12.,P.z);
            b=mix(b,vec3(.93,.77,.52),road);
        }
        if(s==4)b=mix(vec3(.35,.50,.18),vec3(.72,.74,.26),smoothstep(.38,.62,f));
        if(s==2||s==3){
            b=mix(vec3(.25,.23,.29),vec3(.47,.44,.49),smoothstep(.36,.64,f));
        }
        col=mix(b*vec3(.40,.47,.80),b*vec3(1.24,1.12,.94),w)+.03*grit;
        if(s==2||s==3){
            float e=noise(P.xz*.045+.02*tm);
            col+=heat*vec3(1.9,.5,.08)*smoothstep(.56,.66,e);
        }
        return;
    }
    if(k<80){ // people under the ground are lit by lamps, not by the moon
        if(P.y<-2.5&&P.y>-40.&&k!=3)col*=vec3(1.10,1.0,.88)/mix(vec3(1.),night,.92);
        return;
    }
    if(k==120){ // deep space
        vec2 q=(P.xy-vec2(0.,600.))*.012;
        float f=noise(q*1.6+3.)*.6+noise(q*4.+9.)*.4;
        col=mix(vec3(.035,.045,.16),vec3(.20,.10,.36),smoothstep(.35,.75,f));
        col=mix(col,vec3(.10,.28,.50),.6*smoothstep(.55,.8,noise(q*2.3+20.)));
        col/=night;
        return;
    }
    vec3 L=clamp((col-.067*grit)/ink,0.,1.5);
    vec3 b=swatch(k);
    if(k==94||k==95||k==96){
        b=k==94?vec3(.95,.72,.55):k==95?vec3(.55,.66,.85):vec3(.80,.60,.78);
        vec2 q=vec2(abs(n.x)>.5?P.z:P.x,P.y)*vec2(.95,.72);
        vec2 f=abs(fract(q)-.5);
        if(abs(n.y)<.5&&f.x<.30&&f.y<.31){
            float r=hash(floor(q)+floor(P.x*.1));
            b=r>.55?vec3(1.12,.86,.40):vec3(.20,.29,.50);
            if(r>.55)L=max(L,vec3(.95));
        }
    }
    if(k==97){
        vec2 q=vec2(atan(P.x-15.,P.z+16.)*6.,P.y*.55);
        vec2 f=abs(fract(q)-.5);
        b=mix(vec3(.20,.55,.80),vec3(.62,.93,1.),smoothstep(-.2,.9,sin(P.y*.16+P.x*.5+P.z*.3)));
        b+=.25*smoothstep(.92,1.,sin(P.y*.35-P.x*.9));
        if(f.x>.44||f.y>.44)b=vec3(.96,.93,.86);
        L=max(L,vec3(.72));
        if(storm>.5&&hash(floor(q))>.5)L=vec3(1.6);
    }
    if(k==99||k==118){
        float h=hollow(P);
        if(k==99&&h<0.){col=vec3(-99.);return;}
        if(k==118&&(h<-.2||P.y>.02)){col=vec3(-99.);return;}
        b=soil(P,grit,k==99?1.:0.);
        if(k==99){
            b*=1.-.45*smoothstep(.55,.0,h);
            if(h<.085)b=ink*.6;
            L=mix(vec3(.93,.90,.98),vec3(1.06,1.02,.96),sat(1.+P.y*.05));
            L/=mix(vec3(1.),night,.72);
        }else L=vec3(.55,.48,.52);
        float d=-P.y;
        vec3 th=mix(mix(vec3(1.7,.32,.07),vec3(.95,.45,.16),smoothstep(0.,2.6,d)),vec3(.22,.50,.86),smoothstep(2.2,5.2,d));
        b=mix(b,th*(.55+.9*dot(b,vec3(.6))),heat*.72);
    }
    if(k==119){
        vec2 p=vec2(P.x-300.*float(s),P.y);
        b=vec3(.27,.15,.14)*(1.+.25*sin(p.y*5.+sin(p.x*3.)));
        L=vec3(.75,.7,.78);
        if(s==2&&p.y<-3.9&&abs(p.x)<4.2){
            float pl=abs(fract(p.x*1.25)-.5);
            b=mix(vec3(.80,.50,.27),vec3(.90,.62,.34),hash(floor(vec2(p.x*1.25,2.))));
            b*=pl>.46?.55:1.;
            if(p.y<-8.)b=mix(b,vec3(.17,.46,.50),1.)*(pl>.46?.8:1.);
            if(abs(p.y+8.)<.05)b=ink;
        }
        if(s==2&&p.y<-3.9&&p.x>6.8){
            vec2 q=vec2(p.x*.8,p.y*1.4);q.x+=.5*mod(floor(q.y),2.);
            vec2 f=abs(fract(q)-.5);
            b=mix(vec3(.50,.50,.60),vec3(.62,.60,.68),hash(floor(q)));
            if(max(f.x,f.y)>.455)b*=.62;
        }
        b+=.05*grit;
    }
    if(k==111){
        float f=noise((P.xy*.035+P.zz*.021)*rock);
        float f2=noise(P.yz*.09*rock);
        b=mix(vec3(.27,.19,.23),vec3(.52,.38,.36),f2);
        L=max(L*1.1,vec3(.55));
        float crack=smoothstep(.045,.0,abs(f-.5));
        col=b*L+crack*vec3(2.2,.72,.12);
        col/=mix(vec3(1.),night,.8);
        return;
    }
    if(k==112){
        vec3 q=normalize(P-vec3(9.,574.,-46.));
        float f=noise(q.xy*.11+.31)*.6+noise(q.yz*.23)*.4;
        b=mix(vec3(.09,.42,.86),vec3(.22,.66,.95),smoothstep(.3,.5,f));
        if(f>.53)b=mix(vec3(.30,.70,.30),vec3(.75,.74,.38),smoothstep(.55,.66,f));
        if(noise(q.xy*.2+.7+tm*.002)>.60)b=vec3(1.05);
        col=b*(.35+.95*sat(nl*.7+.45))/mix(vec3(1.),night,.75);
        return;
    }
    if(k>=140){
        vec3 e=vec3(2.,1.35,.62);
        if(k==141)e=fire(P);
        if(k==142)e=vec3(1.9,.27,.10);
        if(k==143)e=vec3(2.3,1.55,.72);
        if(k==144)e=vec3(.35,1.05,1.6);
        if(k==145)e=vec3(1.5);
        if(k==146)e=vec3(1.5,.42,.10);
        if(k==147)e=vec3(1.75,.80,.34);
        col=e/night;
        return;
    }
    col=b*L+.035*grit;
    // Warm lamps under the ground, uncorrected by the night grade.
    vec3 warm=vec3(0.);
    if(s==2){
        vec3 d=P-vec3(600.6,-4.9,.4);warm+=vec3(1.05,.72,.40)*exp(-.055*dot(d,d));
        d=P-vec3(611.,-5.,.6);warm+=vec3(.72,.80,.92)*exp(-.06*dot(d,d));
    }
    if(s==1){vec3 d=P-vec3(300.,-6.,1.2);warm+=vec3(.95,.62,.30)*exp(-.12*dot(d,d));}
    if(s==4){vec3 d=P-vec3(1200.3,-4.6,.8);warm+=vec3(1.35,.92,.52)*exp(-.075*dot(d,d));}
    if(k!=99)col+=b*warm/night;
    if(s==0&&storm>.5)col/=mix(vec3(1.),night,.5);
}
