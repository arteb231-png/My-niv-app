uniform vec3 lampP[12];
uniform vec3 lampC[12];
uniform float alarm;
uniform vec4 spill0;
void deform(inout vec3 P,inout vec3 N){}
vec3 lamps(vec3 P,vec3 n){
    vec3 s=vec3(.085,.10,.155)*(.6+.4*n.y)+vec3(.13,.17,.27)*sat(dot(n,light));
    for(int i=0;i<12;i++){
        vec3 d=lampP[i]-P;
        float r=dot(d,d);
        s+=lampC[i]*(.22+.78*sat(dot(n,d)*inversesqrt(r+.01)))/(1.+.16*r)*exp(-.0035*r);
    }
    return s;
}
vec3 neon(int k){
    if(k==90)return vec3(.10,1.15,1.35);
    if(k==91)return vec3(1.22,.10,.62);
    if(k==92)return vec3(.18,1.35,.42);
    if(k==93)return vec3(1.18,1.2,1.25);
    if(k==94)return vec3(1.24,.055,.045);
    return vec3(1.22,.66,.15);
}
void paint(inout vec3 col,int k,vec3 P,vec3 n,float nl,float a,float grit){
    // Night tint is applied after this hook, so finished colours are divided by it here.
    vec3 E=mix(vec3(1.),vec3(.249,.363,.647),storm);
    float dist=length(eye-P);
    if(k==20){
        vec2 q=P.xz*vec2(1.55,2.3);
        q.x+=.5*mod(floor(q.y),2.)+.35*noise(P.xz*.05);
        vec2 id=floor(q),f=abs(fract(q)-.5);
        float h=hash(id);
        float edge=smoothstep(.40,.5,max(f.x,f.y));
        float fade=1.-smoothstep(18.,55.,dist);
        vec3 N=normalize(vec3((h-.5)*.34*fade+.5*grit,1.,(fract(h*7.7)-.5)*.34*fade+.4*grit));
        vec3 stone=mix(vec3(.19,.185,.21),vec3(.36,.34,.36),h*.8+.3*a)*(1.-.62*edge*fade);
        vec3 V=normalize(eye-P),R=reflect(-V,N);
        float wet=smoothstep(.42,.60,a+.18*(1.-edge)-.06);
        vec3 c=stone*lamps(P,N)*1.25;
        for(int i=0;i<12;i++){
            vec3 d=normalize(lampP[i]-P);
            float s=sat(dot(R,d));
            c+=lampC[i]*(.10*pow(s,9.)+.55*pow(s,60.))*(.25+.75*wet)*exp(-.004*dot(lampP[i]-P,lampP[i]-P));
        }
        c+=vec3(.05,.07,.12)*wet*pow(1.-sat(dot(N,V)),3.);
        col=c/E;
    }
    if(k>=90&&k<=95)col=neon(k)*exp(.0105*dist)/E*1.05;
    if(k==110)col=vec3(1.16,.70,.27)*(.62+.38*a+.25*sin(P.y*2.1+P.x+P.z))*exp(.006*dist)/E;
    if(k==103)col=vec3(.012,.017,.030)*(1.+.45*sin(P.y*70.))/E;
    if(k>=96&&k!=103&&k!=110){
        vec3 b=vec3(.05,.052,.065);
        float gloss=0.;
        if(k==96){b=vec3(.030,.034,.048);gloss=.8;}
        if(k==97){b=vec3(.13,.135,.155);gloss=.5;}
        if(k==98){b=vec3(.46,.48,.53);gloss=1.;}
        if(k==99){
            vec2 q=vec2(P.x+P.z,P.y)*vec2(.62,1.25);q.x+=.5*mod(floor(q.y),2.);
            vec2 f=abs(fract(q)-.5);
            b=mix(vec3(.24,.235,.26),vec3(.42,.40,.40),hash(floor(q)))*(1.-.5*smoothstep(.43,.5,max(f.x,f.y)))+.05*grit;
        }
        if(k==100)b=vec3(.50,.44,.36)*(.72+.5*a)+.05*grit;
        if(k==101)b=mix(vec3(.13,.14,.18),vec3(.22,.215,.26),.5+.5*sin(P.y*13.))*(.8+.4*a);
        if(k==102)b=vec3(.165,.112,.085)*(.8+.35*sin(41.*(P.y+.2*P.x+.2*P.z)));
        if(k==104)b=vec3(.40,.035,.05)*(.85+.3*a);
        if(k==105){b=vec3(.03,.36,.35);gloss=.7;}
        if(k==106)b=vec3(.27,.20,.15)*(.55+.65*noise(vec2(P.x*3.+P.z*17.,P.y*15.+P.z*2.))+.18*sin(31.*P.y+5.*a));
        if(k==107){b=vec3(.035,.034,.042);gloss=.2;}
        if(k==108)b=vec3(.44,.33,.20)*(.8+.35*a);
        if(k==109){b=vec3(.10,.13,.24);gloss=.4;}
        vec3 q=lamps(P,n);
        if(k==98||k==97)q=mix(q,vec3(dot(q,vec3(.3,.45,.25))),.9)+vec3(.04,.075,.14);
        vec3 c=b*q*1.7;
        if(gloss>0.){
            vec3 R=reflect(-normalize(eye-P),n);
            for(int i=0;i<12;i++)c+=gloss*lampC[i]*.5*pow(sat(dot(R,normalize(lampP[i]-P))),26.)*exp(-.006*dot(lampP[i]-P,lampP[i]-P));
            c+=gloss*vec3(.10,.13,.20)*pow(1.-sat(dot(n,normalize(eye-P))),3.);
        }
        col=c/E;
    }
    // Рушій додає теплий відблиск на все підряд; сталь, скло й екрани лишаються холодними.
    if(k>=90)col-=vec3(2.61,1.22,.243)*spill0.w*exp(-length(P-spill0.xyz)*.174)*(.79+.61*sat(dot(n,normalize(spill0.xyz-P))))/E;
    col+=alarm*vec3(.55,.0,.0)*.12/E*(k<90||k>95?1.:0.);
}
