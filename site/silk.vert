#version 300 es
precision highp float;
uniform float time;
uniform vec2 pointer;
uniform float layer;
uniform float narrow;
layout(location=0) in vec2 uv;
out vec3 position;
out vec3 normal;
out vec2 surface;

// Uma faixa contínua com seção toroidal achatada. As dobras viajam pela
// superfície, enquanto o centro e a torção seguem fases diferentes.
vec3 ribbon(float u,float v){
  float t=time*0.53;
  float s=u*3.14159265;
  float a=s*1.16 - t*.73 + layer*2.65;
  float b=s*.73 + t*.63 + layer*3.5;
  float twist=0.62+1.28*sin(b)+.40*cos(a*1.35)+.28*pointer.y;
  float width=.82+.16*cos(a*.9)+.1*sin(t+s);
  float r=v*width;
  float pleat=.065*sin(8.*v+a)+.038*sin(15.*v-b)+.013*sin(27.*v+a);
  float y=-.28+.34*sin(s*1.06+t*.72)+.12*sin(a*1.8)+.35*u;
  if(layer>0.5) y=-.22+.36*cos(s*1.15-t*.64)+.18*sin(b)+.13*u;
  float z=.35*cos(b)+.2*sin(a)-layer*1.23;
  float x=u*(2.4-narrow*.95)+.22*sin(b)+.25*r*cos(a);
  y+=r*cos(twist)+(.32*v*v+pleat)*sin(twist);
  z+=r*sin(twist)-(.32*v*v+pleat)*cos(twist);
  x+=pointer.x*.10*z;
  y+=pointer.y*.095*z;
  return vec3(x,y,z);
}

void main(){
  vec3 p=ribbon(uv.x,uv.y);
  vec3 du=ribbon(uv.x+.001,uv.y)-p;
  vec3 dv=ribbon(uv.x,uv.y+.001)-p;
  normal=normalize(cross(du,dv));
  position=p;
  surface=uv;
  float w=1.-p.z*.10;
  gl_Position=vec4(p.x/(2.4-narrow*.95),p.y,-p.z*.22,w);
}
