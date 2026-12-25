// Soft shade where surfaces meet: under furniture, in corners, between leaves. Half size, 4x4 pattern, smoothed by ink.frag.
in vec2 uv;
out vec4 color;
uniform sampler2D source,info;
void main(){
    float d=textureLod(source,uv,0.).a;
    vec4 g=textureLod(info,uv,0.);
    if(d>75.||g.w<1.){color=vec4(1.);return;}
    vec3 n=normalize(g.xyz),v=ray(uv),p=eye+v*d;
    if(dot(n,v)>0.)n=-n;
    p+=n*.004*d;
    ivec2 cell=ivec2(gl_FragCoord.xy)&3;
    float turn=6.2832*fract((float(cell.x)*4.+float(cell.y)*7.)/16.+.03);
    float close=0.,wide_=0.;
    for(int i=0;i<16;i++){
        float f=(float(i)+.5)/16.,a=turn+float(i)*2.39996;
        float z=1.-f*.94,r=sqrt(1.-z*z);
        vec3 h=vec3(r*cos(a),r*sin(a),z);
        vec3 t=normalize(abs(n.y)<.9?cross(n,vec3(0.,1.,0.)):cross(n,vec3(1.,0.,0.)));
        vec3 dir=mat3(t,cross(n,t),n)*h;
        float reach=i%2==0?.26:1.15;
        vec3 q=p+dir*reach*(.18+.82*fract(f*7.3+float(cell.y)*.25));
        vec4 c=vp*vec4(q,1.);
        vec2 s=c.xy/c.w*.5+.5;
        if(c.w<=0.||any(greaterThan(abs(s-.5),vec2(.5))))continue;
        float there=length(q-eye),here=textureLod(source,s,0.).a;
        float hit=step(here,there-.006*reach-.0015*d)*smoothstep(reach*2.4,reach*.7,there-here);
        if(i%2==0)close+=hit;else wide_+=hit;
    }
    color=vec4(1.-close/8.,1.-wide_/8.,d,1.);
}
