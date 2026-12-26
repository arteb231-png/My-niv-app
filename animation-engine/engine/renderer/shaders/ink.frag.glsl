// The world is drawn with the same pen as the characters: outlines, creases and seams, thinner with distance, plus soft shade.
in vec2 uv;
out vec4 color;
uniform sampler2D source,info,occ;
uniform vec2 texel;
void main(){
    vec4 c=textureLod(source,uv,0.);
    vec4 g=textureLod(info,uv,0.);
    float d=c.a;
    int kind=int(g.w);
    vec3 v=ray(uv);
    // Shade: 16 neighbours of the half-size picture that lie on the same surface.
    if(kind>0&&d<75.){
        vec2 s=vec2(0.);float w=0.;
        for(int i=0;i<4;i++)for(int j=0;j<4;j++){
            vec3 o=textureLod(occ,uv+(vec2(i,j)-1.5)*2.*texel,0.).rgb;
            float a=exp(-abs(o.z-d)*18./d)+.0001;
            s+=o.xy*a;w+=a;
        }
        s/=w;
        float shade=mix(1.,s.x*s.x,.62)*mix(1.,s.y,.6);
        float amount=kind==1?.3:kind==5?.75:1.;
        c.rgb*=mix(vec3(1.),mix(vec3(.3,.25,.42),vec3(1.),shade),amount*smoothstep(75.,45.,d));
    }
    // Pen: compare this pixel with four pairs of neighbours.
    float px=1./(d*lens*2.*texel.y);                        // pixels in one unit at this depth
    float size=clamp((kind==5?.009:.0125)*px,.75,2.6/(1350.*texel.x));
    float outline=0.,crease=0.,seam=0.;
    vec3 n=g.xyz;
    vec3 p=v*d;
    float slope=max(.12,abs(dot(n,v)));
    for(int i=0;i<8;i++){
        float a=float(i)*.785398;
        vec2 o=vec2(cos(a),sin(a))*size*texel;
        vec4 h=textureLod(info,uv+o,0.);
        float e=textureLod(source,uv+o,0.).a;
        int other=int(h.w);
        if(other==1||kind==1)continue;                      // characters bring their own outline
        if((kind==5)!=(other==5))continue;
        float gap=e-d;                                       // draw on the near side only
        float tilt=kind==0?0.:abs(dot(ray(uv+o)*e-p,n));
        float limit=(.012+.0025*d)*1.6;
        if(gap>0.&&kind!=0){
            float jump=smoothstep(limit,limit*2.5,kind==4||other==0?gap:tilt)*smoothstep(.02,.07,gap);
            if(kind==3&&other==3)jump*=.35;
            outline=max(outline,jump);
        }
        if((kind==2&&other==2||kind==5&&other==5)&&abs(gap)<.5){
            crease+=smoothstep(.12,.75,1.-dot(n,h.xyz));
            seam+=step(.004,abs(fract(g.w)-fract(h.w)));
        }
    }
    float far=smoothstep(46.,9.,d);
    float line=max(outline*mix(.28,.92,far)*(kind==3?.5:1.),max(smoothstep(.6,3.,crease)*.5,smoothstep(1.,4.,seam)*.42)*far);
    line*=smoothstep(.35,1.1,.0125*px);
    vec3 pen=mix(c.rgb*c.rgb*.35,ink*mix(1.,.5,storm),.55);
    c.rgb=mix(c.rgb,pen,line);
    color=c;
}
