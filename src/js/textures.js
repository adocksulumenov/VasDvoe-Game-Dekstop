// Процедурные PBR-текстуры: каждый материал — функция surf(uv) -> цвет, высота (м), шероховатость.
import * as THREE from 'three';

const LIB = /* glsl */`
precision highp float; precision highp int;
in vec2 vUv; layout(location=0) out vec4 o;
uniform int uMode; uniform float uMeters; uniform float uPx;
#define PI 3.14159265
float h11(float n){ return fract(sin(n*127.1+3.7)*43758.5453); }
float h21(vec2 p){ p=fract(p*vec2(234.34,435.345)); p+=dot(p,p+34.23); return fract(p.x*p.y); }
vec2 h22(vec2 p){ float n=h21(p); return vec2(n,h21(p+n+17.3)); }
float ns(vec2 p, vec2 per){ vec2 i=floor(p),f=fract(p); f=f*f*f*(f*(f*6.-15.)+10.);
  vec2 a=mod(i,per),b=mod(i+1.,per);
  return mix(mix(h21(a),h21(vec2(b.x,a.y)),f.x),mix(h21(vec2(a.x,b.y)),h21(b),f.x),f.y); }
float fbm(vec2 uv, vec2 per, int oct){ float s=0.,a=.5,t=0.; for(int i=0;i<oct;i++){ s+=a*ns(uv*per+float(i)*per,per); t+=a; a*=.5; per*=2.; } return s/t; }
float fbmr(vec2 uv, vec2 per, int oct){ float s=0.,a=.5,t=0.; for(int i=0;i<oct;i++){ s+=a*(1.-abs(2.*ns(uv*per+float(i)*per,per)-1.)); t+=a; a*=.5; per*=2.; } return s/t; }
vec3 wor(vec2 uv, vec2 per){ vec2 p=uv*per,i=floor(p),f=fract(p); float a=9.,b=9.,id=0.;
  for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ vec2 g=vec2(x,y); vec2 c=mod(i+g,per); vec2 r=g+h22(c)-f; float d=dot(r,r); if(d<a){b=a;a=d;id=h21(c+7.);} else if(d<b)b=d; }
  return vec3(sqrt(a),sqrt(b),id); }
float ss(float a,float b,float x){ return smoothstep(a,b,x); }
// волокна дерева вдоль v
float grain(vec2 uv, float seed, vec2 k){ float w=fbm(uv+seed,vec2(6.,2.),3); float r=sin((uv.x*k.x+w*3.5+seed*9.)*2.*PI)*.5+.5;
  float f=fbm(uv+seed*.37,vec2(k.y,6.),3); return r*.55+f*.45; }
// доски вдоль v: x — расстояние до щели (м), y — id, z — локальный u
vec3 planks(vec2 uv,float n,float jn){ float u=uv.x*n,i=floor(u),f=fract(u); float r=h11(i+3.); float v=uv.y*jn+r; float jd=abs(fract(v+.5)-.5)/max(jn,1.)*uMeters;
  float id=h11(i*7.+mod(floor(v),max(jn,1.))*13.); float d=min(f,1.-f)/n*uMeters; if(jn>.5) d=min(d,jd); return vec3(d,id,f); }
`;

const MATS = {
  floor: { m: 2, px: 2048, code: `
void surf(vec2 uv,out vec3 c,out float h,out float r){
  vec3 p=planks(uv,12.,1.); float g=grain(uv,p.y,vec2(40.,220.));
  vec3 wood=mix(vec3(.16,.085,.045),vec3(.34,.2,.11),g)*(.7+.6*p.y);
  float wear=fbm(uv,vec2(4.,3.),5)+.25*fbm(uv,vec2(40.,8.),3)-.12*g; float edge=ss(.02,.0,p.x);
  float paint=ss(.52,.60,wear+edge*.10-(p.y-.5)*.1);  paint=1.-paint;
  vec3 pc=vec3(.215,.075,.035)*(.82+.4*p.y)*(.85+.3*fbm(uv,vec2(9.),4));
  c=mix(wood,pc,paint); float gap=ss(.0045,.0012,p.x); 
  float dirt=ss(.45,.8,fbm(uv,vec2(7.),5)); c*=1.-.45*dirt; c*=1.-.85*gap; c*=1.-.35*ss(.02,.0,p.x);
  float scr=ss(.80,.86,fbmr(uv,vec2(5.,2.),4)); c=mix(c,c*1.3+.01,scr*.3);
  vec2 nq=vec2(fract(uv.x*12.*2.)-.5,(fract(uv.y*4.)-.5)*8.*.75); float nail=ss(.09,.05,length(nq*vec2(.75,1.)));
  c=mix(c,vec3(.05,.045,.04),nail);
  h=-gap*.004+paint*.00035+g*.00035-ss(.012,.0,p.x)*.0012+p.y*.0006-nail*.0008;
  r=mix(.72,.30+.22*fbm(uv,vec2(12.),4),paint); r=mix(r,.9,max(gap,dirt*.45)); }` },
  wallTeal: { m: 2, px: 2048, code: `
void surf(vec2 uv,out vec3 c,out float h,out float r){
  vec3 p=planks(uv,16.,0.); float g=grain(uv,p.y,vec2(40.,160.)); float gr=ss(.006,.0,p.x);
  float drip=fbm(uv,vec2(60.,4.),4); float n=fbm(uv,vec2(5.,6.),6);
  float chip=ss(.70,.725,n+.10*fbm(uv,vec2(40.),3)+gr*.05+.05*ss(.55,.0,uv.y)); 
  vec3 paint=vec3(.075,.165,.150)*(.85+.25*p.y)*(.8+.4*fbm(uv,vec2(8.,4.),4)); vec3 under=mix(vec3(.20,.20,.16),vec3(.17,.115,.072)*(.5+.8*g),ss(.715,.745,n+.1*fbm(uv,vec2(40.),3)));
  c=mix(paint,under,chip); c*=1.-.7*gr; c*=1.-.4*ss(.52,.75,drip)*ss(.35,.7,fbm(uv,vec2(3.),3));
  h=-gr*.004-chip*.0009+g*.00025+.0006*fbm(uv,vec2(24.),3); r=mix(.32+.28*fbm(uv,vec2(14.,10.),4),.85,chip); r=mix(r,.8,gr); }` },
  wallCream: { m: 2, px: 2048, code: `
void surf(vec2 uv,out vec3 c,out float h,out float r){
  vec3 p=planks(uv,16.,0.); float g=grain(uv,p.y,vec2(40.,160.)); float gr=ss(.006,.0,p.x);
  float n=fbm(uv,vec2(4.,5.),6); float chip=ss(.745,.765,n+.10*fbm(uv,vec2(48.),3)+gr*.03);
  vec3 paint=vec3(.40,.385,.325)*(.9+.12*p.y)*(.86+.24*fbm(uv,vec2(6.,3.),4));
  float st=ss(.5,.72,fbm(uv+.3,vec2(3.,2.),5)); float ring=ss(.03,.0,abs(fbm(uv+.3,vec2(3.,2.),5)-.56)); paint=mix(paint,paint*vec3(.72,.58,.38),st*.6+ring*.35);
  float cr=ss(.965,.99,fbmr(uv,vec2(9.,7.),5)); paint*=1.-.5*cr;
  c=mix(paint,vec3(.17,.12,.08)*(.6+.8*g),chip); c*=1.-.62*gr; c*=.62+.5*fbm(uv+.7,vec2(2.,2.),5);
  h=-gr*.004-chip*.0009-cr*.0005+g*.0003+.0006*fbm(uv,vec2(30.),3); r=.72+.18*fbm(uv,vec2(10.),3); }` },
  wood: { m: 1, px: 1024, code: `
void surf(vec2 uv,out vec3 c,out float h,out float r){
  float g=grain(uv,.3,vec2(14.,120.)); float f=fbm(uv,vec2(200.,6.),3);
  c=mix(vec3(.13,.062,.028),vec3(.36,.19,.09),g*.75+f*.25); c*=.75+.5*fbm(uv,vec2(4.),4);
  float w=ss(.62,.72,fbm(uv,vec2(6.,4.),5)); c=mix(c,c*1.45+.02,w*.45); float s=ss(.84,.9,fbmr(uv+.2,vec2(4.),4)); c*=1.-.35*s;
  h=g*.0004+f*.0003-s*.0004; r=.38+.25*w+.15*f; }` },
  crate: { m: 1, px: 1024, code: `
void surf(vec2 uv,out vec3 c,out float h,out float r){
  vec3 p=planks(uv,8.,0.); float g=grain(uv,p.y,vec2(16.,140.)); float gr=ss(.006,.001,p.x); 
  c=mix(vec3(.30,.20,.115),vec3(.56,.42,.27),g)*(.7+.5*p.y); c*=.65+.55*fbm(uv,vec2(5.),5);
  vec3 w=wor(uv,vec2(4.,3.)); float kn=ss(.16,.05,w.x)*step(.6,w.z); c=mix(c,vec3(.10,.05,.025),kn*.8); c*=1.-.8*gr;
  h=g*.0008-gr*.004-kn*.0005; r=.82; }` },
  siding: { m: 2, px: 2048, code: `
void surf(vec2 uv,out vec3 c,out float h,out float r){
  uv=uv.yx; vec3 p=planks(uv,14.,1.); float g=grain(uv,p.y,vec2(28.,220.)); float gr=ss(.006,.0,p.x);
  float n=fbm(uv,vec2(22.,9.),6)+.22*fbm(uv,vec2(160.,9.),3)+.10*(p.y-.5); float chip=ss(.72,.78,n+.10*gr+.05*ss(.02,.0,p.x));
  vec3 paint=vec3(.07,.135,.19)*(.75+.5*p.y)*(.8+.4*fbm(uv,vec2(8.),4)); vec3 wd=mix(vec3(.15,.13,.115),vec3(.36,.33,.30),g)*(.7+.5*p.y);
  c=mix(paint,wd,chip); c*=1.-.85*gr; float lap=p.z; 
  h=lap*.008-gr*.006-chip*.0008+g*.0009*chip; r=mix(.55,.92,chip); }` },
  steel: { m: 1, px: 1024, code: `
void surf(vec2 uv,out vec3 c,out float h,out float r){
  float n=fbm(uv,vec2(6.),6); float s=fbmr(uv,vec2(3.,5.),5); c=vec3(.42,.42,.43)*(.55+.6*n); float ru=ss(.60,.72,fbm(uv+.4,vec2(5.),6)); c=mix(c,vec3(.20,.085,.035)*(.6+n),ru*.8);
  float sc=ss(.93,.97,s); c+=sc*.08; h=n*.0004+ru*.0006*fbm(uv,vec2(64.),2)-sc*.0002; r=.34+.25*n+ru*.35; }` },
  paintMetal: { m: 1, px: 1024, code: `
void surf(vec2 uv,out vec3 c,out float h,out float r){
  float n=fbm(uv,vec2(5.),6); float d=fbm(uv,vec2(48.),3); vec3 w=wor(uv,vec2(70.)); float chip=ss(.68,.70,n+.12*d);
  float ha=ss(.0,.9,w.x); c=vec3(.75)*(.8+.35*fbm(uv,vec2(7.),4)); float st=ss(.5,.75,fbm(uv,vec2(30.,3.),4)); c*=1.-.35*st*fbm(uv,vec2(3.),3);
  vec3 ru=mix(vec3(.10,.09,.085),vec3(.30,.12,.045),ss(.4,.6,d)); c=mix(c,ru,chip); 
  h=-chip*.0006+ha*.00022; r=mix(.36+.2*n,.85,chip); }` },
  cloth: { m: .5, px: 1024, code: `
void surf(vec2 uv,out vec3 c,out float h,out float r){
  vec2 q=uv*240.; float a=sin(q.x*2.*PI)*.5+.5,b=sin(q.y*2.*PI)*.5+.5; float chk=step(.5,fract((floor(q.x)+floor(q.y))*.5)); float w=mix(a,b,chk);
  float n=fbm(uv,vec2(4.),5),f=fbm(uv,vec2(160.),2); c=vec3(.72)*(.55+.4*w)*(.7+.55*n)*(.85+.3*f); 
  float fold=fbm(uv,vec2(3.,2.),4); h=w*.00016+fold*.012+f*.0005; r=.95; }` },
  felt: { m: .5, px: 1024, code: `
void surf(vec2 uv,out vec3 c,out float h,out float r){ float n=fbm(uv,vec2(5.),5),f=fbmr(uv,vec2(60.),4); c=vec3(.7)*(.55+.45*f)*(.7+.5*n); h=f*.0016+n*.006; r=1.; }` },
  snow: { m: 4, px: 2048, code: `
void surf(vec2 uv,out vec3 c,out float h,out float r){
  float s=fbm(uv+.05*fbm(uv,vec2(4.),3),vec2(5.,14.),6); float rp=fbmr(uv+.03*fbm(uv,vec2(6.),3),vec2(4.,16.),4); float f=fbm(uv,vec2(190.),3); 
  c=mix(vec3(.72,.79,.88),vec3(.90,.93,.96),s*.6+f*.4); h=s*.06+rp*.022+f*.004; r=.62+.3*f; }` },
  concrete: { m: 2, px: 2048, code: `
void surf(vec2 uv,out vec3 c,out float h,out float r){
  float n=fbm(uv,vec2(5.),7),f=fbm(uv,vec2(120.),3); float oil=ss(.54,.66,fbm(uv+.21,vec2(3.),5)); float cr=ss(.975,.995,fbmr(uv,vec2(4.),6));
  c=vec3(.30,.29,.27)*(.55+.7*n)*(.85+.3*f); c=mix(c,vec3(.035,.03,.025),oil*.8); c*=1.-.7*cr; h=n*.004+f*.0008-cr*.002; r=mix(.88,.18+.1*f,oil); }` },
  oilcloth: { m: .8, px: 1024, code: `
void surf(vec2 uv,out vec3 c,out float h,out float r){
  vec2 q=uv*8.; vec2 i=floor(q),f=fract(q)-.5; float ck=mod(i.x+i.y,2.); float ck2=(mod(i.x,2.)+mod(i.y,2.))*.5; c=mix(vec3(.62,.58,.47),vec3(.30,.05,.04),ck2);
  float a=atan(f.y,f.x),l=length(f); float fl=ss(.02,.0,l-.22*(.6+.4*cos(a*5.))); if(ck<.5&&ck2<.25) c=mix(c,vec3(.11,.20,.24),fl);
  if(ck<.5&&ck2<.25) c=mix(c,vec3(.62,.38,.08),ss(.07,.05,l)); float n=fbm(uv,vec2(5.),5); c*=.65+.5*n; float w=ss(.62,.7,n+.1*fbm(uv,vec2(50.),2)); c=mix(c,vec3(.42,.38,.31),w*.5);
  h=n*.0015+.0003*fbm(uv,vec2(90.),2); r=.28+.3*n; }` },
  rug: { m: 1, px: 1024, clamp: 1, code: `
float dia(vec2 p,float s){ return abs(p.x)+abs(p.y)-s; }
void surf(vec2 uv,out vec3 c,out float h,out float r){
  vec2 P=(uv-.5)*vec2(2.,1.3); vec2 px=floor(P*110.)/110.; vec2 a=abs(px); vec2 e=vec2(1.,.65)-a; float ed=min(e.x,e.y);
  vec3 red=vec3(.27,.022,.026),dk=vec3(.028,.018,.032),cr=vec3(.55,.42,.25),bl=vec3(.035,.075,.15),gd=vec3(.42,.22,.05);
  c=red; float t=a.x*1.0+a.y;
  float m=dia(a*vec2(.72,1.),.36); c=m<0.?dk:c; if(abs(m)<.014) c=cr; m=dia(a*vec2(.72,1.),.27); if(m<0.) c=red; if(abs(m)<.010) c=gd;
  float ang=atan(px.y*1.1,px.x*.8),l=length(px*vec2(.8,1.1)); float ros=l-.15*(.72+.28*cos(ang*8.)); if(ros<0.) c=cr; ros=l-.10*(.72+.28*cos(ang*8.+PI)); if(ros<0.) c=bl; if(l<.035) c=cr;
  vec2 g=abs(fract(px*vec2(7.,7.))-.5); float md=dia(g,.20); if(m>.12&&ed>.17){ if(md<0.) c=mix(dk,bl,.5); if(md<-.09) c=cr; if(abs(md-.07)<.022) c=gd*.6; }
  vec2 cn=e-vec2(.17); float cd=cn.x*.72+cn.y-.24; if(cd<0.&&ed>.16){ c=dk; if(abs(cd)<.016)c=cr; vec2 q=abs(fract(px*11.)-.5); if(q.x+q.y<.22)c=red*1.2; }
  if(ed<.165){ c=dk; float s=e.x<e.y?px.y:px.x; float k=abs(fract(s*7.)-.5); float b=ed-.085; float w=k*.16-.04; if(abs(b)<.045) { c=red; if(abs(b)<w) c=cr; if(abs(b)<w-.022) c=bl; } if(ed<.03) c=red*.6; if(abs(ed-.036)<.006||abs(ed-.142)<.006) c=gd; }
  float n=fbm(uv,vec2(150.,150.),2),b=fbm(uv,vec2(5.),4); c*=(.55+.7*n)*(.7+.5*b); h=n*.003; r=1.; }` },
  runner: { m: 1, px: 1024, code: `
void surf(vec2 uv,out vec3 c,out float h,out float r){
  float x=abs(uv.x-.5)*2.; c=vec3(.21,.028,.026); if(x>.72) c=vec3(.03,.075,.045); if(abs(x-.72)<.02||abs(x-.80)<.012||abs(x-.93)<.02) c=vec3(.42,.32,.14);
  vec2 q=vec2(uv.x-.5,(fract(uv.y*3.)-.5)*.333); float d=abs(q.x)+abs(q.y)*1.4; if(abs(d-.13)<.012) c=vec3(.42,.32,.14); if(d<.06) c=vec3(.03,.06,.05);
  float n=fbm(uv,vec2(150.),2),b=fbm(uv,vec2(4.),5); c*=(.5+.8*n)*(.55+.6*b); float w=ss(.35,.0,x)*ss(.4,.7,b); c=mix(c,vec3(.15,.11,.08)*(.5+n),w*.55); h=n*.003+b*.004; r=1.; }` },
  frost: { m: 1, px: 1024, code: `
void surf(vec2 uv,out vec3 c,out float h,out float r){
  vec2 q0=uv+.035*vec2(fbm(uv,vec2(5.),4),fbm(uv+.5,vec2(5.),4)); float f=0.; float per=4.,a=1.;
  for(int o1=0;o1<3;o1++){ vec2 P=q0*per,I=floor(P); for(int y=-2;y<=2;y++)for(int x=-2;x<=2;x++){ vec2 c=mod(I+vec2(x,y),per); vec2 rr=h22(c+float(o1)*19.); vec2 d=P-(I+vec2(x,y)+rr); float an=6.283*h21(c+3.3+float(o1)); 
      for(int k=0;k<3;k++){ float t2=an+float(k)*2.094+.4*rr.x; vec2 e=vec2(cos(t2),sin(t2)); float L=1.15+.7*rr.y; float u=dot(d,e)/L,w=dot(d,vec2(-e.y,e.x)); w+=.10*sin(u*5.+rr.x*6.); if(u<0.||u>1.) continue; float aw=abs(w); float env=(1.-u)*.42*smoothstep(0.,.12,u); 
        float sp=smoothstep(.028,.0,aw)*(1.-u); float ph=(u*L-aw*.85)*13.; float bar=smoothstep(.34,.0,abs(fract(ph)-.5))*smoothstep(env,env*.25,aw)*(1.-u*.6); float ph2=(u*L*1.+aw*1.4)*42.; bar*=.65+.5*smoothstep(.4,.0,abs(fract(ph2)-.5)); f=max(f,a*max(sp,bar*.85)); } } per*=2.; a*=.72; }
  float n=fbm(uv,vec2(4.),5); float t=clamp(f*.8+n*n*.55+.10*fbm(uv,vec2(120.),2),0.,1.); c=vec3(t); h=t*.003; r=.25+.5*t; }` },
  paper: { m: .4, px: 512, code: `
void surf(vec2 uv,out vec3 c,out float h,out float r){ float n=fbm(uv,vec2(4.),6),f=fbm(uv,vec2(90.),2); c=vec3(.62,.55,.42)*(.75+.35*n)*(.92+.12*f); h=n*.002+f*.0002; r=.9; }` },
};

const TAIL = /* glsl */`
void main(){ vec3 c; float h,r; surf(vUv,c,h,r);
  if(uMode==0){ o=vec4(clamp(c,0.,1.),1.); }
  else if(uMode==1){ float e=1./uPx; vec3 k; float hx,hy,q; surf(vUv+vec2(e,0.),k,hx,q); surf(vUv+vec2(0.,e),k,hy,q);
    vec2 s=vec2(hx-h,hy-h)/(e*uMeters); vec3 n=normalize(vec3(-s,1.)); o=vec4(n*.5+.5,1.); }
  else o=vec4(1.,clamp(r,.04,1.),0.,1.); }`;

export const TEX = {};
export async function makeTextures(renderer, onStep, quality = 1) {
  const tri = new THREE.BufferGeometry();
  tri.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
  const cam = new THREE.Camera(); const scene = new THREE.Scene(); const mesh = new THREE.Mesh(tri); mesh.frustumCulled = false; scene.add(mesh);
  const aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const names = Object.keys(MATS); const mats = {};
  for (const k of names) {
    mats[k] = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false,
      vertexShader: 'in vec3 position; out vec2 vUv; void main(){ vUv=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }',
      fragmentShader: LIB + MATS[k].code + TAIL, uniforms: { uMode: { value: 0 }, uMeters: { value: MATS[k].m }, uPx: { value: MATS[k].px } } });
  }
  // параллельная компиляция всех шейдеров сразу
  const pre = new THREE.Scene(); for (const k of names) { const m = new THREE.Mesh(tri, mats[k]); m.frustumCulled = false; pre.add(m); }
  await renderer.compileAsync(pre, cam);
  let i = 0;
  for (const k of names) {
    const d = MATS[k]; const px = Math.max(256, d.px * quality); const out = { m: d.m };
    ['map', 'normal', 'rough'].forEach((n, mode) => {
      const rt = new THREE.WebGLRenderTarget(px, px, { depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, anisotropy: aniso,
        wrapS: d.clamp ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping, wrapT: d.clamp ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping, colorSpace: mode === 0 ? THREE.SRGBColorSpace : THREE.NoColorSpace });
      mats[k].uniforms.uMode.value = mode; mats[k].uniforms.uPx.value = px; mesh.material = mats[k];
      renderer.setRenderTarget(rt); renderer.render(scene, cam); out[n] = rt.texture;
    });
    TEX[k] = out; mats[k].dispose();
    if (++i % 3 === 0) { onStep && onStep(i / names.length); await new Promise(r => setTimeout(r)); }
  }
  renderer.setRenderTarget(null);
}

// Канвас-текстуры: бумага, карты, таблички
export function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); draw(g, w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
