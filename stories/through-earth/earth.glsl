// Shaft walls, lava, sea and the sliced planet.
void deform(inout vec3 p,inout vec3 n){
    if(p.x>500.){
        vec2 q=p.xz-vec2(1000.,0.);
        float r=length(q),calm=smoothstep(2.,9.,r)*(1.-smoothstep(120.,260.,r));
        p.y+=calm*(.17*sin(.9*q.x+1.7*tm)+.13*sin(.7*q.y-.4*q.x+1.3*tm)+.07*sin(2.1*q.y+1.1*q.x+2.3*tm));
    }
}
float cracks(vec2 uv,float w){
    float a=textureLod(field,uv,0.).g,b=textureLod(field,uv*2.3+.37,0.).g;
    return max(smoothstep(w,0.,abs(a-.5)),.7*smoothstep(w,0.,abs(b-.5)));
}
vec3 lava(vec2 uv){
    float a=textureLod(field,uv+vec2(tm*.004,-tm*.007),0.).r,b=textureLod(field,uv*2.7-vec2(0.,tm*.012),0.).g;
    float f=smoothstep(.3,.72,.62*a+.38*b);
    vec3 c=mix(vec3(.62,.09,.03),vec3(1.12,.36,.04),smoothstep(.1,.5,f));
    c=mix(c,vec3(1.35,.86,.2),smoothstep(.55,.72,f));
    return c;
}
void paint(inout vec3 col,int k,vec3 p,vec3 n,float nl,float a,float grit){
    if(k<80)return;
    vec3 look=normalize(eye-p);
    if(dot(n,look)<0.)n=-n;
    float face=dot(n,look);
    if(k==80){  // shaft: clay, rock, magma. spot = angle, depth, radius
        vec4 lay=grain<.5?vec4(-84.,-112.,-600.,0.):vec4(-34.,-66.,-600.,0.);
        vec2 uv=vec2(spot.x/6.2831853,spot.y*.0125);
        float w=textureLod(field,uv*vec2(2.,1.),0.).g-.5;
        float y=spot.y+9.*w;
        float band=fract(y*.11+1.6*w),fine=textureLod(field,uv*vec2(3.,5.),0.).g-.5;
        vec3 clay=mix(vec3(.63,.36,.21),vec3(.47,.25,.16),step(.5,band));
        clay=mix(clay,vec3(.78,.52,.3),smoothstep(.06,.03,abs(band-.52)));
        float peb=textureLod(field,uv*vec2(2.,2.6),0.).g;
        clay=mix(clay,vec3(.72,.62,.55),smoothstep(.7,.73,peb));
        float seam=cracks(uv*vec2(1.,1.4),.03);
        vec3 rock=mix(vec3(.33,.36,.52),vec3(.5,.53,.68),step(.5,textureLod(field,uv*vec2(1.,1.7),0.).g+.15*fine));
        rock=mix(rock,vec3(.13,.13,.24),seam);
        vec3 hot=mix(vec3(.15,.045,.085),vec3(.25,.07,.09),step(.52,textureLod(field,uv*vec2(1.,1.2),0.).g));
        float vein=cracks(uv*vec2(1.,1.)+vec2(0.,tm*.006),.026);
        hot=mix(hot,vec3(1.5,.62,.08),vein)+.30*vec3(1.,.2,.04)*cracks(uv*vec2(1.,1.)+vec2(0.,tm*.006),.13);
        float toRock=smoothstep(lay.x+1.2,lay.x-1.2,y),toHot=smoothstep(lay.y+2.,lay.y-6.,y);
        col=mix(mix(clay,rock,toRock),hot,toHot);
        float shade=.5+.5*face;
        col*=mix(shade,1.,toHot*.7);
        col=mix(col,col*vec3(1.1,1.02,.95)*1.25,smoothstep(-9.,0.,spot.y));
    }
    if(k==81){  // sea
        if(n.y<0.)n=-n;
        vec2 q=p.xz-vec2(1000.,0.);
        float r=length(q);
        vec3 h=reflect(-look,n);
        float fr=pow(1.-sat(dot(n,look)),3.);
        col=mix(vec3(.02,.25,.52),vec3(.05,.52,.72),sat(.5+1.4*p.y+.6*(textureLod(field,q*.013,0.).g-.5)*3.));
        col=mix(col,vec3(.42,.78,.97),.55*fr);
        col+=vec3(1.,.93,.75)*1.1*smoothstep(.93,.985,dot(h,sun))*(1.-smoothstep(60.,170.,r));
        float foam=textureLod(field,q*.05+tm*.004,0.).b;
        col=mix(col,vec3(1.,1.02,1.03),smoothstep(.31,.4,p.y+.12*(foam-.5)*2.)*.75);
        float ring=abs(r-3.35-.18*sin(3.*tm)-.35*(foam-.5));
        col=mix(col,vec3(1.03,1.05,1.06),.9*smoothstep(.17,.08,ring));
    }
    if(k==82){  // planet surface. spot = unit direction
        vec3 q=spot;
        float c=.5*sin(2.3*q.x+1.1)*cos(2.9*q.z-.4)+.35*sin(4.1*q.z+2.2*q.y)+.25*cos(5.*q.x-3.*q.y)+.16*sin(9.*q.y+4.*q.x);
        float land=smoothstep(.02,.05,c+2.2*smoothstep(.72,.9,q.y)-1.6*smoothstep(-.6,-.85,q.y));
        vec3 sea=mix(vec3(.06,.36,.72),vec3(.1,.55,.86),smoothstep(-.4,.05,c));
        vec3 ground=mix(vec3(.32,.66,.28),vec3(.72,.66,.34),smoothstep(.2,.55,c));
        ground=mix(ground,vec3(.98,.98,1.02),smoothstep(.83,.87,q.y));
        col=mix(sea,ground,land)*(.5+.62*smoothstep(-.5,.7,nl));
        col+=vec3(.25,.5,.9)*.5*pow(1.-face,3.);
    }
    if(k==83){  // cut through the planet. spot.x = distance from the centre, 0..1
        float r=spot.x+.006*sin(spot.y*23.);
        vec2 uv=vec2(spot.z,spot.y)*.31;
        vec3 mantle=lava(uv);
        mantle=mix(mantle,vec3(.55,.09,.07),smoothstep(.45,.85,r)*.75);
        col=mantle;
        col=mix(col,vec3(1.6,1.05,.32),smoothstep(.36,.33,r));
        col=mix(col,vec3(2.1,1.75,.85),smoothstep(.2,.17,r));
        col=mix(col,vec3(.42,.45,.6),smoothstep(.86,.865,r));
        col=mix(col,vec3(.6,.35,.21),smoothstep(.94,.945,r));
        col=mix(col,ink,.8*(smoothstep(.007,.003,abs(r-.8625))+smoothstep(.006,.003,abs(r-.9425))));
    }
    if(k==84){  // wall of the hollow at the centre
        vec3 d=normalize(spot);
        vec2 uv=vec2(atan(d.z,d.x)/6.2831853*2.,d.y*.45);
        col=lava(uv*vec2(1.,1.1))*vec3(1.05,1.18,1.25);
        col=mix(col,vec3(.24,.06,.08),.7*step(.63,textureLod(field,uv*vec2(1.,1.3)+.21,0.).r));
    }
}
