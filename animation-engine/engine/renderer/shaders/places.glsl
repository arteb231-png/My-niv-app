// Everyday places and props, kinds 80-97. The seed is a packed colour, except for ground (its type).
uniform sampler2DArray labels;
float wave2(vec2 p){return texture(field,p).r-.5;}
vec3 grain(vec3 c,vec3 q,float near){                      // wood: rings around the long axis, streaks and a few knots
    vec2 w=q.xz+vec2(.37+.11*hash(vec2(v,1.)),.21);
    float bend=texture(field,vec2(q.y*.045,w.x*.21+w.y*.17)).r-.5;
    float ring=length(w)*17.+bend*9.;
    float lines=smoothstep(.55,.98,.5+.5*sin(ring*2.6));
    float streak=texture(field,vec2(q.y*.05,(w.x+w.y*.7)*1.35)).b-.5;
    vec2 k=vec2(q.y*.55,(w.x+w.y)*1.4);vec2 cell=floor(k);vec2 f=fract(k)-.5;
    float knot=step(.9,hash(cell))*smoothstep(.2,.04,length(f*vec2(1.6,1.)));
    return c*(1.-.2*lines*(.35+.65*near)+.42*streak)*(1.-.42*knot);
}
float scallop(vec2 p,out float tone){                      // overlapping leaves: rows of round tips
    float best=9.;tone=.5;
    for(int j=0;j<2;j++){
        vec2 g=p+float(j)*vec2(.5,.5);vec2 c=floor(g);vec2 f=fract(g)-.5;
        f+=.22*(vec2(hash(c),hash(c+7.))-.5);
        float d=length(f*vec2(1.,.82+.3*step(0.,f.y)));
        if(d<best){best=d;tone=hash(c+float(j)*31.);}
    }
    return best;
}
vec3 ground(int type,float a,float grit){
    vec2 p=P.xz;
    float big=texture(field,p*.013).r-.5,mid=texture(field,p*.11).g-.5;
    float near=1.-smoothstep(9.,38.,length(eye-P)*lens);
    if(type==0||type==8){                                  // grass, field
        vec3 c=mix(vec3(.29,.56,.2),vec3(.56,.74,.27),sat(.5+big*1.9+mid*.55));
        if(type==8)c=mix(vec3(.42,.29,.2),vec3(.6,.42,.27),sat(.5+.55*sin(p.y*7.+big*2.)));
        float blades=texture(field,vec2(p.x*1.1+p.y*.13,p.y*.37)).b-.5;
        float patch_=texture(field,p*.034+.3).g-.5;
        c=mix(c,c*vec3(1.16,1.05,.72),sat(patch_*2.2));     // drier patches
        vec2 g=p*2.1;vec2 f=fract(g)-.5;float h=hash(floor(g));
        if(type==0)c=mix(c,h>.985?vec3(1.,.95,.8):vec3(1.,.83,.3),step(.965,h)*smoothstep(.13,.09,length(f+.5*(vec2(h*37.-floor(h*37.),h*91.-floor(h*91.))-.5)))*near);
        return c*(1.+blades*.8*near);
    }
    if(type==1||type==2){                                  // paving, cobbles
        vec2 g=type==1?p*vec2(.62,.62):p*vec2(1.9,1.55);
        g.x+=.5*mod(floor(g.y),2.);
        vec2 f=abs(fract(g)-.5);
        float r=hash(floor(g)),gap=type==1?smoothstep(.485,.468,max(f.x,f.y)):smoothstep(.52,.42,length(f*vec2(1.,1.06)));
        vec3 c=type==1?mix(vec3(.83,.75,.64),vec3(.93,.86,.74),r):mix(vec3(.55,.53,.55),vec3(.78,.74,.7),r);
        c*=1.+mid*.16;
        vec2 q=(fract(g)-.5);
        // Every stone is slightly domed: lit on the side of the sun, dark on the other, with chips and hairline cracks.
        float dome=dot(normalize(light.xz+vec2(.001)),q)*(type==1?smoothstep(.36,.5,max(f.x,f.y)):1.)*2.;
        c*=1.+dome*(type==1?.3:.34)*near;
        float crack=abs(texture(field,p*.16+r*3.).g-.5);
        if(type==1)c*=1.-.3*step(.62,r)*smoothstep(.012,.002,crack)*near*smoothstep(4.,9.,length(eye-P));
        c*=1.+.5*grit*near;
        return mix(c*.52,c,mix(.8,gap,near));
    }
    if(type==3){                                            // asphalt: pebbles, patches, a crack
        float crack=smoothstep(.006,.001,abs(texture(field,p*.031).g-.5))*near;
        return vec3(.36,.36,.42)*(1.+big*.4+grit*.55*near+.16*step(.86,hash(floor(p*14.)))*near)*(1.-.35*crack);
    }
    if(type==4)return mix(vec3(.93,.76,.5),vec3(1.,.88,.65),sat(.5+big+mid*.6))*(1.+grit*.22+.07*sin(p.y*6.+p.x*.8+mid*12.+big*9.)*near-.2*step(.988,hash(floor(p*7.)))*near); // sand
    if(type==5){                                            // dirt with pebbles
        vec3 c=mix(vec3(.56,.4,.27),vec3(.74,.56,.38),sat(.5+big+mid*.8))*(1.+grit*.4);
        vec2 g=p*3.1;float h=hash(floor(g));vec2 f=fract(g)-.5-.35*(vec2(fract(h*17.),fract(h*53.))-.5);
        float r=length(f*vec2(1.,1.3))/(.12+.12*fract(h*29.));
        return mix(c,mix(vec3(.62,.58,.55),vec3(.84,.79,.72),sat(.6-f.y*3.)),step(.86,h)*smoothstep(1.,.8,r)*near)*(1.-.3*step(.86,h)*smoothstep(1.5,1.,r)*smoothstep(.8,1.05,r)*near);
    }
    if(type==6){                                           // floor boards
        float row=floor(p.y*1.15),x=p.x*.21+hash(vec2(row,3.))*7.;
        float r=hash(vec2(row,floor(x)));
        vec2 f=abs(vec2(fract(x),fract(p.y*1.15))-.5);
        vec3 c=mix(vec3(.66,.42,.25),vec3(.84,.58,.36),r);
        float streak=texture(field,vec2(p.x*.055+r*5.,p.y*1.5+r*3.)).b-.5;
        float arch=sin((p.y*1.15-row-.5)*26.+7.*(texture(field,vec2(p.x*.06+r,r*7.)).r-.5)*(1.+3.*f.y)+2.*sin(p.x*.5+r*20.));
        c*=1.+.5*streak-.09*smoothstep(.4,1.,arch)*near;
        vec2 nail=vec2(.5-abs(fract(x)-.5)-.022,abs(fract(p.y*1.15)-.5)-.3)*vec2(4.4,1.);
        c*=1.-.45*smoothstep(.034,.02,length(nail))*near;
        c+=.1*near*smoothstep(.45,.48,fract(p.y*1.15)-.5);          // a lit edge on each board
        return c*mix(1.,.42,near*smoothstep(.478,.492,max(.5-(.5-f.x)*4.1,f.y)));
    }
    if(type==7||type==9){                                  // tiles; 9 is a plain light floor
        vec2 g=p*.85;vec2 f=abs(fract(g)-.5);
        float odd=mod(floor(g.x)+floor(g.y),2.);
        vec3 c=type==7?mix(vec3(.95,.92,.85),vec3(.47,.67,.7),odd):vec3(.88,.87,.84)-.03*odd;
        c*=1.+.09*(hash(floor(g)+3.)-.5)+.05*mid;
        c+=.06*near*smoothstep(.43,.47,max(fract(g).x-.5,.5-fract(g).y-.0));
        return c*mix(1.,.68,near*smoothstep(.474,.488,max(f.x,f.y)));
    }
    return vec3(.8);
}
float solidity(int k){return k==84||k==92||k==82||k==96?0.:1.;}
vec3 place(vec3 n,float nv,float nl,float sh,float high,float a,float grit){
    vec3 c=k==84?ground(int(v+.5),a,grit):solid(v);
    float shine=0.;
    float close_=1.-smoothstep(9.,34.,length(eye-P)*lens);
    if(k==93)c=grain(c,Q,close_);
    if(k==94){shine=1.;c*=.86+.2*a;}
    if(k==80||k==83)c*=.95+.1*a+.03*grit;
    if(k==91){c*=.96+.05*sin(Q.x*70.)*sin(Q.y*70.)*(1.-smoothstep(4.,12.,length(eye-P)));}
    if(k==81||k==89)shine=1.;
    if(k==82){                                             // lamp or screen
        return c*(1.16+.5*storm)+.05*a;
    }
    if(k==98)return c*mix(.3,1.1,smoothstep(-.1,.5,nl));   // stars, planets and the black sky: no air between them and us
    if(k==83){
        float ink_=texture(labels,vec3(Q.xy,Q.z)).r;
        float l=dot(solid(v),vec3(.3,.59,.11));       // one ink for the whole board, whatever its grain
        if(ink_<.3)discard;
        c=mix(c,l>.55?vec3(.16,.1,.17):vec3(1.,.96,.85),smoothstep(.3,.62,ink_));
    }
    if(k==85){                                             // leaves
        vec3 b=abs(n);
        vec2 p=b.y>max(b.x,b.z)?P.xz:b.x>b.z?P.zy:P.xy;
        float tone;float d=scallop(p*3.4,tone);
        float lump=texture(field,(P.xz+P.yy*vec2(.4,.8))*.12).g-.5;
        c*=(.72+.5*tone)*(1.+lump*.6)*mix(1.,1.-.45*smoothstep(.3,.56,d),close_*.9+.1);
        c*=mix(vec3(.72,.8,1.),vec3(1.1,1.06,.86),smoothstep(-.5,.7,n.y));
    }
    if(k==86||k==87||k==88){
        vec2 p=abs(n.y)>.72?P.xz:vec2(abs(n.x)>abs(n.z)?P.z:P.x,P.y);
        float near=1.-smoothstep(16.,60.,length(eye-P)*lens);
        if(k==86){                                         // bricks
            vec2 g=p*vec2(1.25,2.9);g.x+=.5*mod(floor(g.y),2.);
            vec2 f=abs(fract(g)-.5);
            c*=.88+.24*hash(floor(g));
            c=mix(c,c*.6+vec3(.3,.27,.25),near*smoothstep(.44,.475,max(f.x*1.02,f.y)));
        }
        if(k==87){                                         // roof tiles
            vec2 g=vec2(abs(n.x)>.7?Q.z:Q.x,abs(n.y)>.7?Q.z:Q.y)*vec2(1.7,1.9);g.x+=.5*mod(floor(g.y),2.);
            vec2 f=fract(g)-.5;
            c*=.86+.22*hash(floor(g));
            c*=mix(1.,.66,near*smoothstep(.36,.5,length(vec2(f.x,max(f.y,0.)))));
        }
        if(k==88){                                         // painted planks
            float g=(abs(n.y)>.72?Q.z:abs(Q.x)>abs(Q.z)*1.02&&abs(n.x)<.5?Q.x:p.x)*2.6;
            c*=.92+.13*hash(vec2(floor(g),2.));
            c*=mix(1.,.62,near*smoothstep(.45,.49,abs(fract(g)-.5)));
            float along=abs(n.y)>.72?P.x:P.y;
            c*=1.+(texture(field,vec2(along*.06+hash(vec2(floor(g),5.)),g*.55)).b-.5)*.55*near;
            c+=.07*near*smoothstep(.36,.42,fract(g)-.5)*step(fract(g)-.5,.45);
            vec2 nail=vec2(fract(g)-.5,(fract(along*.62+.5*hash(vec2(floor(g),9.)))-.5)*4.2);
            c*=1.-.5*smoothstep(.075,.05,length(nail))*near;
        }
    }
    if(k==95){                                             // a leaf or a blade of grass; seed 0 takes the colour of the lawn under it
        if(v<.5)c=ground(0,a,0.)*mix(.72,1.32,Q.y);
        else c*=mix(.8,1.16,Q.y)*(1.-.16*smoothstep(.2,.04,abs(Q.x))*close_);
        nl=nl*.75+.25;
        c*=mix(vec3(.74,.82,1.),vec3(1.1,1.06,.86),smoothstep(-.5,.7,n.y));
    }
    if(k==89){                                             // window: sky by day, some lamps on at dusk and night
        vec3 r=reflect(-normalize(eye-P),n);
        c=mix(c*.72,vec3(.7,.88,1.),.3+.5*smoothstep(.1,.0,abs(fract((P.x+P.z+P.y)*.21)-.5)-.12));
        float on=step(.42,hash(floor(P.xz*.37)+floor(P.y*.3)))*sat(storm*1.3+dawn*.6);
        if(on>.02)return mix(c,vec3(1.5,1.02,.42),on);
    }
    if(k==90){                                             // water
        float w=wave2(P.xz*.045+vec2(tm*.012,tm*.007))+.6*wave2(P.zx*.11-vec2(tm*.02,0.));
        c=mix(c*.72,c*1.18+vec3(.05,.09,.09),sat(.5+w*1.7));
        c+=vec3(.85,.9,.85)*smoothstep(.2,.27,w+.25*texture(field,P.xz*.6+tm*.02).b-.13)*.6;
        shine=.5;
    }
    if(k==96){                                             // printed wallpaper: stripes and a small sprig
        vec2 p=abs(n.x)>.7?P.zy:P.xy;
        float s=abs(fract(p.x*.8)-.5);
        c*=1.+.05*smoothstep(.24,.26,s)-.06*smoothstep(.02,.008,abs(s-.25));
        vec2 g=p*vec2(.8,1.25)+vec2(.5,0.);g.y+=.5*mod(floor(g.x),2.);
        vec2 f=(fract(g)-.5)*vec2(1.25,.8);
        float petal=length(f)-.075-.03*cos(5.*atan(f.y,f.x));
        float stem=max(abs(f.x-.02*sin(f.y*30.))-.008,abs(f.y+.17)-.1);
        float leaf_=length((f-vec2(.045*sign(f.x),-.17))*vec2(1.,1.7))-.035;
        c=mix(c,c*.84,close_*smoothstep(.008,-.004,min(petal,min(stem,leaf_))));
        c=mix(c,c*1.1,close_*smoothstep(.034,.026,length(f)));
        c*=1.+.03*grit;
    }
    if(k==97){                                             // stucco: trowel marks, damp at the foot, patches of bare brick
        vec2 p=abs(n.x)>.7?P.zy:P.xy;
        float big=texture(field,p*.021+hash(vec2(v,2.))).r-.5,mid=texture(field,p*vec2(.07,.16)).g-.5;
        c*=1.+.22*big+.16*mid+.06*grit;
        c*=mix(vec3(.8,.78,.8),vec3(1.),smoothstep(.2,2.4,P.y+3.*mid));
        float bare=texture(field,p*.043+hash(vec2(v,5.))*3.).g+.12*texture(field,p*.31).b;
        float gone=smoothstep(.835,.845,bare);
        vec2 g=p*vec2(1.5,3.6);g.x+=.5*mod(floor(g.y),2.);vec2 f=abs(fract(g)-.5);
        vec3 b=mix(vec3(.72,.36,.26),vec3(.84,.5,.36),hash(floor(g)));
        b=mix(b,vec3(.78,.72,.66),smoothstep(.42,.46,max(f.x*1.01,f.y)));
        c=mix(c*(1.-.35*smoothstep(.81,.835,bare)*(1.-gone)),b,gone);
        float crack=abs(texture(field,p*.05+4.).g-.5);
        c*=1.-.28*smoothstep(.0045,.001,crack)*step(.54,texture(field,p*.02).r)*close_;
    }
    if(k==96){nl=max(nl,.34);}
    if(k==92){nl=max(nl,.34);sh=mix(sh,1.,step(.5,-n.y));}   // walls and ceiling get light back from the room
    float lit=(.24+.76*smoothstep(-.2,.6,nl))*sh;
    c*=mix(vec3(.52,.49,.68),vec3(1.13,1.06,.96),lit);
    // Bounce: warm light from below, cool light from the sky, so rounded forms never go flat in shadow.
    c+=solidity(k)*c*(vec3(.17,.1,.05)*sat(-n.y+.15)+vec3(.02,.06,.12)*sat(n.y))*(1.-.6*lit);
    if(shine>0.){
        vec3 r=reflect(-normalize(eye-P),n);
        float sky_=smoothstep(-.12,.42,r.y+.06*sin(r.x*5.));
        vec3 around=mix(vec3(.3,.25,.3),vec3(.86,.95,1.05),sky_)*mix(1.,.3,storm);
        float glint_=smoothstep(.86,.93,dot(normalize(light+vec3(0.,.25,0.)),r));
        float metal=k==94?1.:0.;
        c=mix(c,around*mix(vec3(1.),c*1.9,metal),shine*mix(.05+.5*pow(1.-nv,3.),.34+.3*pow(1.-nv,2.),metal));
        c+=shine*(.5*high+.32*glint_)*sh;
    }
    // Pen strokes in deep shade, the same hand as on the characters.
    if((k==80||k==81||k==91||k==93||k==88)&&close_>.05){
        float s=fract((Q.x*.62+Q.y*.5-Q.z*.44)*13.);
        float stroke=smoothstep(.13,.06,abs(s-.5))*smoothstep(.3,.06,lit)*close_;
        c=mix(c,c*vec3(.6,.55,.72),.5*stroke);
    }
    return c;
}
