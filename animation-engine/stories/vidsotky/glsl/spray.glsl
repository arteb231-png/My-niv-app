in vec2 st;
flat in vec4 attrs;
flat in vec3 world;
out vec4 color;                      // premultiplied: alpha 0 only adds light
void main(){
    int k=int(attrs.z+.5);float a=attrs.y,s=attrs.w,r2=dot(st,st);
    if(k==10){                       // flame: three flat tones cut like a print
        float y=st.y*.5+.5,t=tm*2.1+s*17.;
        float w=(noise(vec2(st.x*.10+s*3.1,y*.16-t*.115))-.5)*1.5*y+(noise(vec2(st.x*.26+s,y*.4-t*.22))-.5)*.7*y;
        float x=st.x+w*.85,shape=1.02*pow(max(0.,1.-y),.62)*smoothstep(-.02,.20,y);
        float d=shape-abs(x)*1.25-.05;
        if(d<0.)discard;
        vec3 c=mix(vec3(1.05,.23,.05),vec3(1.32,.60,.10),smoothstep(.09,.13,d));
        c=mix(c,vec3(1.55,1.18,.50),smoothstep(.26,.31,d));
        float e=smoothstep(0.,.03,d)*a;
        color=vec4(c*e,e*.96);return;
    }
    if(r2>1.)discard;
    if(k==11){float e=a*sq(1.-r2);color=vec4(vec3(1.7,.72,.16)*e,e*.35);return;}               // ember
    if(k==12||k==16){                // smoke, steam and breath: a torn flat shape with a ruled shadow
        vec2 p=st*.17+s*7.3+vec2(.03,-.05)*tm;
        float f=noise(p)*.6+noise(p*2.6)*.28+noise(p*6.)*.12,e=smoothstep(.02,.22,1.-r2-1.15*(f-.30));
        vec3 dark=mix(vec3(.085,.075,.095),vec3(.55,.60,.68),k==16?1.:0.),c=dark+(k==16?.35:.75)*(ambUp*.55+skyGlow*.20*sat(.4+st.y));
        for(int i=0;i<lamps&&i<8;i++){float d=length(lampAt[i].xyz-world);c+=lampTint[i]*.16*sq(sat(1.-d/lampAt[i].w));}
        c*=.82+.18*smoothstep(-.3,.4,st.y-st.x*.3+f-.5);
        e*=a;color=vec4(c*e,e);return;
    }
    if(k==13){float e=a*(1.-abs(st.y))*(1.-st.x*st.x);color=vec4((ambUp*1.5+vec3(.20,.24,.30)+bolt*.6)*e,e*.55);return;}
    if(k==14){float d=abs(sqrt(r2)-.8),e=a*smoothstep(.20,.05,d);color=vec4((ambUp*1.8+.18)*e,e*.7);return;}
    if(k==15){float e=a*sq(1.-r2);color=vec4(vec3(1.,.55,.20)*e,0.);return;}                    // warm halo
    if(k==17){float e=a*sq(1.-r2);color=vec4(vec3(.55,.80,1.15)*e,0.);return;}                  // cold halo of a screen
    if(k==18){float e=a*exp(-r2*3.);color=vec4(vec3(1.,.95,.85)*e,0.);return;}                 // dust in a light shaft
    float e=a*(1.-smoothstep(.45,1.,r2));color=vec4((ambUp*1.6+.2)*e,e);
}
