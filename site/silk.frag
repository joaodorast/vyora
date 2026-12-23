#version 300 es
precision highp float;
uniform float time;
uniform float layer;
uniform vec2 pointer;
in vec3 position;
in vec3 normal;
in vec2 surface;
out vec4 color;

void main(){
  vec3 view=normalize(vec3(-position.xy*.095,1.));
  vec3 n=normalize(normal);
  if(dot(n,view)<0.) n=-n;
  float u=surface.x, v=surface.y;
  float strand=69.*v+1.9*sin(3.*u+v*4.+time*.55)+.53*sin(17.*v-3.*u+time*.65);
  float aa=1.-smoothstep(.24,.88,fwidth(strand));
  float threads=sin(6.2831853*strand)*aa;
  vec3 tangent=normalize(cross(vec3(1.,.12,0.),n));
  n=normalize(n+.053*tangent*threads);
  vec3 r=reflect(-view,n);
  float fresnel=pow(1.-abs(dot(view,n)),2.2);
  float light=dot(n,normalize(vec3(-.35,.8,.65)))*.5+.5;
  float drift=sin(u*4.+time*.64+v*1.3);
  float g=clamp(.18+.41*light+.17*drift+.17*v+.08*position.z+.19*layer,0.,1.);
  vec3 ink=vec3(.135,.018,.34);
  vec3 amethyst=vec3(.46,.095,.88);
  vec3 lilac=vec3(.91,.80,1.);
  vec3 base=mix(ink,amethyst,smoothstep(.08,.57,g));
  base=mix(base,lilac,smoothstep(.46,1.,g));
  float band=r.y*.7+r.x*.45+.10*sin(time*.8+u*4.)+pointer.x*.12;
  float sheen=.48*exp(-12.*pow(abs(band-.22),2.))+.62*exp(-100.*pow(abs(band+.52),2.));
  float glint=pow(max(0.,dot(r,normalize(vec3(.35,.71,.55)))),22.);
  float edge=smoothstep(.955,1.,abs(v));
  float reflectance=clamp(sheen+.42*fresnel+.38*glint+.22*edge,0.,.96);
  vec3 lit=mix(base,vec3(1.,.97,1.),reflectance);
  lit+=threads*.061+vec3(.14,.12,.10)*aa*pow(max(threads,0.),6.);
  lit+=.023*sin(strand*.82);
  color=vec4(lit,1.);
}
