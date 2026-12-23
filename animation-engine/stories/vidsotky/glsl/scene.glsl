// The look of the film: a living coloured woodcut. Shared by the sky, the surfaces, the particles and the finish.
#define SKY heaven
uniform vec3 skyHigh,skyLow,skyGlow;  // zenith, horizon, round the sun
uniform vec3 sunTint,ambUp,ambDown;
uniform float clouds,haze,wet,hatch,bolt;
float tri(float x){return abs(fract(x)-.5)*2.;}
float lum(vec3 c){return dot(c,vec3(.299,.587,.114));}
vec3 air_(vec3 d){
    float g=pow(sat(dot(normalize(vec3(d.x,max(d.y,0.),d.z)),light)*.5+.5),6.);
    return mix(skyLow,skyGlow,g);
}
vec3 heaven(vec3 d){
    float h=max(d.y,0.),g=sat(dot(d,light)*.5+.5);
    vec3 c=mix(skyLow,skyHigh,smoothstep(.0,.62,h));
    c=mix(c,skyGlow,pow(g,5.)*exp(-h*3.2)*.95);
    // Torn, engraved clouds: flat tones with ruled undersides.
    vec2 p=d.xz/(h+.16);
    float a=noise(p*.055+vec2(tm*.0016,0.))*.62+noise(p*.15-vec2(0.,tm*.002))*.27+noise(p*.41)*.11;
    float edge=mix(.80,.36,clouds),m=smoothstep(edge,edge+.035,a)*smoothstep(.0,.10,h);
    vec3 lit=mix(skyGlow*1.02+.04,skyHigh*1.5+.10,smoothstep(.15,.75,h)),dark=mix(skyLow,skyHigh,.6)*.62;
    float body=smoothstep(edge,edge+.16,a);
    vec3 cl=mix(lit,dark,body*mix(.75,1.,clouds));
    cl=mix(cl,dark*.62,.55*hatch*body*smoothstep(.62,.75,tri((d.y*46.+.8*a)*1.)));
    c=mix(c,cl,m*.92);
    float n=smoothstep(.35,.05,lum(skyHigh));            // stars come out as the zenith darkens
    if(n>.0&&h>.02){
        vec3 q=d*60.,f=fract(q)-.5,i=floor(q);
        float r=hash(i.xy+i.z*17.3);
        c+=n*(1.-m)*step(.955,r)*exp(-dot(f,f)*90.)*vec3(.95,.93,.85)*(.6+.4*sin(tm*3.+r*400.));
    }
    float deep=smoothstep(.075,.03,lum(skyHigh));        // a clear night: big stars and the pale river of small ones
    if(deep>.0&&h>.0){
        vec3 q=d*31.,f=fract(q)-.5,i=floor(q);
        float r=hash(i.xy*1.7+i.z*9.1),s=smoothstep(.93,1.,r);
        c+=deep*(1.-m)*step(.93,r)*(exp(-dot(f,f)*mix(260.,90.,s))*(1.1+1.5*s)+.10*s*exp(-dot(f,f)*14.))*vec3(.86,.93,1.1)*(.75+.25*sin(tm*4.+r*900.));
        float band=exp(-sq(dot(d,normalize(vec3(.62,-.35,.70)))*3.4));
        c+=deep*(1.-m)*band*vec3(.050,.060,.105)*(.35+1.3*noise(d.xz*.9+d.y*.4))*smoothstep(.0,.25,h);
    }
    float l=length(d-light);
    c+=(1.-.85*clouds)*sunTint*(.22*exp(-l*3.2)+1.5*(1.-smoothstep(.052,.058,l)));
    return c+bolt*vec3(.75,.85,1.1)*(.35+.65*m);
}
void deform(inout vec3 p,inout vec3 n){}
void paint(inout vec3 col,int k,vec3 p,vec3 n,float nl,float a,float grit){}
