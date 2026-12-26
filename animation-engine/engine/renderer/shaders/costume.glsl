// Ink stickman paint: the face and the clothes of rig/character.js, in the same metres (head radius .2).
uniform sampler2D paint_;
vec4 pal(int i){return texelFetch(paint_,ivec2(i,slot),0);}
vec3 solid(float s){
    int c=int(s+.25);                                       // +.5 would round pure white up to 2^24, which is black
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
        {   // light caught in the lower half of the eye
            float glow_=smoothstep(.35,-.75,q.y/r.y)*(1.-pu);
            put(c,mix(line_,vec3(.5,.29,.17),.85*glow_),oval(q-r*vec2(0.,-.14),r*vec2(.72,.74)));
            put(c,line_,oval(q-r*vec2(.02,.05),r*vec2(.42,.42)));
        }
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
    c=mix(c,vec3(.94,.43,.43),sat(glow)*smoothstep(.044,.004,length(q-vec2(.095,-.045))));
    for(int i=0;i<3;i++){                                   // pen strokes on the cheek
        vec2 a=vec2(.083+.0115*float(i),-.053);
        put(c,vec3(.80,.27,.29),line(q,a,a+vec2(.005,.0145),.0011),sat(glow*1.15));
    }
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
// Tilt a normal by a height in metres of cloth, for folds and seams the mesh does not have.
vec3 bump(vec3 n,float h){
    vec3 x=dFdx(P),y=dFdy(P),a=cross(y,n),b=cross(n,x);
    float d=dot(x,a);
    vec3 g=sign(d)*(dFdx(h)*a+dFdy(h)*b)*2.5;
    vec3 o=normalize(abs(d)*n-g);
    return normalize(mix(n,o,step(.35,dot(n,o))));
}
float relief=0.,fold=0.,gloss=0.;                          // height of the cloth, pen in the folds, shine
float crease(float x){x=abs(fract(x)-.5)*2.;return x*x*(3.-2.*x);}
// Cloth, wool and leather of the solid parts, by the code in the third coordinate.
void stuff(inout vec3 c,float near){
    float code=floor(Q.z/100.),left=Q.z-code*100.-10.,x=Q.x*6.28318,y=Q.y;
    if(code<.5)return;
    vec2 soft=vec2(.09*cos(x)+.7*y,.09*sin(x)-.5*y);
    float drape=texture(field,soft*.9).r+.5*texture(field,soft*2.3+.3).r-.75;
    if(code<4.5)relief+=.0065*drape;
    if(code==1.||code==3.){                                // sleeve or trouser leg: rings where it bends, slack above the hem
        float bend=exp(-sq(y/.05)),inside=code==1.?.6+.4*cos(x):.6-.4*cos(x);
        float w=crease(y*30.+.35*sin(x+1.)+.15*sin(2.*x));
        float slack=smoothstep(.13,.03,left)*smoothstep(.012,.03,left);
        float u=crease(left*(code==1.?30.:24.)+.4*sin(x*1.+2.)+.2*cos(2.*x));
        relief-=.0055*w*bend*inside+.0045*u*slack;
        fold=max(smoothstep(.72,.96,w)*bend*smoothstep(.45,.95,inside),.75*smoothstep(.75,.97,u)*slack*smoothstep(-.3,.6,sin(x*1.5+left*40.)));
        float side=abs(abs(x-3.14159)-1.5708)*.045;          // seams down both sides
        if(code==3.){relief-=.0012*smoothstep(.003,.0,side);fold=max(fold,.6*smoothstep(.0022,.001,side)*near);}
    }
    if(code==2.){
        relief-=.003*crease(x*1.3+y*9.)*smoothstep(.12,.0,left);
    }
    if(code==4.){                                          // wide trousers gather into pleats
        float w=crease(x*1.6+.25*sin(y*22.));
        float amount=.35+.65*max(smoothstep(.12,.03,left),smoothstep(-.02,-.2,y));
        relief-=.007*w*amount;fold=smoothstep(.86,.99,w)*amount*smoothstep(-1.,.5,sin(y*24.+floor(x*1.6)*2.));
    }
    if(code==1.||code==2.||code==3.){                      // a stitched hem
        float hem=abs(left-(code==3.?.02:.011));
        relief-=.0016*smoothstep(.0035,.0,hem);
        fold=max(fold,.75*smoothstep(.0016,.0006,hem)*step(.35,fract(x*7.))*near);
        c*=1.+.05*sin((x*.05+y)*900.)*near;                  // twill
    }
    if(code==5.){                                          // knitted ribs
        float w=.5+.5*cos(x*44.);
        relief+=.002*w;c*=.7+.4*w;
        c*=1.-.1*near*smoothstep(.3,.9,sin(y*620.+3.*abs(sin(x*22.))));
    }
    if(code==6.){
        gloss=1.;c*=.94+.14*texture(field,vec2(x*.3+Q.y*2.,left*3.)).b;
        relief-=.0012*crease(left*46.+Q.x*2.)*smoothstep(.12,.0,abs(left-.5)-.02);
    }
}
vec3 ornament(vec2 q,float s){
    // Red ribbon with black and cream diamonds: q.x counts diamonds, q.y runs 0..1. Drawn in cross stitch.
    vec3 c=pal(8).rgb;
    vec2 grid=vec2(9.,floor(9.*s+.5)),cell=q*grid,f=abs(fract(cell)-.5);
    float close_=smoothstep(.55,.2,max(fwidth(cell.x),fwidth(cell.y)));
    q=mix(q,(floor(cell)+.5)/grid,close_);
    float i=floor(q.x);
    put(c,mod(i,2.)<.5?pal(9).rgb:pal(19).rgb,diamond(vec2(fract(q.x)-.5,(q.y-.5)*s),.44));
    if(abs(q.y-.5)>.43)c=pal(19).rgb;
    c*=1.-.3*close_*smoothstep(.1,.22,abs(f.x-f.y));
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
            relief+=-.0035*smoothstep(.007,.0,seam);
            if(hat==1.)put(c,mix(c,vec3(1.),.4),max(abs(seam-.0065)-.0009,.3-fract(Q.y*95.)));
            if(hat==1.)put(c,line_,seam-.0022);
        }else if(hat==2.)c=mix(c,dark,.75*smoothstep(.72,.95,cos(turn*6.28318*17.)));
        else if(hat==3.){
            // Little flowers in even rows around the opening for the face.
            float th=acos(clamp(Q.z/length(Q),-1.,1.)),row=floor(th*5.),n_=max(3.,floor(sin((row+.5)/5.)*29.+.5));
            float a=atan(Q.x,Q.y)/6.28318+.5+.37*row;
            vec2 g=vec2((fract(a*n_)-.5)*sin((row+.5)/5.)*6.28318/n_,(fract(th*5.)-.5)/5.)*.226;
            float id=mod(floor(fract(a)*n_)+row*2.,3.),r=length(g);
            aa=max(.0004,.7*fwidth(Q.y)+.3*fwidth(Q.x));
            if(id<1.5){
                float petal=r-.0098-.0042*cos(5.*atan(g.y,g.x));
                put(c,id<.5?pal(11).rgb:vec3(.953,.753,.29),petal);put(c,id<.5?vec3(.953,.753,.29):pal(11).rgb,r-.0042);
            }else put(c,pal(11).rgb,r-.0045);
            float edge_=abs(th-.95);put(c,vec3(.953,.753,.29),edge_*.226-.0022);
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
        // Folds: from the armpits, over the belly, slack above the hem.
        if(top!=5.||Q.y>.05)for(int i=0;i<2;i++){
            float x=p.x*(i==0?1.:-1.);
            float d=line(vec2(x,Q.y),vec2(.078,.205),vec2(.046,.155-.008*float(i)),.0),e_=line(vec2(x,Q.y),vec2(.084,.17),vec2(.062,.135-.01*float(i)),.0);
            put(c,line_,d-.0021*smoothstep(.04,.07,x),.7);put(c,line_,e_-.0017*smoothstep(.056,.075,x),.55);
            relief-=.003*exp(-sq(d/.009))+.002*exp(-sq(e_/.008));
        }
    }
    {
        vec2 soft=vec2(.105*sin(turn*6.28318)+.4*Q.y,.105*cos(turn*6.28318)+Q.y*.3);
        relief+=.008*(texture(field,soft*.8).r+.5*texture(field,soft*2.1).r-.75);
        float slack=smoothstep(.075,.0,Q.y)*smoothstep(-.07,-.03,Q.y);
        if(top!=5.){
            float w=crease(Q.y*26.+.45*sin(turn*6.28318*2.+1.)+.2*sin(turn*6.28318*5.));
            relief-=.005*w*slack;
            put(c,line_,.0016-.0038*smoothstep(.86,1.,w)*slack*smoothstep(.1,.8,sin(turn*31.+Q.y*20.)),.6);
            float side=abs(abs(turn)-.25)*.66;               // side seams and the hem
            relief-=.0015*smoothstep(.004,.0,side);put(c,line_,side-.0011,.45);
            float hem=abs(Q.y+.034+(top==2.?1.:0.));
            put(c,mix(c,line_,.6),max(hem-.0011,.32-fract(turn*90.)));
        }else if(Q.y<.06){
            float w=crease(turn*11.+.5+.08*sin(turn*12.566));put(c,mix(c,line_,.55),.0014-.003*smoothstep(.9,1.,w)*smoothstep(.05,-.02,Q.y)*smoothstep(-.4,.3,sin(turn*50.)));
        }
    }
    float collar=Q.y-.292;
    if(top==3.)put(c,pal(8).rgb,abs(collar)-.008);
    else if(top!=4.)put(c,pal(5).rgb,abs(collar)-.007);
    put(c,line_,abs(collar+(top==3.?.013:.008))-.0022);
    return c;
}
