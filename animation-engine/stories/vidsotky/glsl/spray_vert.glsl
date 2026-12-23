in vec3 center;
in vec4 settings;                    // size, strength, kind, seed
out vec2 st;
flat out vec4 attrs;
flat out vec3 world;
uniform vec3 wind;
void main(){
    st=vec2(gl_VertexID%2,gl_VertexID/2)*2.-1.;
    attrs=settings;world=center;
    float r=settings.x;int k=int(settings.z+.5);
    vec3 side=basis[0],high=basis[1],p;
    if(k==10){                       // a flame stands up and leans with the wind
        vec3 u=normalize(vec3(0.,1.,0.)+wind*.25+.0001*high);side=normalize(cross(u,basis[2]));
        p=center+side*st.x*r*.62+u*(st.y+.72)*r;
    }else if(k==13){                 // rain falls as a streak
        vec3 u=normalize(vec3(0.,1.,0.)-wind*.22);side=normalize(cross(u,eye-center));
        p=center+side*st.x*.0065*(1.+.10*length(eye-center))+u*st.y*r;
    }else if(k==14)p=center+vec3(st.x,0.,st.y)*r;   // a ring on the ground
    else p=center+side*st.x*r+high*st.y*r;
    gl_Position=vp*vec4(p,1.);
}
