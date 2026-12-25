// Постобработка: MSAA HDR -> AO + объёмный свет (1/2) -> bloom -> AgX, зерно, иней.
import * as THREE from 'three';
import { TEX } from './textures.js';

const VS = 'out vec2 v; void main(){ v=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }';
const HF = { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter };
const NC = 5;
export class Post {
  constructor(renderer, scene, camera) {
    this.r = renderer; this.scene = scene; this.cam = camera; this.q = 1; this.ms = 4;
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); this.fs = new THREE.Mesh(g); this.fs.frustumCulled = false; this.fsS = new THREE.Scene(); this.fsS.add(this.fs); this.fsC = new THREE.Camera();
    const M = (f, u, d) => new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: VS, fragmentShader: 'precision highp float; in vec2 v; layout(location=0) out vec4 o;\n' + f, uniforms: u, depthTest: false, depthWrite: false, defines: d || {} });
    const V = x => ({ value: x }); const REC = `uniform sampler2D uD; uniform mat4 uIP,uIV; uniform vec2 uPx; uniform float uN,uFr; vec3 vp(vec2 uv){ float z=texture(uD,uv).r; vec4 p=uIP*vec4(vec3(uv,z)*2.-1.,1.); return p.xyz/p.w; } float lz(vec2 uv){ float z=texture(uD,uv).r*2.-1.; return 2.*uN*uFr/(uFr+uN-z*(uFr-uN)); } float ign(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); }\n`;
    const dep = this.dep = { uD: V(null), uIP: V(new THREE.Matrix4()), uIV: V(new THREE.Matrix4()), uPx: V(new THREE.Vector2()), uN: V(.05), uFr: V(400) };
    this.ao = M(REC + `uniform float uR,uPS; void main(){ vec3 p=vp(v); if(-p.z>uFr*.7){ o=vec4(1.); return; } vec3 l=vp(v-vec2(uPx.x,0.)),r=vp(v+vec2(uPx.x,0.)),b=vp(v-vec2(0.,uPx.y)),t=vp(v+vec2(0.,uPx.y)); vec3 dx=abs(l.z-p.z)<abs(r.z-p.z)?p-l:r-p; vec3 dy=abs(b.z-p.z)<abs(t.z-p.z)?p-b:t-p; vec3 n=normalize(cross(dx,dy)); 
      float a=0.; float ph=ign(gl_FragCoord.xy)*6.2832; float rad=clamp(uR*uPS/-p.z,.004,.16); for(int i=0;i<16;i++){ float q=(float(i)+.5)/16.; float an=ph+float(i)*2.39996*1.; vec2 d=vec2(cos(an),sin(an))*rad*q; d.x*=uPx.x/uPx.y; vec3 s=vp(v+d)-p; float dd=dot(s,s); float f=max(0.,1.-dd/(uR*uR)); a+=f*f*max(0.,dot(s,n)-.012-.004*-p.z)/(sqrt(dd)+.002); } 
      o=vec4(vec3(clamp(1.-a/16.*3.4,0.,1.)),1.); }`, { ...dep, uR: V(.42), uPS: V(.8) });
    const vu = this.vu = { ...dep, uCam: V(new THREE.Vector3()), uLP: V(new THREE.Vector3()), uLC: V(new THREE.Color(0)), uFD: V(0), uFC: V(new THREE.Color(0)), uFMax: V(60), uT: V(0), uCP: V(Array.from({ length: NC }, () => new THREE.Vector4())), uCD: V(Array.from({ length: NC }, () => new THREE.Vector4(0, -1, 0, .3))), uCC: V(Array.from({ length: NC }, () => new THREE.Vector3())), uC0: V(Array.from({ length: NC }, () => new THREE.Vector3())), uC1: V(Array.from({ length: NC }, () => new THREE.Vector3())), uDust: V(.02), uSplit: V(0) };
    this.vol = M(REC + `uniform vec3 uCam,uLP,uLC,uFC; uniform float uFD,uFMax,uT,uDust,uSplit; uniform vec4 uCP[${NC}],uCD[${NC}]; uniform vec3 uCC[${NC}],uC0[${NC}],uC1[${NC}];
      float h(vec3 p){ p=fract(p*vec3(.1031,.1030,.0973)); p+=dot(p,p.yxz+33.33); return fract((p.x+p.y)*p.z); } float n3(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z); }
      void main(){ vec3 p=(uIV*vec4(vp(v),1.)).xyz; vec3 d=p-uCam; float L=length(d); d/=L; L=min(L,uFMax); float j=ign(gl_FragCoord.xy); vec3 c=vec3(0.); float tr=1.; float pt=0.; const int N=26;
        for(int i=0;i<N;i++){ float q=(float(i)+j)/float(N); float t=L*q*q; float dt=max(L*(2.*q)/float(N),.0005); vec3 w=uCam+d*t; bool out_=w.x<-2.75||abs(w.z)>5.6||w.y>3.2; float fd=0.; if(out_&&uFD>0.){ float g=n3(w*vec3(.10,.22,.10)+vec3(uT*1.4,0.,uT*.5))*.7+n3(w*vec3(.5,.7,.5)+vec3(uT*5.,0.,uT*1.6))*.5; fd=uFD*(.35+1.1*g)*exp(-max(w.y,0.)*.05); }
          float du=out_?fd*.8+.002:uDust*(.6+.8*n3(w*1.8+uT*.08)); vec3 l=uLP-w; float a=dot(l,l); vec3 s=uLC*du*exp(-a*.10)/(a+.10); 
          for(int k=0;k<${NC};k++){ if(uCP[k].w<=0.) continue; if(any(lessThan(w,uC0[k]))||any(greaterThan(w,uC1[k]))) continue; vec3 e=w-uCP[k].xyz; float r2=dot(e,e); float cs=dot(e,uCD[k].xyz)/sqrt(r2+1e-5); s+=uCC[k]*uCP[k].w*du*smoothstep(uCD[k].w,mix(uCD[k].w,1.,.45),cs)/(r2+.05); }
          s+=uFC*fd; float e=exp(-fd*dt); c+=tr*s*dt; tr*=e; }
        o=vec4(c,tr); }`, vu);
    this.blur = M(REC + `uniform sampler2D uA,uB; uniform vec2 uDir; layout(location=1) out vec4 o1; void main(){ float z=lz(v); vec4 a=vec4(0.),b=vec4(0.); float w=0.; for(int i=-3;i<=3;i++){ vec2 q=v+uDir*float(i)*uPx; float d=lz(q); float k=exp(-float(i*i)*.12)*max(1e-4,1.-abs(d-z)/(z*.05+.02)); k=max(k,1e-5); a+=texture(uA,q)*k; b+=texture(uB,q)*k; w+=k; } o=a/w; o1=b/w; }`, { ...dep, uA: V(null), uB: V(null), uDir: V(new THREE.Vector2()) });
    this.comp = M(REC + `uniform sampler2D uC,uA,uB; uniform float uAO; void main(){ vec3 c=texture(uC,v).rgb; float z=lz(v); vec4 a=vec4(0.),b=vec4(0.); float w=0.; for(int i=0;i<4;i++){ vec2 q=v+(vec2(i&1,i>>1)*2.-1.)*uPx*.5; float k=1./(abs(lz(q)-z)/(z*.03+.01)+.05); a+=texture(uA,q)*k; b+=texture(uB,q)*k; w+=k; } a/=w; b/=w; float lum=dot(c,vec3(.3,.6,.1)); c*=mix(1.,mix(a.r,1.,clamp(lum*.25,0.,.6)),uAO); c=min(c,vec3(60.)); o=vec4(max(c*b.a+b.rgb,0.),1.); }`, { ...dep, uC: V(null), uA: V(null), uB: V(null), uAO: V(1) });
    this.dn = M(`uniform sampler2D uC; uniform vec2 uPx; uniform float uFirst; vec3 s(float x,float y){ vec3 c=texture(uC,v+vec2(x,y)*uPx).rgb; return uFirst>.5?c/(1.+max(c.r,max(c.g,c.b))*.12):c; } void main(){ vec3 c=s(0.,0.)*.125+(s(-2.,2.)+s(2.,2.)+s(-2.,-2.)+s(2.,-2.))*.03125+(s(0.,2.)+s(-2.,0.)+s(2.,0.)+s(0.,-2.))*.0625+(s(-1.,1.)+s(1.,1.)+s(-1.,-1.)+s(1.,-1.))*.125; o=vec4(c,1.); }`, { uC: V(null), uPx: V(new THREE.Vector2()), uFirst: V(0) });
    this.up = M(`uniform sampler2D uC,uB; uniform vec2 uPx; uniform float uK; void main(){ vec3 c=texture(uC,v).rgb*4.; for(int i=0;i<4;i++){ vec2 a=vec2(i&1,i>>1)*2.-1.; c+=texture(uC,v+a*uPx).rgb; c+=texture(uC,v+(i<2?vec2(a.x,0.):vec2(0.,a.x))*uPx).rgb*2.; } c/=16.; o=vec4(mix(texture(uB,v).rgb,c,uK),1.); }`, { uC: V(null), uB: V(null), uPx: V(new THREE.Vector2()), uK: V(.6) });
    this.fin = M(`uniform sampler2D uC,uB,uF; uniform float uT,uEx,uBl,uCA,uGr,uFade,uWhite,uFrost,uVig,uSat,uAsp,uBlur; uniform vec2 uPx;
      vec3 agxC(vec3 x){ vec3 x2=x*x,x4=x2*x2; return 15.5*x4*x2-40.14*x4*x+31.96*x4-6.868*x2*x+.4298*x2+.1191*x-.00232; }
      vec3 agx(vec3 c){ const mat3 A=mat3(.842479062253094,.0423282422610123,.0423756549057051,.0784335999999992,.878468636469772,.0784336,.0792237451477643,.0791661274605434,.879142973793104); const mat3 I=mat3(1.19687900512017,-.0528968517574562,-.0529716355144438,-.0980208811401368,1.15190312990417,-.0980434501171241,-.0990297440797205,-.0989611768448433,1.15107367264116);
        c=A*c; c=clamp(log2(max(c,1e-10)),-12.47393,4.026069); c=(c+12.47393)/16.5; c=agxC(c); float l=dot(c,vec3(.2126,.7152,.0722)); c=pow(max(c,0.),vec3(1.28)); c=l+(c-l)*uSat; c=I*c; return pow(max(c,0.),vec3(2.2)); }
      float h(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
      void main(){ vec2 c0=v-.5; vec2 u=v; float r2=dot(c0,c0); float fr=0.; vec2 e2=abs(c0)*2.; float ed=max(e2.x*.94,e2.y)+.25*length(e2)-.2; float ft=texture(uF,v*vec2(uAsp,1.)*.85).r; float ft2=texture(uF,v*vec2(uAsp,1.)*2.1+.3).r; fr=smoothstep(1.22-uFrost*1.05,1.52-uFrost*.75,ed+ft*.42+ft2*.12)*step(.001,uFrost); u+=(ft-.5)*fr*.05;
        vec2 ca=c0*r2*uCA; vec3 c; if(uBlur>0.){ c=vec3(0.); for(int i=0;i<16;i++){ float a=float(i)*2.4; c+=texture(uC,u+vec2(cos(a),sin(a))*sqrt(float(i)+.5)*uBlur*vec2(1./uAsp,1.)).rgb; } c/=16.; } else c=vec3(texture(uC,u+ca).r,texture(uC,u).g,texture(uC,u-ca).b);
        c=mix(c,texture(uB,u).rgb,uBl); c*=uEx; c*=mix(1.,smoothstep(.95,.18,r2*1.55),uVig); c=mix(c,vec3(.30,.42,.52)*(.12+.9*ft*ft+ft2*.2)*(.35+.65*uEx),fr*.72); c=agx(c); 
        float l=dot(c,vec3(.3,.59,.11)); c=mix(c*vec3(.93,1.0,1.06),c*vec3(1.05,1.,.95),smoothstep(.03,.45,l)); c=mix(c,vec3(1.),uWhite); c=pow(max(c,0.),vec3(1./2.2)); float g=h(gl_FragCoord.xy+fract(uT*7.13)*vec2(311.,173.))-.5; float g2=h(floor(gl_FragCoord.xy*.5)+fract(uT*5.7)*vec2(97.,211.))-.5; c+=(g*.65+g2*.35)*uGr*(1.-.6*l); c*=uFade; o=vec4(c+(h(gl_FragCoord.xy)-.5)/255.,1.); }`,
      { uC: V(null), uB: V(null), uF: V(TEX.frost.map), uT: V(0), uEx: V(1), uBl: V(.09), uCA: V(.022), uGr: V(.055), uFade: V(1), uWhite: V(0), uFrost: V(0), uVig: V(.85), uSat: V(1.18), uAsp: V(1.7), uPx: V(new THREE.Vector2()), uBlur: V(0) });
    this.f = this.fin.uniforms; this.clearW = null;
  }
  setSize(w, h, scale = 1) {
    w = Math.round(w * scale); h = Math.round(h * scale); if (this.w === w && this.h === h && this._ms === this.ms) return; this.w = w; this.h = h; this._ms = this.ms; for (const t of this.rts || []) t.dispose();
    const RT = (a, b, o = {}) => { const t = new THREE.WebGLRenderTarget(a, b, { ...HF, ...o }); this.rts.push(t); return t; }; this.rts = [];
    const dt = new THREE.DepthTexture(w, h, THREE.UnsignedIntType); this.rs = RT(w, h, { depthBuffer: true, depthTexture: dt, samples: this.ms }); const a = w >> 1, b = h >> 1; this.hw = a; this.hh = b;
    this.ra = RT(a, b); this.rv = RT(a, b); this.b1 = RT(a, b, { count: 2 }); this.b2 = RT(a, b, { count: 2 }); this.rc = RT(w, h); this.bl = []; this.bu = []; let x = a, y = b; for (let i = 0; i < 6; i++) { this.bl.push(RT(x, y)); this.bu.push(RT(x, y)); x = Math.max(2, x >> 1); y = Math.max(2, y >> 1); }
    this.dep.uD.value = dt; this.f.uAsp.value = w / h; this.f.uPx.value.set(1 / w, 1 / h);
  }
  pass(m, t) { this.fs.material = m; this.r.setRenderTarget(t); this.r.render(this.fsS, this.fsC); }
  render(time) {
    const { r, cam } = this; r.setRenderTarget(this.rs); r.clear(); r.render(this.scene, cam); const au = r.shadowMap.autoUpdate; r.shadowMap.autoUpdate = false;
    const d = this.dep; d.uIP.value.copy(cam.projectionMatrixInverse); d.uIV.value.copy(cam.matrixWorld); d.uPx.value.set(1 / this.hw, 1 / this.hh); d.uN.value = cam.near; d.uFr.value = cam.far; this.ao.uniforms.uPS.value = .5 / Math.tan(cam.fov * Math.PI / 360); this.vu.uCam.value.setFromMatrixPosition(cam.matrixWorld); this.vu.uT.value = time;
    this.pass(this.ao, this.ra); this.pass(this.vol, this.rv); const b = this.blur.uniforms; b.uA.value = this.ra.texture; b.uB.value = this.rv.texture; b.uDir.value.set(1, 0); this.pass(this.blur, this.b1); b.uA.value = this.b1.textures[0]; b.uB.value = this.b1.textures[1]; b.uDir.value.set(0, 1); this.pass(this.blur, this.b2);
    const c = this.comp.uniforms; c.uC.value = this.rs.texture; c.uA.value = this.b2.textures[0]; c.uB.value = this.b2.textures[1]; this.pass(this.comp, this.rc);
    let src = this.rc; this.bl.forEach((t, i) => { const u = this.dn.uniforms; u.uC.value = src.texture; u.uPx.value.set(1 / src.width, 1 / src.height); u.uFirst.value = i ? 0 : 1; this.pass(this.dn, t); src = t; }); for (let i = 4; i >= 0; i--) { const u = this.up.uniforms; u.uC.value = src.texture; u.uB.value = this.bl[i].texture; u.uPx.value.set(1 / src.width, 1 / src.height); u.uK.value = .62; this.pass(this.up, this.bu[i]); src = this.bu[i]; }
    this.f.uC.value = this.rc.texture; this.f.uB.value = src.texture; this.f.uT.value = time; this.pass(this.fin, null); r.shadowMap.autoUpdate = au;
  }
}
