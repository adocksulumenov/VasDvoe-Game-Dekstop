// Общий патч стандартного материала: GI из зондов по комнатам, иней, снег, искры.
import * as THREE from 'three';
import { TEX } from './textures.js';

export const MAXR = 7;
export const U = {
  uGI: { value: null }, uGISize: { value: new THREE.Vector3(1, 1, 1) },
  uRMin: { value: Array.from({ length: MAXR }, () => new THREE.Vector3(9e3, 9e3, 9e3)) },
  uRMax: { value: Array.from({ length: MAXR }, () => new THREE.Vector3(9e3, 9e3, 9e3)) },
  uRGrid: { value: Array.from({ length: MAXR }, () => new THREE.Vector4(1, 1, 1, 0)) },
  uRLamp: { value: new Array(MAXR).fill(0) },
  uGIOn: { value: 0 }, uMoonGI: { value: 1 }, uGIGain: { value: 1 }, uLampGain: { value: 1.55 },
  uSkyUp: { value: new THREE.Color(.02, .035, .05) }, uSkyDn: { value: new THREE.Color(.012, .02, .03) },
  uLant: { value: new THREE.Vector4(0, 0, 0, 0) },   // позиция фонаря + сила отскока
  uFrost: { value: 0 }, uTime: { value: 0 },
};

const PARS = /* glsl */`
varying vec3 vWP;
uniform highp sampler3D uGI; uniform vec3 uGISize; uniform vec3 uRMin[${MAXR}]; uniform vec3 uRMax[${MAXR}]; uniform vec4 uRGrid[${MAXR}]; uniform float uRLamp[${MAXR}];
uniform float uLampGain; uniform float uGIOn,uMoonGI,uGIGain,uFrost,uTime; uniform vec3 uSkyUp,uSkyDn; uniform vec4 uLant;
float gH3(vec3 p){ p=fract(p*vec3(.1031,.1030,.0973)); p+=dot(p,p.yxz+33.33); return fract((p.x+p.y)*p.z); }
float gN3(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(mix(gH3(i),gH3(i+vec3(1,0,0)),f.x),mix(gH3(i+vec3(0,1,0)),gH3(i+vec3(1,1,0)),f.x),f.y),mix(mix(gH3(i+vec3(0,0,1)),gH3(i+vec3(1,0,1)),f.x),mix(gH3(i+vec3(0,1,1)),gH3(i+vec3(1,1,1)),f.x),f.y),f.z); }
int gRoom(vec3 p){ for(int i=0;i<${MAXR};i++){ if(all(greaterThan(p,uRMin[i]))&&all(lessThan(p,uRMax[i]))) return i; } return -1; }
void gSH(int r, vec3 p, out vec4 R, out vec4 G, out vec4 B){
  vec4 g=uRGrid[r]; vec3 t=clamp((p-uRMin[r])/(uRMax[r]-uRMin[r]),0.,1.); vec3 c=clamp(t*g.xyz,vec3(.5),g.xyz-.5); c.z+=g.w;
  float W=uGISize.x/3.,H=uGISize.y/2.; vec3 inv=1./uGISize;
  float K=uRLamp[r]*uLampGain; R=texture(uGI,(c)*inv)*K; G=texture(uGI,(c+vec3(W,0,0))*inv)*K; B=texture(uGI,(c+vec3(2.*W,0,0))*inv)*K;
  c.y+=H; R+=texture(uGI,(c)*inv)*uMoonGI; G+=texture(uGI,(c+vec3(W,0,0))*inv)*uMoonGI; B+=texture(uGI,(c+vec3(2.*W,0,0))*inv)*uMoonGI; }
vec3 gIrr(vec3 wp, vec3 n, vec3 refl, float rough, out vec3 spec){
  vec3 e; int r=gRoom(wp+n*.14); if(r<0||uGIOn<.5){ e=mix(uSkyDn,uSkyUp,n.y*.5+.5)*3.14159; spec=mix(uSkyDn,uSkyUp,smoothstep(-.3,.5,refl.y)); if(r>=0){ e*=0.; spec*=0.; } }
  else { vec4 R,G,B; gSH(r,wp+n*.14,R,G,B);
    vec4 b=vec4(.886227,1.023328*n.y,1.023328*n.z,1.023328*n.x); e=max(vec3(dot(R,b),dot(G,b),dot(B,b)),0.);
    float k=mix(1.6,.6,rough); vec4 s=vec4(.282095,.488603*k*refl.y,.488603*k*refl.z,.488603*k*refl.x); spec=max(vec3(dot(R,s),dot(G,s),dot(B,s)),0.); }
  vec3 d=uLant.xyz-wp; float q=dot(d,d); vec3 L=vec3(1.,.58,.27)*uLant.w/(1.2+q); e+=L*(.65+.35*dot(n,d)/sqrt(q+.01)); spec+=L*.12; return e*uGIGain; }
`;

const patched = new Map();
export function patch(m, o = {}) {
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP;')
      .replace('#include <worldpos_vertex>', `#include <worldpos_vertex>
        { vec4 q=vec4(transformed,1.);
        #ifdef USE_INSTANCING
          q=instanceMatrix*q;
        #endif
        vWP=(modelMatrix*q).xyz; }`);
    let f = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + PARS);
    f = f.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      vec3 gWN=normalize((vec4(normal,0.)*viewMatrix).xyz); vec3 gGN=normalize((vec4(nonPerturbedNormal,0.)*viewMatrix).xyz); float gGlint=0.;
      ${o.snowTop ? `{ float n=gN3(vWP*3.)*.6+gN3(vWP*11.)*.3+gN3(vWP*40.)*.1; float s=smoothstep(${(o.snowTop === true ? .55 : o.snowTop).toFixed(2)},${((o.snowTop === true ? .55 : o.snowTop) + .22).toFixed(2)},gGN.y*.75+n*.5);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.80,.86,.93),s); roughnessFactor=mix(roughnessFactor,.8,s); metalnessFactor*=1.-s; normal=normalize(mix(normal,nonPerturbedNormal,s*.7)); gGlint=s; }` : ''}
      ${o.snow ? 'gGlint=1.;' : ''}
      ${o.noFrost ? "if(false){" : "if(uFrost>0.&&vWP.x>-2.74&&abs(vWP.z)<5.6){"} float n=gN3(vWP*2.2)*.55+gN3(vWP*7.)*.3+gN3(vWP*26.)*.15; float d=vWP.x+2.6; float R=uFrost*19.; float k=smoothstep(R,R-3.5,d+(n-.5)*5.); float low=smoothstep(2.4,.0,vWP.y); 
        k*=smoothstep(.66,.36,gN3(vWP*1.3+7.)*.5+n*.6-low*.16+.04+.10*(1.-k)); float cr=gN3(vWP*90.); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.52,.68,.86)*(.70+.40*cr),k*.80); roughnessFactor=mix(roughnessFactor,.45+.4*cr,k*.8); metalnessFactor*=1.-k; gGlint=max(gGlint,k*.8); }`);
    f = f.replace('#include <lights_fragment_begin>', `#include <lights_fragment_begin>
      { vec3 rs; vec3 V=normalize(cameraPosition-vWP); irradiance+=gIrr(vWP,gWN,reflect(-V,gWN),roughnessFactor,rs); radiance+=rs; }`);
    f = f.replace('#include <opaque_fragment>', `
      if(gGlint>.01){ vec3 V=normalize(cameraPosition-vWP); float dst=length(cameraPosition-vWP); float sc=exp2(floor(log2(clamp(260./max(dst,.6),12.,300.)))); vec3 q=floor(vWP*sc); float a=gH3(q),b=gH3(q+31.7); 
        float s=smoothstep(.985,1.,a)*pow(max(0.,sin(b*40.+dot(V,vec3(17.,23.,19.))*3.+uTime*.15)),12.); outgoingLight+=(reflectedLight.directDiffuse*7.+reflectedLight.indirectDiffuse*2.5)*s*gGlint; }
      #include <opaque_fragment>`);
    if (o.frag) f = o.frag(f, sh);
    sh.fragmentShader = f;
  };
  m.customProgramCacheKey = () => 'p' + (o.snowTop || 0) + (o.snow ? 1 : 0) + (o.noFrost ? 'n' : '') + (o.key || '');
  return m;
}

const cache = {};
// mat('wood',{color,rough,metal,n,snowTop})
export function mat(name, o = {}) {
  const key = name + JSON.stringify(o, (k, v) => (v && v.isTexture ? "t" + v.id : v)); if (cache[key]) return cache[key];
  const t = TEX[name];
  const m = new THREE.MeshStandardMaterial({ color: o.color ?? 0xffffff, roughness: o.rough ?? 1, metalness: o.metal ?? 0, side: o.side ?? THREE.FrontSide });
  if (t) { m.map = t.map; m.normalMap = t.normal; m.roughnessMap = t.rough; m.normalScale.setScalar(o.n ?? 1); m.userData.meters = t.m; }
  if (o.map) { m.map = o.map; m.userData.meters = 0; }
  if (o.emissive) { m.emissive.set(o.emissive); m.emissiveIntensity = o.ei ?? 1; }
  if (o.vc) m.vertexColors = true;
  m.shadowSide = THREE.DoubleSide;
  if (o.transparent) { m.transparent = true; m.opacity = o.opacity ?? 1; m.depthWrite = false; }
  patch(m, o); return cache[key] = m;
}
export function flat(color, o = {}) { return mat('_', { color, rough: o.rough ?? .6, ...o }); }
const gl = {};
export function glow(color, k = 1) { const id = color + '_' + k; if (gl[id]) return gl[id]; const m = new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k) }); m.userData.glow = true; return gl[id] = m; }
