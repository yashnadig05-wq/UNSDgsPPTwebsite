// GLSL for the opening film. One file per concern: shared helpers, then one fragment shader per kind of shot.
const GLSL_COMMON = `#version 300 es
precision highp float;
uniform vec2 uRes; uniform float uT;
in vec2 s; out vec4 o;               // s: screen position, 0..1, y pointing down
float h1(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,v=0.;for(int i=0;i<4;i++){v+=a*ns(p);p=mat2(1.6,1.2,-1.2,1.6)*p+7.3;a*=.5;}return v;}
float lum(vec3 c){return dot(c,vec3(.299,.587,.114));}
vec3 thermal(float v){                // heat scale used for every temperature map on the site
  vec3 a=vec3(.045,.050,.075),b=vec3(.20,.075,.085),c=vec3(.56,.10,.055),d=vec3(.90,.36,.08),e=vec3(1.,.86,.58);
  return v<.3?mix(a,b,v/.3):v<.58?mix(b,c,(v-.3)/.28):v<.82?mix(c,d,(v-.58)/.24):mix(d,e,(v-.82)/.18);}
`;
const VERT = `#version 300 es
out vec2 s;void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);s=vec2(p.x,1.-p.y);gl_Position=vec4(p*2.-1.,0,1);}`;

const SH = {
// ---------- the sun over the rooftops ----------
sun: GLSL_COMMON + `
uniform sampler2D uA; uniform vec2 uC,uE; uniform float uND,uBloom;
void main(){
  vec2 uv=uC+(s-.5)*uE;
  float k=smoothstep(.98,.5,uv.y);
  uv+=vec2(fbm(uv*vec2(9,22)-vec2(0,uT*.55))-.47,fbm(uv*vec2(11,26)+vec2(4,-uT*.7))-.47)*.0075*k;
  vec3 c=texture(uA,uv).rgb;
  float disc=smoothstep(.80,.97,min(c.g,c.b));
  float gran=fbm(uv*34.+fbm(uv*18.+uT*.02)*2.2+vec2(uT*.04,-uT*.03))*.45+fbm(uv*120.-uT*.05)*.55;
  float lim=smoothstep(.0,.9,smoothstep(.72,1.,min(c.g,c.b)));
  vec3 hot=mix(vec3(.98,.50,.13),vec3(1.,.76,.36),smoothstep(.0,1.,gran))*(.72+.28*lim);
  vec3 day=pow(c,vec3(1.12))*vec3(1.05,.98,.90);
  day=mix(day,vec3(1.,.955,.86),disc);
  vec3 nd=pow(c,vec3(2.3))*vec3(.62,.44,.30);
  nd=mix(nd,hot,disc);
  c=mix(day,nd,uND);
  c+=vec3(1.,.86,.62)*uBloom*uBloom*(.4+disc+.6*uBloom);
  o=vec4(c,1);
}`,
// ---------- falling from orbit to the bridge (real satellite and aerial images) ----------
descent: GLSL_COMMON + `
uniform sampler2D uA,uB,uD,uS; uniform float uW,uHaze,uAer; // uA far, uB near, uD aerial photo, uS smoke
float inside(vec2 u,float f){vec2 e=smoothstep(vec2(0),vec2(f),u)*smoothstep(vec2(0),vec2(f),1.-u);return e.x*e.y;}
void main(){
  float asp=uRes.x/uRes.y; vec2 m=(s-.5)*vec2(asp,1.)*uW/1.78;   // metres from the bridge
  vec2 uf=vec2(.5485,.5)+m/94000.; vec3 c=texture(uA,uf).rgb;
  vec2 un=vec2(.492,.503)+m/18000.; vec3 n=texture(uB,clamp(un,0.,1.)).rgb;
  c=mix(c,n*vec3(.95,.93,.92),inside(un,.10)*smoothstep(60000.,26000.,uW));
  c=pow(c,vec3(1.35))*vec3(1.02,.93,.84);
  vec2 ua=vec2(.49,.47)+m*min(1.,470./uW)/vec2(515.,295.);
  if(uAer>0.){ vec3 a=texture(uD,clamp(ua,0.,1.)).rgb; float w=1.-smoothstep(.02,.075,lum(a));
    float r=fbm(ua*vec2(46,20)+vec2(uT*.10,uT*.05))*.75+fbm(ua*vec2(150,62)-uT*.16)*.25;
    vec3 water=mix(vec3(.135,.165,.132),vec3(.170,.196,.152),r)+vec3(.30,.24,.15)*smoothstep(.9,.0,length(s-vec2(.74,.22)))*(.62+.3*r);
    a=mix(pow(a,vec3(1.15))*vec3(1.06,.97,.86),water,w); c=mix(c,a,uAer); }
  float q=log(uW)*1.7; vec2 cp=(s-.5)*vec2(asp,1.);
  float cl=0.; for(int i=0;i<3;i++){float f=fract(q*.5+float(i)/3.);cl+=smoothstep(.44,.86,fbm(cp*mix(6.,.7,f)+float(i)*9.+uT*.02))*sin(f*3.1416);}
  vec3 hz=vec3(.93,.76,.55); float sm=lum(texture(uS,s).rgb);
  c=mix(c,hz,clamp(cl*uHaze*1.1+sm*uHaze*.5+uHaze*uHaze*.55,0.,.97));
  c*=1.-.35*dot(cp,cp)*.6;
  o=vec4(c,1);
}`,
// ---------- photographs and footage with depth: bridge, street, vendor ----------
scene: GLSL_COMMON + `
uniform sampler2D uA,uD,uK,uF,uS;         // photo, depth, creature (colour over alpha), filmed fire, filmed smoke
uniform vec2 uC,uE,uP; uniform float uDolly,uNight,uHeat,uSky0,uSky1,uDay,uKB0,uKB1;
uniform vec4 uKR; uniform vec2 uKO; uniform float uLit,uRev,uKOn,uKGain,uFront,uFire,uSmoke,uWater,uFlip,uFocus; uniform vec2 uFoc;
vec2 kUV(vec2 uv){vec2 q=(uv-uKR.xy)/uKR.zw; if(uFlip>.5)q.x=1.-q.x; return q;}
vec4 creature(vec2 q,float lod){
  vec2 b=step(vec2(0),q)*step(q,vec2(1)); if(b.x*b.y<.5)return vec4(0);
  q=clamp(q,vec2(.002),vec2(.998));
  vec3 c=textureLod(uK,vec2(q.x,q.y*.5),lod).rgb; float a=textureLod(uK,vec2(q.x,.5+q.y*.5),lod).r;
  return vec4(max(c-.012,0.),smoothstep(.03,.97,a));}
float reveal(vec2 q,out float edge){
  float d=distance(q*vec2(1.,1.),uKO)+(fbm(q*7.-vec2(0,uT*.25))-.47)*.42;
  float m=smoothstep(uRev,uRev-.13,d); edge=m*(1.-m)*4.; return m;}
void main(){
  vec2 v=(s-.5)*uE, uv=uC+v; float d=0.;
  for(int i=0;i<9;i++){ d=mix(d,texture(uD,clamp(uv,0.,1.)).r,.6); uv=uC+(v)/(1.+uDolly*d)+uP*(d-.15); }
  uv=clamp(uv,.001,.999); d=texture(uD,uv).r;
  float far=smoothstep(.55,.0,d);
  float rip=uHeat*mix(.16,1.,smoothstep(.62,.74,uv.y)*far+uDay*0.)*(.4+.6*far);
  vec2 w=vec2(fbm(uv*vec2(24,46)-vec2(0,uT*1.25))-.47,fbm(uv*vec2(20,40)+vec2(3,-uT*1.5))-.47)*.0085*rip;
  uv+=w; vec3 c=texture(uA,uv).rgb; vec3 alb=c;
  float sky=1.-smoothstep(uSky0,uSky1,texture(uD,uv).r);
  float back=1.-smoothstep(uKB0,uKB1,texture(uD,uv).r);
  // daylight grade: dusty, warm highlights, held blacks
  vec3 day=pow(c,vec3(1.18))*mix(vec3(1.05,.965,.86),vec3(1.10,.93,.74),uDay); day=mix(vec3(lum(day)),day,.88);
  day=mix(day,vec3(.93,.77,.57)*(.55+.5*lum(c)),far*(1.-sky*.4)*.26*uDay);
  // night grade: the same photograph, light taken away
  float sm=lum(texture(uS,vec2(s.x,s.y*.9)).rgb), sm2=lum(texture(uS,vec2(1.-s.x,s.y*.8+.1)).rgb);
  vec3 nt=pow(c,vec3(1.55))*vec3(.25,.215,.205);
  vec3 ns_=mix(vec3(.050,.036,.032),vec3(.125,.078,.056),fbm(vec2(uv.x*3.,uv.y*4.)-vec2(uT*.02,uT*.03)));
  nt=mix(nt,ns_,sky);
  c=mix(day,nt,uNight);
  if(uFocus>0.){float f=smoothstep(.10,.95,length((s-uFoc)*vec2(uRes.x/uRes.y,1.)));c*=1.-.72*uFocus*f;}
  if(uKOn>0.){
    float fl=.88+.12*ns(vec2(uT*2.1,3.));
    vec2 q=kUV(uv); q+=vec2(fbm(q*9.-vec2(0,uT*.9))-.47,fbm(q*9.+vec2(5,-uT*1.1))-.47)*.010;
    float e; float m=reveal(q,e); vec4 k=creature(q,0.); vec3 fire=texture(uF,vec2(fract(q.x*1.3+.1),clamp(q.y,0.,1.))).rgb;
    // glow in the air around it
    vec4 g0=creature(clamp(q,.0,1.),4.2), g1=creature(clamp(q,.0,1.),6.), g2=creature(clamp(q*.8+.1,.0,1.),7.);
    float on=uKOn*clamp(uRev*1.1,0.,1.);
    float prox=smoothstep(uRev+.35,uRev-.15,distance(q,uKO));
    vec3 air=(g0.rgb*.28+g1.rgb*.42+g2.rgb*.62)*prox*on*fl*vec3(1.,.72,.5);
    c+=max(sky,back*.6)*air*(.55+1.5*sm*.8)*uKGain;
    // its firelight on the real walls, road and water
    vec2 lq=vec2(q.x,clamp(q.y,.12,.80)); vec3 L=creature(clamp(lq,0.,1.),6.5).rgb*.7+creature(clamp(mix(lq,vec2(.5),.45),0.,1.),7.5).rgb;
    float fall=exp(-2.1*max(length((q-vec2(.5,.45))*vec2(.9,1.))-.28,0.));
    L=vec3(L.r,L.g*.62,L.b*.35); float al=lum(alb); c+=(1.-sky)*(1.-.75*back)*mix(alb,vec3(al),.45)*(.18+al)*L*fall*on*prox*fl*uLit*uKGain;
    if(uWater>0.&&uv.y>uWater&&d<.45){ float wl=(uv.y-uWater); vec2 r=uv; r.y=uWater-wl*1.35; r.x+=(ns(vec2(uv.x*60.,uv.y*330.-uT*1.4))-.5)*.05*(wl*7.+.12);
      vec4 kr=creature(kUV(r),3.2); c+=kr.rgb*.55*smoothstep(.45,.2,d)*on*fl*(.55+.6*ns(vec2(uv.x*40.,uv.y*420.-uT*2.)));}
    // the figure itself, behind the city, with its hands allowed in front
    if(uFront>0.) m*=1.-smoothstep(.60,.78,q.y+(fbm(q*8.-vec2(0,uT*.5))-.47)*.2)*(1.-smoothstep(.17,.25,abs(q.x-.5)));   // the body thins into smoke below the ribs
    float hands=uFront*smoothstep(.56,.74,q.y)*smoothstep(.20,.32,abs(q.x-.5));
    float vis=max(back,hands*smoothstep(.75,.3,d)*step(d,.85));
    vec3 body=k.rgb*(.92+.30*fire)*fl*uKGain; body+=g0.rgb*.16*k.a; body.g+=pow(lum(k.rgb),2.4)*.42; body.b+=pow(lum(k.rgb),4.)*.42; body+=fire*e*k.a*1.2+fire*e*.30*sm;
    float a=k.a*m*vis*uKOn;
    c=c*(1.-a)+body*m*vis*uKOn + fire*e*vis*uKOn*.22;
  }
  // gathering fire and smoke (filmed)
  if(uFire>0.){ vec3 f=texture(uF,vec2(s.x*.9+.05,s.y)).rgb; float mk=back*smoothstep(.25,.75,fbm(s*3.+vec2(0,uT*.12))+uFire*.45-.10); float fl=lum(f); c+=(vec3(1.,.36,.07)*fl*1.25+vec3(0.,.42,.22)*fl*fl*fl)*mk*uFire*.85; }
  float S=uSmoke*(.45*sm+.55*sm2); vec3 sc=mix(vec3(.10,.065,.05),vec3(.36,.15,.06),uKOn*clamp(uRev,0.,1.)*(1.-s.y*.4));
  c=mix(c,sc*(.35+sm),clamp(S*1.5,0.,.93));
  o=vec4(c,1);
}`,
// ---------- the night temperature map ----------
map: GLSL_COMMON + `
uniform sampler2D uA,uD; uniform float uK,uW,uDayN,uSat; uniform vec2 uO;
void main(){
  float asp=uRes.x/uRes.y; vec2 m=(s-.5)*vec2(asp,1.)*uW+uO;         // metres
  vec3 sat=texture(uA,vec2(.5485,.5)+(m+vec2(-1700.,2100.))/94000.).rgb;
  vec2 u=m/vec2(42000.,37500.)+.5; vec4 t=texture(uD,clamp(u,.0,1.)); vec2 in2=step(vec2(0),u)*step(u,vec2(1));
  float mk=smoothstep(.35,.75,t.b)*in2.x*in2.y, v=mix(t.g,t.r,uDayN);
  float l=lum(sat); vec3 base=vec3(l*l)*vec3(.42,.32,.26)*uSat;
  vec3 th=thermal(v)*(.62+.62*l);
  float iso=abs(fract(v*7.)-.5)/max(fwidth(v*7.),1e-4); th+=vec3(1.,.8,.55)*.10*smoothstep(1.3,.0,iso)*step(.05,v);
  float a=smoothstep(0.,1.,clamp(uK*2.-fbm(u*8.)*1.,0.,1.));
  o=vec4(mix(base*uK,th,mk*a),1);
}`,
// ---------- final: join two shots, one ray of sun, haze, grain ----------
post: GLSL_COMMON + `
uniform sampler2D uA,uB,uS; uniform float uMix,uMode,uBlack,uShim,uRay,uGrain; uniform vec4 uRayP; uniform float uRayW;
void main(){
  vec2 asp=vec2(uRes.x/uRes.y,1.);
  vec2 u=s+vec2(fbm(s*asp*vec2(7,13)-vec2(0,uT*.8))-.47,fbm(s*asp*vec2(8,12)+vec2(5,-uT*.9))-.47)*.012*uShim;
  vec2 g=vec2(u.x,1.-u.y);
  vec3 a=texture(uA,g).rgb,c=a;
  if(uMix>0.){
    vec3 b=texture(uB,g).rgb; float sm=lum(texture(uS,vec2(s.x,s.y)).rgb);
    if(uMode<.5){ float n=fbm(s*asp*2.6-vec2(0,uT*.05))*.7+lum(a)*.3; float m=smoothstep(0.,1.,clamp((uMix*1.7-n*.95)/.7,0.,1.)); c=mix(a,b,m); }
    else if(uMode<1.5){ float w=sin(uMix*3.1416); c=mix(a,b,smoothstep(.35,.65,uMix)); c=mix(c,vec3(1.,.93,.79),smoothstep(0.,.9,w)); }
    else { float w=sin(uMix*3.1416); float n=fbm(s*asp*2.2-vec2(0,uT*.10)); float m=smoothstep(.0,.6,uMix*1.6-n); c=mix(a,b,m);
      c=mix(c,vec3(.13,.075,.05)+vec3(.62,.27,.11)*sm*1.1+vec3(.16,.07,.03)*n,clamp(w*(.42+n*.75),0.,.92)); }
  }
  if(uRay>0.){ vec2 p=s*asp,r0=uRayP.xy*asp,r1=uRayP.zw*asp,dr=r1-r0; float L=length(dr); vec2 n=dr/L; float t=dot(p-r0,n), x=abs(dot(p-r0,vec2(-n.y,n.x)));
    float wd=uRayW*(.35+.65*clamp(t/L,0.,1.)); float dust=.55+.75*fbm(p*vec2(9,9)+vec2(uT*.05,-uT*.04));
    float core=exp(-pow(x/wd,2.)*1.1)*.52+exp(-pow(x/(wd*.22),2.))*.16, halo=exp(-x/(wd*2.6))*.16; float end=smoothstep(L+wd*1.1,L-wd*.2,t)*smoothstep(-.2,.15,t+.2);
    c+=vec3(1.,.80,.50)*(core*.62+halo)*dust*end*uRay*(1.-lum(c)*.55);
    float hit=length((p-r1)*vec2(1.,1.9)); c+=vec3(1.,.72,.38)*exp(-hit/uRayW*.9)*.34*uRay; }
  c=c/(1.+max(lum(c)-.86,0.)*.45); c=clamp(c,0.,1.);
  c=mix(c,c*c*(3.-2.*c),.42);
  vec2 e=(s-.5)*vec2(1.05,1.); c*=1.-.50*dot(e,e);
  float gr=h1(floor(s*uRes)+floor(fract(uT)*24.)*17.13)-h1(floor(s*uRes)+floor(fract(uT)*24.)*17.13+91.7); c+=gr*uGrain*(.35+.65*(1.-lum(c)));
  o=vec4(c*(1.-uBlack),1);
}`,
flat: GLSL_COMMON + `uniform vec3 uCol; void main(){o=vec4(uCol,1);}`
};

// ---------- particles: embers, and the creature coming apart into the map ----------
const EMBER_V = `#version 300 es
precision highp float; uniform vec2 uRes; uniform float uT,uAmt,uPx,uWind; uniform vec2 uSrc; out float a; out float w;
float h(float n){return fract(sin(n*127.1)*43758.5453);}
void main(){ float i=float(gl_VertexID); float l=5.+h(i+.3)*7.; float ph=fract(uT/l+h(i)); float z=h(i+9.);
  float x=h(i+floor(uT/l+h(i))*13.7)*1.3-.15; x=mix(x,uSrc.x+(x-.5)*.55,uSrc.y);
  float y=1.12-ph*1.35; x+=sin(uT*(.5+h(i+2.))+i)*.03+sin(ph*9.+i)*.022+uWind*ph*.35;
  gl_Position=vec4(x*2.-1.,1.-y*2.,0,1); float f=.55+.45*sin(uT*(6.+h(i+4.)*6.)+i*3.);
  a=step(h(i+5.),uAmt)*sin(ph*3.1416)*(.35+.65*f); w=z; gl_PointSize=uPx*(1.1+pow(z,5.)*9.); }`;
const EMBER_F = `#version 300 es
precision highp float; in float a; in float w; out vec4 o; void main(){ vec2 p=gl_PointCoord*2.-1.; float r=dot(p,p); float k=exp(-r*(w>.8?2.6:4.5));
  if(k<.03)discard; o=vec4(mix(vec3(1.,.33,.06),vec3(1.,.70,.32),k)*k*a*(w>.8?.35:1.05),0); }`;
const DUST_V = `#version 300 es
precision highp float; uniform vec2 uRes; uniform sampler2D uK,uM; uniform float uT,uQ,uPx,uW,uFade; uniform vec4 uKS; out vec4 c;
float h(float n){uint v=floatBitsToUint(n*1.61803+.7311);v=v*747796405u+2891336453u;v=((v>>((v>>28)+4u))^v)*277803737u;return float((v>>22)^v)/4294967295.;}
vec3 thermal(float v){vec3 a=vec3(.045,.050,.075),b=vec3(.20,.075,.085),c=vec3(.56,.10,.055),d=vec3(.90,.36,.08),e=vec3(1.,.86,.58);
  return v<.3?mix(a,b,v/.3):v<.58?mix(b,c,(v-.3)/.28):v<.82?mix(c,d,(v-.58)/.24):mix(d,e,(v-.82)/.18);}
void main(){ float i=float(gl_VertexID); vec2 q=vec2(h(i),.12+.86*h(i+.71));
  vec3 kc=textureLod(uK,vec2(q.x,q.y*.5),1.).rgb; float ka=textureLod(uK,vec2(q.x,.5+q.y*.5),1.).r;
  vec2 p0=uKS.xy+q*uKS.zw; vec2 m=vec2(h(i+2.13),h(i+3.37)); vec4 t=textureLod(uM,m,0.); 
  vec2 p1=((m-.5)*vec2(42000.,37500.)/uW)/vec2(uRes.x/uRes.y,1.)+.5;
  float dl=h(i+5.)*.45+q.y*.0; float k=clamp((uQ-dl)/.55,0.,1.); float e=k*k*(3.-2.*k); float mid=sin(e*3.1416);
  vec2 sw=vec2(sin(p0.y*9.+uT*.6+h(i+7.)*2.)+sin(p0.x*13.-uT*.4),-1.3+cos(p0.x*11.+uT*.5))*.075*mid*(.4+h(i+6.));
  vec2 p=mix(p0,p1,e)+sw; float ok=mix(smoothstep(.12,.5,ka)*smoothstep(.05,.25,max(kc.r,kc.g)),smoothstep(.4,.7,t.b),e);
  vec3 col=mix(kc*1.5,thermal(t.g)*1.7+.02,e)*(.7+.6*h(i+11.)); float in0=smoothstep(0.,.10,uQ);
  c=vec4(col*ok*in0*(1.-uFade),0); gl_Position=vec4(p.x*2.-1.,1.-p.y*2.,0,1); gl_PointSize=uPx*(1.5+2.6*pow(h(i+8.),2.)); }`;
const DUST_F = `#version 300 es
precision highp float; in vec4 c; out vec4 o; void main(){vec2 p=gl_PointCoord*2.-1.;float k=exp(-dot(p,p)*2.4);o=vec4(c.rgb*k,0);}`;
