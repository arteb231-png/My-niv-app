// Ink stickman paint: the face and the clothes of rig/character.js, in the same metres (head radius .2).
uniform sampler2D paint_;
vec4 pal(int i){return texelFetch(paint_,ivec2(i,slot),0);}
vec3 solid(float s){
    int c=int(s+.5);
    return vec3(float(c>>16&255),float(c>>8&255),float(c&255))/255.;
}
float aa;
// Cover c with paint where d<0.
void put(inout vec3 c,vec3 paint,float d){c=mix(c,paint,smoothstep(aa,-aa,d));}
void put(inout vec3 c,vec3 paint,float d,float a){c=mix(c,paint,a*smoothstep(aa,-aa,d));}
float oval(vec2 p,vec2 r){
    float k=length(p/r);
    return (k-1.)*min(r.x,r.y)*max(1.,k/max(.001,length(p/(r*r))*min(r.x,r.y)));
}
float line(vec2 p,vec2 a,vec2 b,float w){return bar(p,a,b)-w;}
float diamond(vec2 p,float s){return (abs(p.x)+abs(p.y)-s)*.707;}
// Height of a quadratic curve with level ends y and control c at x in [-w,w].
float arc(float x,float w,float y,float c){float t=sat(.5+.5*x/w);return y+2.*t*(1.-t)*(c-y);}

void drawEye(inout vec3 c,vec2 p,float side){
    vec3 line_=pal(19).rgb,white=vec3(1.,.98,.94),skin=pal(1).rgb;
    vec4 e0=pal(25),e1=pal(26);
    float style=pal(20).x,shut=pal(29).x;
    vec2 gaze=pal(29).yz;
    float ha=smoothstep(.2,.75,e0.z),w=.027*e0.x,h=.04*e0.y*(1.-.92*shut)*(1.-ha);
    if(ha>.01){
        float y=arc(p.x,1.1*w,-.006,.042);
        put(c,line_,max(abs(p.y-y)*.8-.006,abs(p.x)-1.1*w),ha);
    }
    if(ha>.97)return;
    if(h<.006){
        put(c,line_,max(abs(p.y-arc(p.x,w,-.004,-.012))-.0048,abs(p.x)-w),1.-ha);
        return;
    }
    vec3 under=c;
    float pu=smoothstep(.2,.8,e0.w);
    if(pu>.01){
        put(c,line_,oval(p,vec2(w*1.15,h)+.004),min(1.,pu*1.6));
        put(c,white,oval(p,vec2(w*1.15,h)-.003),min(1.,pu*1.6));
    }
    float k=1.-.58*pu;
    vec2 r=vec2(w,h)*k,q=p-gaze*mix(vec2(.013,.011),vec2(w,h)*.45,pu);
    bool look=length(gaze)>.06&&pu<.5&&(style==0.||style==2.);
    if(style==1.){
        r=vec2(r.x*.66,min(r.y,r.x*.85));
        put(c,line_,oval(q,r));put(c,white,length(q-vec2(.33,.4)*r)-.24*r.x);
    }else if(style==3.){
        put(c,line_,oval(q,r*vec2(1.08,.9)));
        put(c,white,length(q-vec2(.35,.3)*r)-.42*r.x);put(c,white,length(q+vec2(.42,.38)*r)-.18*r.x);
    }else if(look){
        float s=oval(q,r*vec2(1.12,1.04));
        put(c,line_,s-.0045);
        vec3 ball=white;vec2 g=q-gaze*r*vec2(.38,.34);
        put(ball,line_,oval(g,r*.77));put(ball,white,oval(g-r*vec2(.24,.26),r*vec2(.24,.18)));
        put(c,ball,s);
    }else{
        put(c,line_,oval(q,r));
        put(c,white,oval(q-r*vec2(.35,.38),r*vec2(.34,.24)),1.-pu);
        put(c,white,length(q+r*vec2(.35,.4))-.14*r.x,1.-pu);
    }
    if(style==2.&&pu<.5){
        put(c,under,h*.2-p.y);
        put(c,line_,max(abs(p.y-arc(p.x,1.2*w,h*.16,h*.34))-.005,abs(p.x)-1.2*w));
    }
    // Lids cut the eye: angry falls toward the nose, sad falls outward.
    float inner=p.x*side;
    for(int i=0;i<2;i++){
        float a=i==0?e1.x:e1.y;
        if(a<.05)continue;
        float y=h*(1.-1.2*a)+(i==0?1.:-1.)*.022*a*(.5+.5*inner/(1.4*w))+(i==0?0.:.022*a);
        float in_=oval(p,vec2(w*1.25+.004,h*1.15+.004));
        put(c,under,max(in_,y-p.y));
        put(c,line_,max(in_,abs(p.y-y)-.0045));
    }
}
void brow(inout vec3 c,vec2 p,float side){
    float style=pal(20).y;
    if(style==0.)return;
    vec4 e=pal(26);float sad=e.w,cross_=pal(27).x,k=style==3.?1.7:style==1.?.5:1.;
    float t=(p.x*side+.022)/.048;
    float base=.062+e.z+mix(sad*.024-cross_*.03,cross_*.012-sad*.008,t);
    float hump=2.*t*(1.-t);
    float hi=base+.012*k*hump,lo=base-.008*k*(1.-t)+.003*hump;
    put(c,pal(12).rgb,max(max(p.y-hi-.0012,lo-.0012-p.y),max(-t,t-1.)*.048));
}
vec4 lipsAt(){return vec4(.036*pal(27).w,pal(27).z*.018,pal(27).y*.05,0.);}
void mouth(inout vec3 c,vec2 p){
    vec3 line_=pal(19).rgb;
    vec4 l=lipsAt();float w=l.x,cu=l.y,op=l.z;
    float side=abs(p.x)-w;
    if(op<.006){
        put(c,line_,max(abs(p.y-arc(p.x,w,cu,-1.4*cu))*.85-.0048,side-.003));
        return;
    }
    float hi=arc(p.x,w,cu,.2*cu-.15*op),lo=arc(p.x-.1*w*(1.-sq(p.x/w)),w,cu,-1.6*op-.6*cu);
    float d=max(max((p.y-hi)*.85,(lo-p.y)*.8),side);
    put(c,line_,d-.0045);
    vec3 in_=vec3(.29,.09,.09);
    put(in_,vec3(.85,.39,.42),oval(p-vec2(0.,-1.05*op),vec2(.62*w,.5*op)));
    if(pal(28).x>.02)put(in_,vec3(1.,.98,.94),(cu*.2-.15*op-.004+.0-.012*pal(28).x)-p.y);
    put(c,in_,d+.002);
}
void drop_(inout vec3 c,vec2 p,float r,float a){
    float d=length(p)-r;
    if(p.y>0.)d=max(d*.0+abs(p.x)-r*(1.-p.y/(r*3.)),p.y-r*3.);
    put(c,pal(19).rgb,d-.0032,a);put(c,vec3(.75,.89,.95),d,a);
}
vec3 face(vec3 V,vec3 n,float nv){
    vec2 p=Q.xy;
    aa=max(.0004,.6*length(vec2(dFdx(p.x),dFdy(p.y))));
    vec3 skin=pal(1).rgb,line_=pal(19).rgb,c=skin;
    vec4 look=pal(20),extra=pal(21),more=pal(22);
    c=mix(pal(2).rgb,c,smoothstep(.02,.2,length(p-vec2(0.,.06))));
    if(Q.z<.02)return c;
    vec2 q=vec2(abs(p.x),p.y);
    float side=p.x<0.?-1.:1.;
    float glow=(.25+.4*pal(28).y)*look.z;
    c=mix(c,vec3(.94,.43,.43),sat(glow)*smoothstep(.04,.004,length(q-vec2(.095,-.045))));
    if(extra.x>0.)for(int i=0;i<5;i++){
        float a=float(i)*1.3;
        put(c,vec3(.59,.31,.2),length(q-vec2(.1+.021*cos(a),-.036+.013*sin(a)))-.0052,.8);
    }
    if(extra.z>0.)c=mix(c,vec3(.24,.2,.31),.26*smoothstep(.02,-.02,oval(p-vec2(0.,-.14),vec2(.16,.08))));
    if(extra.y>0.){
        vec3 fold=mix(skin,line_,.72);
        for(int i=-1;i<=1;i++)put(c,fold,line(q,vec2(.108,.022+float(i)*.011),vec2(.13,.022+float(i)*.02),.0021));
        put(c,fold,max(abs(q.x-.06-.02*sin(3.1416*sat((q.y+.1)/.065)))-.0021,abs(q.y+.0675)-.0325));
        put(c,fold,line(p,vec2(-.04,.126),vec2(.04,.13),.0021));put(c,fold,line(p,vec2(-.028,.145),vec2(.032,.148),.0021));
    }
    vec4 l=lipsAt();
    vec2 hole=vec2(l.x+.016,l.z*.85+.02);
    if(extra.w>0.||more.x>0.){
        float d=extra.w>0.?p.y+.052+.02*exp(-sq(p.x/.05))-.045*smoothstep(.09,.17,q.x)*sat(q.x*6.):
            oval(p-vec2(0.,-.155),vec2(.034,.045));
        d=max(d,-oval(p-vec2(0.,-.078-l.z*.75),hole));
        vec3 beard=pal(13).rgb;
        beard*=1.-.34*smoothstep(.75,.95,cos(p.x*170.+sin(p.y*40.)))*smoothstep(-.09,-.13,p.y);
        put(c,line_,d-.005);put(c,beard,d);
    }
    vec2 e=p-vec2(.064*side,.02);
    drawEye(c,e,side);brow(c,e,side);
    mouth(c,p-vec2(0.,-.078));
    if(more.y>0.){
        float d=more.y==2.?max(abs(e.x)-.038,abs(e.y)-.031):oval(e,vec2(.04,.038));
        vec3 rim_=pal(17).rgb;
        put(c,pal(18).rgb,d,pal(18).a);
        put(c,vec3(1.),max(d+.006,line(e,vec2(.008,.02),vec2(.024,.004),.003)),.8);
        put(c,rim_,abs(d)-.005);
        put(c,rim_,max(abs(p.y-.028-.008*(1.-sq(q.x/.024)))-.004,q.x-.026));
        put(c,rim_,max(abs(p.y-.03)-.004,.102-q.x));
    }
    if(pal(28).z>.03)drop_(c,p-vec2(-.135,.068+.012*sin(sec*5.)),.013,min(1.,pal(28).z*1.4));
    float cry=pal(28).w;
    if(cry>.03){
        put(c,vec3(.56,.79,.93),max(abs(e.x-.004*sin(p.y*60.))-.006,max(p.y-.0,-.09-.02*cry-p.y)),min(1.,cry));
        drop_(c,e-vec2(0.,-.115-.06*fract(sec*1.7)),.009,min(1.,cry));
    }
    return c;
}
vec3 ornament(vec2 q,float s){
    // Red ribbon with black and cream diamonds: q.x counts diamonds, q.y runs 0..1.
    vec3 c=pal(8).rgb;
    float i=floor(q.x);
    put(c,mod(i,2.)<.5?pal(9).rgb:pal(19).rgb,diamond(vec2(fract(q.x)-.5,(q.y-.5)*s),.44));
    if(abs(q.y-.5)>.43)c=pal(19).rgb;
    return c;
}
vec3 clothes(float key){
    vec4 look=pal(20),pat=pal(23);
    vec3 line_=pal(19).rgb,base=pal(4).rgb,c=base;
    vec2 p=Q.xy;
    float turn=atan(Q.x,Q.z)/6.28318;                      // -.5..5 around the body
    vec2 s=vec2(turn*.64,Q.y);
    aa=max(.0005,.6*fwidth(Q.y)+.3*length(vec2(dFdx(Q.x),dFdy(Q.x))));
    if(k==7){aa=.06;return ornament(Q.xy,1.6);}
    if(k==6){
        float hat=pal(22).z;c=pal(10).rgb;
        vec3 dark=mix(c,vec3(0.),.4);
        c=mix(c,mix(c,vec3(1.,.9,.6),.35),smoothstep(.1,.24,Q.y)*step(.5,hat));
        if(hat==1.||hat==5.){
            float seam=abs(fract(turn*6.+.5)-.5)/6.*6.28*length(Q.xz);
            if(hat==1.)put(c,line_,seam-.0022);
        }else if(hat==2.)c=mix(c,dark,.75*smoothstep(.72,.95,cos(turn*6.28318*17.)));
        else if(hat==3.){
            vec2 g=vec2(turn*15.,asin(clamp(Q.y/.226,-1.,1.))*4.3);
            g.x+=.5*mod(floor(g.y),2.);
            vec3 dot_=mod(floor(g.x)+floor(g.y),3.)<.5?vec3(.953,.753,.29):pal(11).rgb;
            aa=.05;put(c,dot_,length((fract(g)-.5)*vec2(max(.25,cos(g.y/4.3)),1.))-.17);
        }else if(hat==4.||hat==6.){
            if(abs(fract(Q.y*24.)-.5)<.07&&fract(turn*34.)>.4)c=dark;
        }else if(hat==7.)put(c,dark,abs(Q.y+.03)-.0025);
        return c;
    }
    float top=look.w;
    c=mix(c,pal(6).rgb,.45*smoothstep(.05,.3,Q.y));
    if(pat.x>0.)put(c,pal(14).rgb,abs(mod(Q.y+.11,.06)-.03)-.011);
    if(pat.y>0.){
        vec2 g=vec2(s.x/.0457,(Q.y+.4)/.05);g.x+=.5*mod(floor(g.y),2.);
        put(c,pal(15).rgb,length((fract(g)-.5)*vec2(.0457,.05))-.0088);
    }
    if(pat.z>0.&&Q.y<.032&&Q.y>-.044)c=ornament(vec2(turn*20.,(Q.y+.042)/.074),2.2);
    bool front=Q.z>0.;
    if(front){
        if(pat.w>0.){
            float y=.272-Q.y;
            if(Q.y>.075&&Q.y<.292){
                float i=floor(y/.027+.5);
                put(c,mod(i,2.)<.5?pal(8).rgb:line_,diamond(vec2(p.x,y-i*.027),.0135));
                put(c,pal(8).rgb,abs(abs(p.x)-.024)-.0028);
            }
        }
        if(top==4.){
            float v=abs(p.x)-.046*sat((Q.y-.11)/.2);
            put(c,line_,max(v-.006,.1-Q.y));put(c,pal(7).rgb,max(v,.112-Q.y));
            if(pal(24).x>0.){float w=abs(p.x)-mix(.006,.014,sat((.3-Q.y)/.13));put(c,line_,max(w-.0035,.128-Q.y));put(c,pal(16).rgb,max(w,.133-Q.y));}
            if(Q.y<.112)put(c,line_,abs(p.x)-.0026);
            for(int i=0;i<2;i++)put(c,line_,length(p-vec2(.016,.07-.075*float(i)))-.0095);
        }
        vec2 e=p-vec2(.045,.185);
        float mark=pal(22).w;
        if(mark==1.){
            float a=atan(e.y,e.x),r=length(e);
            put(c,vec3(.91,.63,.165),max(abs(sin(a*4.))*r*.6-.003,max(r-.022,.009-r)));
            put(c,pal(8).rgb,r-.008);
        }else if(mark==2.){
            float a=mod(atan(e.x,e.y)+.6283,1.2566)-.6283;
            float d=length(e)*(cos(a)+.72*abs(sin(a))*1.6)-.024;
            put(c,line_,d-.0035);put(c,vec3(.91,.63,.165),d);
        }else if(mark==3.){
            vec2 h=vec2(abs(e.x),e.y+.002);
            float d=length(vec2(h.x,h.y-.55*sqrt(h.x*.024)))-.018;
            put(c,line_,d-.0035);put(c,pal(8).rgb,d);
        }
        // Two pen folds.
        if(top!=5.||Q.y>.05)for(int i=0;i<2;i++){
            float x=p.x*(i==0?1.:-1.);
            put(c,line_,line(vec2(x,Q.y),vec2(.072,.2),vec2(.045,.155-.008*float(i)),.0022),.7);
        }
    }
    float collar=Q.y-.292;
    if(top==3.)put(c,pal(8).rgb,abs(collar)-.012);
    else if(top!=4.)put(c,pal(5).rgb,abs(collar)-.007);
    put(c,line_,abs(collar+(top==3.?.013:.008))-.0022);
    return c;
}
