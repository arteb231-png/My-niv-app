in vec2 uv;
out vec4 color;
uniform sampler2D source;
uniform float focus,blur,weight,mipOffset;
uniform vec2 texel;
uniform float pen,engraved,dim,warmth,veil,soft;   // ink outlines, 1 = black-and-white print, blackout, colour push, mist
uniform vec3 veilColor;
uniform vec2 veilRange;
uniform int part,parts;              // which shutter sample this is and of how many: each looks through other points of the lens
float far_(vec2 p){return abs(textureLod(source,p,0.).a);}
float near_(vec2 p){return abs(texelFetch(source,ivec2(p/texel),0).a);}
float inv(vec2 p){vec2 q=(p*2.-1.)*vec2(.5625,1.)*lens;return sqrt(1.+dot(q,q))/far_(p);}   // 1/z is linear on any plane
float outline(vec2 p,float r){
    vec2 o=texel*r;float c=inv(p),e=0.;
    e=max(e,abs(inv(p+vec2(o.x,0.))+inv(p-vec2(o.x,0.))-2.*c));
    e=max(e,abs(inv(p+vec2(0.,o.y))+inv(p-vec2(0.,o.y))-2.*c));
    e=max(e,.8*abs(inv(p+o*.71)+inv(p-o*.71)-2.*c));
    e=max(e,.8*abs(inv(p+o*vec2(.71,-.71))+inv(p-o*vec2(.71,-.71))-2.*c));
    return e/c;
}
void main(){
    vec4 center=textureLod(source,uv,0.);
    if(center.a<0.){color=vec4(center.rgb,1.)*weight;return;}  // another shot, already finished
    vec3 c=center.rgb;
    float R=soft*blur*min(.020,.0058*abs(1.-focus/max(.02,center.a)));
    float turn=float(part)*2.39996,many=parts>3?7.:12.,at=(float(part)+.5)/float(max(1,parts));
    vec2 bokeh=vec2(1.777778,1.)*R,r=mat2(cos(turn),sin(turn),-sin(turn),cos(turn))*vec2(.761,.649);
    // Loops that start already finished cost nothing in software GL; an if() would not save the work.
    float sum=1.,level=floor(max(0.,log2(R/texel.y*1.64/sqrt(many)+.01))+fract(at+.5));
    for(float i=0.;i<(R>.00056?many:0.);i++){
        r=mat2(-.73737,.67549,-.67549,-.73737)*r;
        vec2 o=r*sqrt((i+at)/many)*bokeh;
        vec4 val=textureLod(source,uv+o,level);
        float w=mix(.055,1.,smoothstep(.85,.98,abs(val.a)/center.a))*(1.+dot(val.rgb,val.rgb)*.8);
        c+=val.rgb*w;sum+=w;
    }
    c/=sum;
    float occ=0.,depth=center.a,looks=parts>3?6.:12.;
    for(float i=0.;i<(depth<68.?looks:0.);i++){
        r=mat2(-.73737,.67549,-.67549,-.73737)*r;
        vec2 off=r*texel*exp2(mipOffset)*(3.+(i+at-.5)*19.2/looks);
        float dz=depth-near_(uv+off),radius=depth*lens*length(off)*2.;
        occ+=smoothstep(.31,1.84,dz/radius)*(1.-smoothstep(.105,.61,dz));
    }
    occ*=12./looks;
    c*=1.-vec3(.46,.42,.32)*occ/12.;
    float px=exp2(mipOffset)*mix(1.9,.95,smoothstep(4.,45.,depth));
    float edge=outline(uv,px),k0=.0030+.0011*px*lens;
    float ink_=smoothstep(k0*2.2,k0*6.5,edge)*pen*(1.-smoothstep(.0012,.0042,R))*smoothstep(330.,120.,depth);
    ink_*=1.-smoothstep(1.02,1.14,center.r)*step(center.b,center.r*.6);     // no outlines through a flame
    ink_*=1.-veil*smoothstep(veilRange.x,veilRange.y,center.a);
    if(veil>0.)c=mix(c,veilColor*(1.-.05*uv.y),veil*smoothstep(veilRange.x,veilRange.y,center.a));
    c=mix(c,vec3(.035,.022,.030),ink_*.90);
    vec3 bloom=vec3(0.);
    for(int i=2;i<=7;i++){
        vec3 glow=textureLod(source,uv,float(i)+mipOffset).rgb;
        bloom+=max(vec3(0.),glow-.92)*.085;
        bloom+=vec3(1.,.46,.16)*max(0.,glow.r-glow.b-.62)*.055;
    }
    c+=bloom*vec3(1.,.95,.88);
    c+=bolt*vec3(.10,.12,.17);
    // grade: a printed page, not a photograph
    c=max(c,0.);
    float l=lum(c);
    c=mix(vec3(l),c,warmth);
    c=mix(c,c*c*(3.-2.*min(c,1.)),.34);
    c+=vec3(.020,.012,.040)*(1.-smoothstep(.0,.35,l));
    c=min(c,vec3(.86))+.15*(1.-exp(-max(c-.86,0.)*6.));
    if(engraved>0.){                                            // the article's old picture: ruled ink on paper
        float t=lum(center.rgb*1.05)*(1.-.5*occ/12.),y=uv.y*1920.,x=uv.x*1080.;
        float a=.5+.5*sin((y+3.5*sin(x*.013+y*.004))*.785),b=.5+.5*sin((x*.72+y*.69)*.70),d=.5+.5*sin((x*.72-y*.69)*.70);
        float ln=smoothstep(t*1.32-.14,t*1.32+.12,a*.94);
        ln=max(ln,smoothstep(t*2.5-.10,t*2.5+.14,b));ln=max(ln,smoothstep(t*4.6-.10,t*4.6+.14,d));
        ln=max(ln,ink_);
        vec3 paper=vec3(.90,.83,.68)*(.95+.10*noise(uv*vec2(.56,1.)*2.1)-.10*sq(length(uv-.5)));
        c=mix(c,mix(paper,vec3(.13,.09,.08),ln*.93),engraved);
    }
    vec2 m=(uv-.5)*vec2(1.24,1.);
    c*=1.-.42*pow(dot(m,m),1.4);
    c*=1.-dim;
    c+=(hash(gl_FragCoord.xy+fract(tm)*111.)-.5)*.022*(1.-dim);
    color=vec4(c,1.)*weight;
}
