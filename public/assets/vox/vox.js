/* Bramble Brawl voxel kit ("Blocklings").  window.VOX = { define, has, view, ids, fit, kit, defineEnv, … }.
   One shared WebGL2 context renders every view into its own 2D canvas. Only views on screen render.
   Model format: see FORMAT.md next to this file. No libraries, no network, works from file://. */
(function () {
'use strict';
if (window.VOX && window.VOX.__kit) return;
const TAU = Math.PI * 2;
const clamp = (x, a, b) => x < a ? a : x > b ? b : x;
const lerp = (a, b, t) => a + (b - a) * t;
const frac = x => x - Math.floor(x);
const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const eOut = t => 1 - (1 - t) * (1 - t);
const eIn = t => t * t;
const eInOut = t => t < .5 ? 2 * t * t : 1 - 2 * (1 - t) * (1 - t);
const eBack = t => { const c = 1.9; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
function rng(seed) { let s = (seed >>> 0) || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
function hash3(x, y, z) { let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(z | 0, 1440662683); h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296; }
function shade(c, k) { const r = clamp(Math.round((c >> 16 & 255) * k), 0, 255), g = clamp(Math.round((c >> 8 & 255) * k), 0, 255), b = clamp(Math.round((c & 255) * k), 0, 255); return r << 16 | g << 8 | b; }
function cmix(a, b, t) { const r = Math.round(lerp(a >> 16 & 255, b >> 16 & 255, t)), g = Math.round(lerp(a >> 8 & 255, b >> 8 & 255, t)), bb = Math.round(lerp(a & 255, b & 255, t)); return r << 16 | g << 8 | bb; }
const rgb = c => Array.isArray(c) ? c : [(c >> 16 & 255) / 255, (c >> 8 & 255) / 255, (c & 255) / 255];
function angDiff(a, b) { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; }
function cssToHex(s) {
  const m = /rgba?\(([^)]+)\)/.exec(s || ''); if (!m) return null;
  const p = m[1].split(',').map(parseFloat); if (p.length > 3 && p[3] < .5) return null;
  return (p[0] & 255) << 16 | (p[1] & 255) << 8 | (p[2] & 255);
}
// minimal fallback when WebGL2 is missing: models still register, views show a neutral block
function NOGL() {
  const M = {};
  window.VOX = {
    __kit: true, nogl: true, define(id, m) { M[id] = m; }, has: id => !!M[id], ids: () => Object.keys(M), fit: () => 1, kit: {},
    defineEnv() {}, envs: () => [], env: () => null, envOf: () => null,
    view(el, id, o = {}) { const d = document.createElement('div'); const s = o.size || 120; d.style.cssText = `width:${s}px;height:${s}px;display:grid;place-items:center;background:#e9e3d8;color:#8a8275;font:600 11px system-ui`; d.textContent = id; el.appendChild(d); return { play() {}, setFacing() {}, destroy() { d.remove(); } }; },
  };
}

// ============================================================ engine (mat4, GL, shaders, voxel mesher, renderer)
// ============================================================ mat4 (column major)
const M4 = {
  id() { const m = new Float32Array(16); m[0] = m[5] = m[10] = m[15] = 1; return m; },
  mul(a, b) { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) { o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; } return o; },
  T(x, y, z) { const m = M4.id(); m[12] = x; m[13] = y; m[14] = z; return m; },
  S(x, y, z) { const m = M4.id(); m[0] = x; m[5] = y; m[10] = z; return m; },
  RX(a) { const c = Math.cos(a), s = Math.sin(a), m = M4.id(); m[5] = c; m[6] = s; m[9] = -s; m[10] = c; return m; },
  RY(a) { const c = Math.cos(a), s = Math.sin(a), m = M4.id(); m[0] = c; m[2] = -s; m[8] = s; m[10] = c; return m; },
  RZ(a) { const c = Math.cos(a), s = Math.sin(a), m = M4.id(); m[0] = c; m[1] = s; m[4] = -s; m[5] = c; return m; },
  persp(f, a, n, fa) { const t = 1 / Math.tan(f / 2), m = new Float32Array(16); m[0] = t / a; m[5] = t; m[10] = (fa + n) / (n - fa); m[11] = -1; m[14] = 2 * fa * n / (n - fa); return m; },
  ortho(l, r, b, t, n, f) { const m = M4.id(); m[0] = 2 / (r - l); m[5] = 2 / (t - b); m[10] = -2 / (f - n); m[12] = -(r + l) / (r - l); m[13] = -(t + b) / (t - b); m[14] = -(f + n) / (f - n); return m; },
  lookAt(e, c, u) {
    const z = v3n([e[0] - c[0], e[1] - c[1], e[2] - c[2]]), x = v3n(v3c(u, z)), y = v3c(z, x), m = M4.id();
    m[0] = x[0]; m[4] = x[1]; m[8] = x[2]; m[1] = y[0]; m[5] = y[1]; m[9] = y[2]; m[2] = z[0]; m[6] = z[1]; m[10] = z[2];
    m[12] = -(x[0] * e[0] + x[1] * e[1] + x[2] * e[2]); m[13] = -(y[0] * e[0] + y[1] * e[1] + y[2] * e[2]); m[14] = -(z[0] * e[0] + z[1] * e[1] + z[2] * e[2]); return m;
  },
  xf(m, p) { const x = p[0], y = p[1], z = p[2]; return [m[0] * x + m[4] * y + m[8] * z + m[12], m[1] * x + m[5] * y + m[9] * z + m[13], m[2] * x + m[6] * y + m[10] * z + m[14], m[3] * x + m[7] * y + m[11] * z + m[15]]; }
};
function v3n(a) { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }
function v3c(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }

// ============================================================ GL
const glc = document.createElement('canvas'); glc.width = 16; glc.height = 16;
const gl = glc.getContext('webgl2', { antialias: true, alpha: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
if (!gl) { NOGL(); return; }

function mkShader(type, src) { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) + '\n' + src); return s; }
function mkProg(vs, fs) {
  const p = gl.createProgram(); gl.attachShader(p, mkShader(gl.VERTEX_SHADER, vs)); gl.attachShader(p, mkShader(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  const u = {}; const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
  for (let i = 0; i < n; i++) { const inf = gl.getActiveUniform(p, i); u[inf.name.replace(/\[0\]$/, '')] = gl.getUniformLocation(p, inf.name); }
  return { p, u };
}

const LIGHT_GLSL = `
uniform vec3 uLd, uKey, uSky, uGnd, uRimD, uRim;
vec3 lightAll(vec3 alb, vec3 n, float sh, float ao){
  float ndl = max(dot(n, uLd), 0.);
  float hemi = n.y*.5+.5;
  vec3 amb = mix(uGnd, uSky, hemi);
  vec3 l = uKey*ndl*sh + amb*ao;
  l += uRim*max(dot(n,uRimD),0.)*ao;
  return alb*l;
}
vec3 tone(vec3 c){ c = c/(1.+c*.12); return sqrt(max(c,0.)); }
`;

const VOX_VS = `#version 300 es
precision highp float;
layout(location=0) in vec3 aPos;
layout(location=1) in vec4 aCol;
layout(location=2) in vec4 aInf;
uniform mat4 uVP, uModel, uLVP;
uniform mat4 uB[14];
out vec3 vCol; out vec3 vN; out vec3 vW; out vec4 vL; out float vAO; out float vY; flat out int vFl; flat out int vEye;
const vec3 NS[6] = vec3[6](vec3(1,0,0),vec3(-1,0,0),vec3(0,1,0),vec3(0,-1,0),vec3(0,0,1),vec3(0,0,-1));
void main(){
  int ni = int(aInf.x+.5); int part = int(aInf.z+.5);
  mat4 M = uModel*uB[part];
  vec4 w = M*vec4(aPos,1.);
  vec3 n = normalize(mat3(M)*NS[ni]);
  vN = n; vW = w.xyz; vCol = aCol.rgb; vFl = int(aCol.a*255.+.5); vAO = aInf.y/3.; vY = aPos.y; vEye = int(aInf.w+.5);
  vL = uLVP*vec4(w.xyz + n*0.02, 1.);
  gl_Position = uVP*w;
}`;
const VOX_FS = `#version 300 es
precision highp float;
precision highp sampler2DShadow;
in vec3 vCol; in vec3 vN; in vec3 vW; in vec4 vL; in float vAO; in float vY; flat in int vFl; flat in int vEye;
uniform float uBlink; uniform vec3 uLid;
uniform sampler2DShadow uSh;
uniform vec3 uEye, uFlashC, uTint;
uniform float uFlash, uMode, uTime, uYh, uShOn, uShTex, uGrad;
out vec4 o;
${LIGHT_GLSL}
float shadowF(){
  vec3 p = vL.xyz/vL.w*.5+.5;
  if(p.x<0.||p.x>1.||p.y<0.||p.y>1.||p.z>1.) return 1.;
  float s = 0.; float d = 1.25/uShTex;
  for(int i=-1;i<=1;i++) for(int j=-1;j<=1;j++) s += texture(uSh, vec3(p.xy+vec2(float(i),float(j))*d, p.z-0.0008));
  return s/9.;
}
void main(){
  vec3 alb = vCol*vCol;
  int em = vFl & 3; bool glossy = (vFl&4)!=0; bool water = (vFl&8)!=0;
  if(vEye==1 && uBlink>.5){ alb = uLid*uLid; em = 0; glossy = false; }
  vec3 n = normalize(vN);
  if(uMode>.5 && uMode<1.5){ o = vec4(.11,.10,.13,1.); return; }
  if(uMode>1.5){ o = vec4(vCol,1.); return; }
  float sh = uShOn>.5 ? shadowF() : 1.;
  float ao = mix(.38, 1., vAO); ao = ao*ao*(3.-2.*ao);
  if(water){
    float w1 = sin(vW.x*9.+uTime*1.6+sin(vW.z*7.+uTime))*.5+.5;
    float w2 = sin(vW.z*13.-uTime*1.2+vW.x*3.)*.5+.5;
    alb *= .92 + .14*w1*w2;
  }
  vec3 lit = lightAll(alb, n, sh, ao);
  float g = mix(.80, 1.05, smoothstep(-2., uYh, vY));
  lit *= mix(1., g, uGrad);
  lit *= uTint;
  if(glossy){ vec3 v = normalize(uEye - vW); vec3 h = normalize(uLd + v); lit += uKey*pow(max(dot(n,h),0.),28.)*.22*sh; }
  if(em>0){ float e = float(em)/3.; lit = mix(lit, alb*1.35 + .03, e); }
  lit = mix(lit, uFlashC, uFlash);
  o = vec4(tone(lit),1.);
}`;
const SH_VS = `#version 300 es
precision highp float;
layout(location=0) in vec3 aPos;
layout(location=2) in vec4 aInf;
uniform mat4 uVP, uModel; uniform mat4 uB[14];
void main(){ int part = int(aInf.z+.5); gl_Position = uVP*uModel*uB[part]*vec4(aPos,1.); }`;
const SH_FS = `#version 300 es
precision mediump float; out vec4 o; void main(){ o = vec4(1.); }`;

const PT_VS = `#version 300 es
precision highp float;
layout(location=0) in vec3 aP; layout(location=1) in vec3 aN;
layout(location=2) in vec4 iPS; layout(location=3) in vec4 iC;
uniform mat4 uVP;
out vec3 vC;
${LIGHT_GLSL}
void main(){
  vec3 w = iPS.xyz + aP*iPS.w;
  vec3 alb = iC.rgb*iC.rgb;
  vec3 lit = lightAll(alb, aN, 1., 1.);
  lit = mix(lit, alb*1.4+.04, iC.a);
  vC = tone(lit);
  gl_Position = uVP*vec4(w,1.);
}`;
const PT_FS = `#version 300 es
precision mediump float; in vec3 vC; out vec4 o; void main(){ o = vec4(vC,1.); }`;

const GW_VS = `#version 300 es
precision highp float;
layout(location=0) in vec2 aQ; layout(location=2) in vec4 iPS; layout(location=3) in vec4 iC;
uniform mat4 uV, uP;
out vec2 vQ; out vec4 vC;
void main(){ vec4 vp = uV*vec4(iPS.xyz,1.); vp.xy += aQ*iPS.w; vp.z += iPS.w*.6; gl_Position = uP*vp; vQ = aQ; vC = iC; }`;
const GW_FS = `#version 300 es
precision mediump float; in vec2 vQ; in vec4 vC; out vec4 o;
void main(){ float d = length(vQ); float a = pow(max(1.-d,0.),2.4); o = vec4(vC.rgb*a*vC.a, 1.); }`;

const GR_VS = `#version 300 es
precision highp float;
layout(location=0) in vec2 aQ;
uniform mat4 uVP, uLVP; uniform float uR;
out vec3 vW; out vec4 vL;
void main(){ vec3 w = vec3(aQ.x*uR, 0., aQ.y*uR); vW = w; vL = uLVP*vec4(w,1.); gl_Position = uVP*vec4(w,1.); }`;
const GR_FS = `#version 300 es
precision highp float; precision highp sampler2DShadow;
in vec3 vW; in vec4 vL; uniform sampler2DShadow uSh; uniform vec3 uBg; uniform float uShTex, uBlob; out vec4 o;
void main(){
  vec3 p = vL.xyz/vL.w*.5+.5; float s = 0.; float d = 2./uShTex;
  for(int i=-2;i<=2;i++) for(int j=-2;j<=2;j++) s += texture(uSh, vec3(p.xy+vec2(float(i),float(j))*d, p.z-0.001));
  s /= 25.;
  float r = length(vW.xz);
  float blob = 1. - uBlob*exp(-r*r/0.09);
  float k = mix(.80, 1., s) * blob;
  o = vec4(uBg*k, 1.);
}`;

const P_VOX = mkProg(VOX_VS, VOX_FS), P_SH = mkProg(SH_VS, SH_FS), P_PT = mkProg(PT_VS, PT_FS), P_GW = mkProg(GW_VS, GW_FS), P_GR = mkProg(GR_VS, GR_FS);

// shadow map
const SHS = 1024;
const shTex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, shTex);
gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, SHS, SHS);
gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL);
const shFB = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, shFB);
gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, shTex, 0);
gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE);
gl.bindFramebuffer(gl.FRAMEBUFFER, null);

// cube geometry for particles
const cubeVAO = (() => {
  const P = [], N = [];
  const F = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
  for (const n of F) {
    const a = n[0] ? 0 : n[1] ? 1 : 2, s = n[a];
    const u = [0, 0, 0], v = [0, 0, 0]; u[(a + 1) % 3] = 1; v[(a + 2) % 3] = 1;
    const c = (cu, cv) => [n[0] * .5 + (cu - .5) * (u[0]) + (cv - .5) * v[0], n[1] * .5 + (cu - .5) * u[1] + (cv - .5) * v[1], n[2] * .5 + (cu - .5) * u[2] + (cv - .5) * v[2]];
    let q = [c(0, 0), c(1, 0), c(1, 1), c(0, 0), c(1, 1), c(0, 1)];
    if (s < 0) q = [q[0], q[2], q[1], q[3], q[5], q[4]];
    for (const p of q) { P.push(...p); N.push(...n); }
  }
  const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
  const b1 = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b1); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(P), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
  const b2 = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b2); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(N), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 0, 0);
  const ib = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, ib); gl.bufferData(gl.ARRAY_BUFFER, 8 * 4 * 4096, gl.DYNAMIC_DRAW);
  gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 4, gl.FLOAT, false, 32, 0); gl.vertexAttribDivisor(2, 1);
  gl.enableVertexAttribArray(3); gl.vertexAttribPointer(3, 4, gl.FLOAT, false, 32, 16); gl.vertexAttribDivisor(3, 1);
  gl.bindVertexArray(null);
  return { vao, ib };
})();
const quadVAO = (() => {
  const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
  const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, 1, 1, -1, -1, 1, 1, -1, 1]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const ib = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, ib); gl.bufferData(gl.ARRAY_BUFFER, 8 * 4 * 512, gl.DYNAMIC_DRAW);
  gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 4, gl.FLOAT, false, 32, 0); gl.vertexAttribDivisor(2, 1);
  gl.enableVertexAttribArray(3); gl.vertexAttribPointer(3, 4, gl.FLOAT, false, 32, 16); gl.vertexAttribDivisor(3, 1);
  gl.bindVertexArray(null);
  return { vao, ib };
})();
const groundVAO = (() => {
  const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
  const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, -1, 1, 1, 1, -1, -1, 1, 1, 1, -1]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.bindVertexArray(null); return vao;
})();

// ============================================================ voxel model + mesher
class Vox {
  constructor() { this.m = new Map(); }
  static k(x, y, z) { return ((x + 512) << 20) | ((y + 512) << 10) | (z + 512); }
  set(x, y, z, c, p, f) { if (c === undefined) return; const k = Vox.k(x, y, z); if (c === null) { this.m.delete(k); return; } this.m.set(k, [x, y, z, c, p | 0, f | 0]); }
  get(x, y, z) { return this.m.get(Vox.k(x, y, z)); }
  has(x, y, z) { return this.m.has(Vox.k(x, y, z)); }
  box(x0, x1, y0, y1, z0, z1, c, p, f) {
    for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) {
      const cc = typeof c === 'function' ? c(x, y, z) : c; this.set(x, y, z, cc, p, f);
    }
  }
  // recolour existing voxels only
  tint(x0, x1, y0, y1, z0, z1, fn) {
    for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) {
      const e = this.get(x, y, z); if (!e) continue; const r = fn(x, y, z, e[3]); if (r === undefined) continue;
      if (Array.isArray(r)) { e[3] = r[0]; e[5] = r[1]; } else e[3] = r;
    }
  }
  // paint rows on a plane. axis 'z': cols->x from x0, rows->y from y0 down. axis 'x': cols->z. axis 'y': cols->x, rows->z from z0 increasing
  paint(axis, plane, c0, r0, rows, pal, part) {
    rows.forEach((row, j) => {
      for (let i = 0; i < row.length; i++) {
        const ch = row[i]; if (ch === '.' || ch === ' ') continue;
        let x, y, z;
        if (axis === 'z') { x = c0 + i; y = r0 - j; z = plane; }
        else if (axis === 'x') { z = c0 + i; y = r0 - j; x = plane; }
        else { x = c0 + i; z = r0 + j; y = plane; }
        if (ch === '_') { this.set(x, y, z, null); continue; }
        const e = pal[ch]; if (!e) throw new Error('pal ' + ch);
        this.set(x, y, z, Array.isArray(e) ? e[0] : e, part, Array.isArray(e) ? e[1] : 0);
      }
    });
  }
  mirrorX(fnSet) { } // unused
}

const FACES = [
  { n: [1, 0, 0], s: 1, u: [0, 1, 0], v: [0, 0, 1] },
  { n: [-1, 0, 0], s: -1, u: [0, 0, 1], v: [0, 1, 0] },
  { n: [0, 1, 0], s: 1, u: [0, 0, 1], v: [1, 0, 0] },
  { n: [0, -1, 0], s: -1, u: [1, 0, 0], v: [0, 0, 1] },
  { n: [0, 0, 1], s: 1, u: [1, 0, 0], v: [0, 1, 0] },
  { n: [0, 0, -1], s: -1, u: [0, 1, 0], v: [1, 0, 0] },
];
function meshVox(V, opt = {}) {
  const list = [...V.m.values()];
  const cullAny = !!opt.cullAny, skipBottomBelow = opt.skipBottomBelow ?? -1e9;
  let cap = list.length * 3 + 64;
  let buf = new ArrayBuffer(cap * 80), dv = new DataView(buf), idx = new Uint32Array(cap * 6), nf = 0;
  const grow = () => { const nb = new ArrayBuffer(cap * 2 * 80); new Uint8Array(nb).set(new Uint8Array(buf)); buf = nb; dv = new DataView(buf); const ni = new Uint32Array(cap * 2 * 6); ni.set(idx); idx = ni; cap *= 2; };
  const occ = (x, y, z) => V.m.has(Vox.k(x, y, z));
  for (const e of list) {
    const [x, y, z, c0, p, f] = e, cTop = e[6] ? shade(c0, e[6]) : c0; // e[6]: baked shade of the top face (environments)
    for (let fi = 0; fi < 6; fi++) {
      const F = FACES[fi], n = F.n, c = fi === 2 ? cTop : c0;
      if (fi === 3 && y <= skipBottomBelow) continue;
      const nb = V.m.get(Vox.k(x + n[0], y + n[1], z + n[2]));
      if (nb && (cullAny || nb[4] === p) && !((nb[5] & 16) && !(f & 16))) continue;
      if (nf >= cap) grow();
      const bx = x + (F.s > 0 ? n[0] : 0), by = y + (F.s > 0 ? n[1] : 0), bz = z + (F.s > 0 ? n[2] : 0);
      const fx = x + n[0], fy = y + n[1], fz = z + n[2];
      const aos = [];
      for (let k = 0; k < 4; k++) {
        const cu = (k === 1 || k === 2) ? 1 : 0, cv = (k >= 2) ? 1 : 0;
        const du = cu ? 1 : -1, dvv = cv ? 1 : -1;
        const s1 = occ(fx + F.u[0] * du, fy + F.u[1] * du, fz + F.u[2] * du) ? 1 : 0;
        const s2 = occ(fx + F.v[0] * dvv, fy + F.v[1] * dvv, fz + F.v[2] * dvv) ? 1 : 0;
        const cc = occ(fx + F.u[0] * du + F.v[0] * dvv, fy + F.u[1] * du + F.v[1] * dvv, fz + F.u[2] * du + F.v[2] * dvv) ? 1 : 0;
        const ao = (s1 && s2) ? 0 : 3 - (s1 + s2 + cc);
        aos.push(ao);
        const px = bx + F.u[0] * cu + F.v[0] * cv, py = by + F.u[1] * cu + F.v[1] * cv, pz = bz + F.u[2] * cu + F.v[2] * cv;
        const o = (nf * 4 + k) * 20;
        dv.setFloat32(o, px, true); dv.setFloat32(o + 4, py, true); dv.setFloat32(o + 8, pz, true);
        dv.setUint8(o + 12, c >> 16 & 255); dv.setUint8(o + 13, c >> 8 & 255); dv.setUint8(o + 14, c & 255); dv.setUint8(o + 15, f & 15);
        dv.setUint8(o + 16, fi); dv.setUint8(o + 17, (f & 3) ? 3 : ao); dv.setUint8(o + 18, p); dv.setUint8(o + 19, (f & 32) ? 1 : 0);
      }
      const b = nf * 4, ii = nf * 6;
      if (aos[0] + aos[2] < aos[1] + aos[3]) { idx[ii] = b + 1; idx[ii + 1] = b + 2; idx[ii + 2] = b + 3; idx[ii + 3] = b + 1; idx[ii + 4] = b + 3; idx[ii + 5] = b; }
      else { idx[ii] = b; idx[ii + 1] = b + 1; idx[ii + 2] = b + 2; idx[ii + 3] = b; idx[ii + 4] = b + 2; idx[ii + 5] = b + 3; }
      nf++;
    }
  }
  return uploadMesh(buf.slice(0, nf * 80), idx.slice(0, nf * 6));
}
function uploadMesh(buf, idx) {
  const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
  const vb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, buf, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 20, 0);
  gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.UNSIGNED_BYTE, true, 20, 12);
  gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 4, gl.UNSIGNED_BYTE, false, 20, 16);
  const ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW);
  gl.bindVertexArray(null);
  return { vao, n: idx.length };
}

// ============================================================ renderer
const IDB = (() => { const a = new Float32Array(14 * 16); for (let i = 0; i < 14; i++) { a[i * 16] = a[i * 16 + 5] = a[i * 16 + 10] = a[i * 16 + 15] = 1; } return a; })();
const PT_BUF = new Float32Array(8 * 4096), GW_BUF = new Float32Array(8 * 512);

function setLight(P, L) {
  gl.uniform3fv(P.u.uLd, L.dir); gl.uniform3fv(P.u.uKey, L.key); gl.uniform3fv(P.u.uSky, L.sky); gl.uniform3fv(P.u.uGnd, L.gnd);
  gl.uniform3fv(P.u.uRimD, L.rimD); gl.uniform3fv(P.u.uRim, L.rim);
}
function ensureGL(w, h) {
  if (glc.width < w || glc.height < h) { glc.width = Math.max(glc.width, w, 256); glc.height = Math.max(glc.height, h, 256); }
}
// scene: {w,h,bg,V,P,eye,L,LVP,draws:[{mesh,model,bones,flash,flashC,mode,yh,tint}],ground,parts:{arr,n},glows:{arr,n},time,shadow}
function renderScene(S, ctx) {
  const w = S.w, h = S.h; ensureGL(w, h);
  const VP = M4.mul(S.P, S.V);
  gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL);
  // shadow pass
  const doSh = S.shadow !== false;
  if (doSh) {
    gl.bindFramebuffer(gl.FRAMEBUFFER, shFB); gl.viewport(0, 0, SHS, SHS); gl.disable(gl.SCISSOR_TEST);
    gl.clear(gl.DEPTH_BUFFER_BIT); gl.useProgram(P_SH.p); gl.uniformMatrix4fv(P_SH.u.uVP, false, S.LVP);
    gl.enable(gl.CULL_FACE); gl.cullFace(gl.BACK);
    for (const d of S.draws) { if (d.noShadow || !d.mesh) continue; gl.uniformMatrix4fv(P_SH.u.uModel, false, d.model); gl.uniformMatrix4fv(P_SH.u.uB, false, d.bones || IDB); gl.bindVertexArray(d.mesh.vao); gl.drawElements(gl.TRIANGLES, d.mesh.n, gl.UNSIGNED_INT, 0); }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }
  gl.viewport(0, 0, w, h); gl.enable(gl.SCISSOR_TEST); gl.scissor(0, 0, w, h);
  gl.clearColor(S.bg[0], S.bg[1], S.bg[2], 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, shTex);
  // ground
  if (S.ground) {
    gl.useProgram(P_GR.p); gl.uniformMatrix4fv(P_GR.u.uVP, false, VP); gl.uniformMatrix4fv(P_GR.u.uLVP, false, S.LVP);
    gl.uniform1f(P_GR.u.uR, S.ground.r || 8); gl.uniform3fv(P_GR.u.uBg, S.ground.bg || S.bg); gl.uniform1i(P_GR.u.uSh, 0); gl.uniform1f(P_GR.u.uShTex, SHS);
    gl.uniform1f(P_GR.u.uBlob, S.ground.blob ?? .25);
    gl.disable(gl.CULL_FACE); gl.bindVertexArray(groundVAO); gl.drawArrays(gl.TRIANGLES, 0, 6);
  }
  gl.enable(gl.CULL_FACE); gl.cullFace(gl.BACK);
  gl.useProgram(P_VOX.p); const U = P_VOX.u;
  gl.uniformMatrix4fv(U.uVP, false, VP); gl.uniformMatrix4fv(U.uLVP, false, S.LVP); setLight(P_VOX, S.L);
  gl.uniform3fv(U.uEye, S.eye); gl.uniform1i(U.uSh, 0); gl.uniform1f(U.uShOn, doSh ? 1 : 0); gl.uniform1f(U.uShTex, SHS); gl.uniform1f(U.uTime, S.time || 0);
  for (const d of S.draws) {
    if (!d.mesh) continue;
    gl.uniformMatrix4fv(U.uModel, false, d.model); gl.uniformMatrix4fv(U.uB, false, d.bones || IDB);
    gl.uniform1f(U.uFlash, d.flash || 0); gl.uniform3fv(U.uFlashC, d.flashC || [1, 1, 1]); gl.uniform1f(U.uMode, d.mode || S.mode || 0);
    gl.uniform1f(U.uYh, d.yh || 24); gl.uniform1f(U.uGrad, d.grad ?? 1); gl.uniform3fv(U.uTint, d.tint || [1, 1, 1]); gl.uniform1f(U.uBlink, d.blink || 0); gl.uniform3fv(U.uLid, d.lid || [0, 0, 0]);
    gl.bindVertexArray(d.mesh.vao); gl.drawElements(gl.TRIANGLES, d.mesh.n, gl.UNSIGNED_INT, 0);
  }
  // particles
  if (S.parts && S.parts.n) {
    gl.useProgram(P_PT.p); gl.uniformMatrix4fv(P_PT.u.uVP, false, VP); setLight(P_PT, S.L);
    gl.bindBuffer(gl.ARRAY_BUFFER, cubeVAO.ib); gl.bufferSubData(gl.ARRAY_BUFFER, 0, S.parts.arr, 0, S.parts.n * 8);
    gl.bindVertexArray(cubeVAO.vao); gl.drawArraysInstanced(gl.TRIANGLES, 0, 36, S.parts.n);
  }
  // glows
  if (S.glows && S.glows.n && !S.mode) {
    gl.useProgram(P_GW.p); gl.uniformMatrix4fv(P_GW.u.uV, false, S.V); gl.uniformMatrix4fv(P_GW.u.uP, false, S.P);
    gl.bindBuffer(gl.ARRAY_BUFFER, quadVAO.ib); gl.bufferSubData(gl.ARRAY_BUFFER, 0, S.glows.arr, 0, S.glows.n * 8);
    gl.disable(gl.CULL_FACE); gl.depthMask(false); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
    gl.bindVertexArray(quadVAO.vao); gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, S.glows.n);
    gl.disable(gl.BLEND); gl.depthMask(true);
  }
  gl.bindVertexArray(null);
  if (ctx) { ctx.drawImage(glc, 0, glc.height - h, w, h, 0, 0, w, h); }
  return VP;
}
// particle/glow builders
class PBuf {
  constructor(arr) { this.arr = arr; this.n = 0; this.max = arr.length / 8; }
  reset() { this.n = 0; }
  push(x, y, z, s, c, e) { if (this.n >= this.max) return; const o = this.n * 8, a = this.arr; a[o] = x; a[o + 1] = y; a[o + 2] = z; a[o + 3] = s; a[o + 4] = c[0]; a[o + 5] = c[1]; a[o + 6] = c[2]; a[o + 7] = e; this.n++; }
}

// ============================================================ kit: bones, constants, helpers for model authors
const B = { base: 0, fig: 1, legA: 2, legB: 3, body: 4, head: 5, armA: 6, armB: 7, prop: 8, extra: 9, d1: 10, d2: 11, d3: 12, prop2: 13 };
const BONE_NAMES = Object.keys(B);
const PARENT0 = [-1, 0, 1, 1, 1, 4, 4, 4, 6, 5, 1, 1, 1, 7];
const VS = 1 / 23; // one character voxel in world units; a board tile is 1.0
const TEAM = { blue: 0x3f8cff, red: 0xff5b4f, none: 0xb9b2a6 };
const E1 = 1, E2 = 2, E3 = 3, GLOSSY = 4, EYE = 32;
const L_STUDIO = { dir: v3n([-.55, .8, .55]), key: [1.0, .9, .78], sky: [.42, .47, .57], gnd: [.34, .28, .22], rimD: v3n([.75, .3, -.6]), rim: [.28, .32, .44] };
const L_BOARD = { dir: v3n([-.45, .85, .4]), key: [1.0, .9, .76], sky: [.42, .48, .6], gnd: [.33, .32, .22], rimD: v3n([.6, .35, -.7]), rim: [.24, .27, .38] };
const mx = x => -1 - x;                       // mirror a cell index across the centre line
function sym(V, fn) { fn(-1, x => x); fn(1, mx); } // fn(side, f): side -1 = A (right hand, x<0), +1 = B
function addBase(V, T, r = 7) {
  for (let x = -r; x < r; x++) for (let z = -r; z < r; z++) {
    const d = Math.hypot(x + .5, z + .5); if (d > r - .15) continue;
    V.set(x, -2, z, shade(T, .80), B.base);
    V.set(x, -1, z, d > r - 1.45 ? T : (d > r - 2.3 ? 0xe6ddcf : 0xf1ebe1), B.base);
  }
}
const C_SPARK = [[1, 1, .92], [1, .93, .6], [1, .8, .4]], C_FIRE = [[1, .95, .6], [1, .7, .25], [1, .45, .15], [.95, .3, .12]];
const C_VIOLET = [[.85, .7, 1], [.6, .45, 1], [1, 1, 1]], C_GOLD = [[1, .86, .35], [1, .95, .7], [.95, .7, .2]], C_HEAL = [[.7, 1, .6], [1, 1, .75], [.55, .95, .5]];
const C_DUST = [[.85, .8, .7], [.75, .7, .6], [.92, .9, .84]], C_STORM = [[1, .95, .45], [.8, .7, 1], [1, 1, 1]], C_FROST = [[.85, .95, 1], [.6, .82, 1], [1, 1, 1]];
const COLSETS = { spark: C_SPARK, fire: C_FIRE, violet: C_VIOLET, gold: C_GOLD, heal: C_HEAL, dust: C_DUST, storm: C_STORM, frost: C_FROST };
const cols = c => !c ? null : typeof c === 'string' ? (COLSETS[c] || C_SPARK) : c.map(rgb);

// ============================================================ registry + templates
const MODELS = Object.create(null), TPL = Object.create(null), PROJ = Object.create(null), PROJ_VOX = Object.create(null);
const PLACEHOLDER = {
  name: 'Placeholder', height: 22, cls: 'fighter',
  pivots: { legA: [-2, 4, 0], legB: [2, 4, 0], body: [0, 4, 0], head: [0, 10, 0], armA: [-5, 9.5, 0], armB: [5, 9.5, 0] },
  eyes: { boxes: [[-4, -3, 14, 15, 5, 5], [2, 3, 14, 15, 5, 5]], lid: 0xcfc8bc },
  attack: { style: 'swing' },
  build(V) {
    const G = 0xdcd6ca, Gd = 0xbfb8ac, Gk = 0x968e82, K0 = 0x4a4540;
    V.box(-4, -2, 0, 1, -1, 2, Gk, B.legA); V.box(1, 3, 0, 1, -1, 2, Gk, B.legB);
    V.box(-3, -2, 2, 3, -1, 0, Gd, B.legA); V.box(1, 2, 2, 3, -1, 0, Gd, B.legB);
    V.box(-4, 3, 4, 9, -3, 2, (x, y) => y === 6 ? Gk : Gd, B.body);
    V.paint('z', 2, -2, 9, ['.qq.', '...q', '..q.', '....', '..q.'], { q: 0xffffff }, B.body);
    sym(V, (s, f) => { const a = s < 0 ? B.armA : B.armB; V.box(Math.min(f(-6), f(-5)), Math.max(f(-6), f(-5)), 4, 9, -1, 0, Gd, a); });
    V.box(-6, 5, 10, 21, -6, 5, (x, y, z) => hash3(x, y, z) < .12 ? shade(G, .95) : G, B.head);
    V.box(-4, -3, 14, 15, 5, 5, K0, B.head); V.box(2, 3, 14, 15, 5, 5, K0, B.head); V.box(-1, 0, 12, 12, 5, 5, Gk, B.head);
  },
};
function tplFor(id, team) {
  const known = !!MODELS[id], m = known ? MODELS[id] : PLACEHOLDER, key = (known ? id : '?') + ':' + team;
  if (TPL[key]) return TPL[key];
  const V = new Vox(), T = TEAM[team] ?? TEAM.blue;
  if (m.base !== false) addBase(V, T, m.baseRadius || 7);
  let info = {};
  try { info = m.build(V, KIT, T, m.options || {}) || {}; }
  catch (e) { console.error('[VOX] model "' + id + '" failed to build', e); if (known) { TPL[key] = tplFor('\u0000', team); return TPL[key]; } }
  if (m.eyes && m.eyes.boxes) {
    const part = B[m.eyes.part || 'head'];
    for (const [x0, x1, y0, y1, z0, z1] of m.eyes.boxes) for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) {
      const e = V.get(x, y, z); if (e && (m.eyes.anyPart || e[4] === part)) e[5] |= EYE;
    }
  }
  let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9, y0 = 1e9, y1 = -1e9, rr = 0;
  for (const e of V.m.values()) { if (e[4] >= 10 && e[4] <= 12) continue; x0 = Math.min(x0, e[0]); x1 = Math.max(x1, e[0] + 1); z0 = Math.min(z0, e[2]); z1 = Math.max(z1, e[2] + 1); y0 = Math.min(y0, e[1]); y1 = Math.max(y1, e[1] + 1); rr = Math.max(rr, Math.hypot(e[0] + .5, e[2] + .5) + .5); }
  const mesh = meshVox(V), piv = [], par = [];
  for (let i = 0; i < 14; i++) { const nm = BONE_NAMES[i]; piv[i] = (m.pivots && m.pivots[nm]) || [0, 0, 0]; par[i] = (m.parents && m.parents[nm]) ? B[m.parents[nm]] : PARENT0[i]; }
  const vals = [...V.m.values()].filter(e => e[4] > 1 && e[4] < 10), R = rng(id.length * 77 + 3), debris = [];
  for (let i = 0; i < 40 && vals.length; i++) debris.push(rgb(vals[Math.floor(R() * vals.length)][3]));
  const t = {
    id: known ? id : '?', m, mesh, vox: V, team, piv, par, info, debris: debris.length ? debris : [[.8, .8, .8]],
    fp: { x0, x1, z0, z1, y0, y1, w: x1 - x0, d: z1 - z0, r: rr }, H: m.height || y1, scale: m.scale || 1,
    lid: rgb(m.eyes && m.eyes.lid != null ? m.eyes.lid : 0x2a2420),
    glows: (m.glows || []).map(g => ({ b: B[g.bone || 'head'], p: g.at || [0, 0, 0], r: g.r || .15, c: rgb(g.color ?? 0xffd27a), a: g.a ?? .55, fl: g.flicker ?? .12 })),
    emit: (m.particles || []).map(E => ({ kind: E.kind || 'spark', b: B[E.bone || 'head'], at: E.at || [0, 0, 0], sp: E.spread || [2, 2, 2], n: E.count || 6, speed: E.speed || 1, rise: E.rise ?? 8, size: E.size || 1, c: cols(E.colors) || C_SPARK, e: E.emissive ?? 1, chance: E.chance ?? .45, every: E.every || 0 })),
  };
  TPL[key] = t; return t;
}
function fitT(t) { const s = VS * t.scale, f = t.fp; return Math.min(1.1, .85 / (Math.max(f.w, f.d) * s), .56 / (f.r * s)); }
function fit(id) { const t = tplFor(id, 'blue'); let k = fitT(t); const base = t.m.skinOf; if (base && MODELS[base]) k = Math.min(k, fitT(tplFor(base, 'blue'))); return k; }

// ---------------------------------------------------------------- projectiles (built-in kinds; models may add their own)
const PROJ_BUILD = {
  pebble: V => V.box(-1, 0, -1, 0, -1, 0, (x, y, z) => (x + y + z) & 1 ? 0xffa63a : 0xffd27a, 0, E3),
  fire: V => { for (let x = -2; x <= 2; x++) for (let y = -2; y <= 2; y++) for (let z = -2; z <= 2; z++) { const d = Math.abs(x) + Math.abs(y) + Math.abs(z); if (d <= 3) V.set(x, y, z, d <= 1 ? 0xfff4b0 : d === 2 ? 0xffb43c : 0xff6a2a, 0, E3); } },
  dagger: V => { V.box(0, 0, 1, 5, 0, 0, (x, y) => y >= 4 ? 0xf4f0ff : 0xcfcae6, 0, GLOSSY); V.set(0, 6, 0, 0xe9dcff, 0, E2); V.box(-1, 1, 0, 0, 0, 0, 0xf3c14e, 0, GLOSSY); V.box(0, 0, -2, -1, 0, 0, 0x6a3fc0, 0); V.set(0, -3, 0, 0xf3c14e, 0); },
  arrow: V => { V.box(0, 0, -4, 4, 0, 0, 0x9a6a3a, 0); V.box(0, 0, 5, 6, 0, 0, 0xe8edf5, 0, GLOSSY); V.box(-1, 1, -5, -4, 0, 0, 0xffffff, 0); },
  snowball: V => { for (let x = -2; x <= 1; x++) for (let y = -2; y <= 1; y++) for (let z = -2; z <= 1; z++) { const d = Math.hypot(x + .5, y + .5, z + .5); if (d < 2.2) V.set(x, y, z, hash3(x, y, z) < .3 ? 0xd8ecff : 0xffffff, 0); } },
  orb: V => { for (let x = -1; x <= 1; x++) for (let y = -1; y <= 1; y++) for (let z = -1; z <= 1; z++) if (Math.abs(x) + Math.abs(y) + Math.abs(z) <= 2) V.set(x, y, z, (x | y | z) ? 0xc8b4ff : 0xffffff, 0, E3); },
};
const PROJ_LOOK = { pebble: { spin: 'tumble', glow: [.12, [1, .55, .15]], trail: [[1, .6, .2]], burst: C_FIRE }, fire: { spin: 'tumble', glow: [.3, [1, .5, .15]], trail: C_FIRE, burst: C_FIRE, size: 1.25 },
  dagger: { spin: 'fly', burst: C_VIOLET }, arrow: { spin: 'arrow', burst: C_SPARK }, snowball: { spin: 'tumble', burst: C_FROST, trail: [[1, 1, 1]] }, orb: { spin: 'tumble', glow: [.2, [.7, .5, 1]], trail: C_VIOLET, burst: C_VIOLET } };
function projMesh(t, spec) {
  const p = spec.projectile || 'pebble';
  if (typeof p === 'string') {
    const nm = PROJ_BUILD[p] ? p : 'pebble';
    if (!PROJ[nm]) { const V = new Vox(); PROJ_BUILD[nm](V, KIT); PROJ[nm] = meshVox(V); PROJ_VOX[nm] = { vox: V, look: PROJ_LOOK[nm] || PROJ_LOOK.pebble }; }
    return { mesh: PROJ[nm], look: PROJ_LOOK[nm] || PROJ_LOOK.pebble, key: nm };
  }
  if (!p.__mesh) {
    const V = new Vox(); try { p.build(V, KIT); } catch (e) { console.error('[VOX] projectile', e); PROJ_BUILD.pebble(V); } p.__mesh = meshVox(V);
    let h = 2166136261; for (const e of V.m.values()) for (const n of e) h = Math.imul(h ^ (n & 0xffffff), 16777619);
    p.__key = 'c' + (h >>> 0).toString(36);
  }
  const look = { spin: p.spin || 'tumble', glow: p.glow ? [p.glow.r || .2, rgb(p.glow.color ?? 0xffd27a)] : null, trail: cols(p.trail), burst: cols(p.burst) || C_SPARK, size: p.size || 1 };
  if (!PROJ_VOX[p.__key]) { const V = new Vox(); try { p.build(V, KIT); } catch (e) { PROJ_BUILD.pebble(V); } PROJ_VOX[p.__key] = { vox: V, look }; }
  return { mesh: p.__mesh, look, key: p.__key };
}

// ============================================================ poses
function newPose() { const P = []; for (let i = 0; i < 14; i++) P.push({ rx: 0, ry: 0, rz: 0, tx: 0, ty: 0, tz: 0, sx: 1, sy: 1, sz: 1 }); return P; }
function resetPose(P) { for (const b of P) { b.rx = b.ry = b.rz = b.tx = b.ty = b.tz = 0; b.sx = b.sy = b.sz = 1; } }
function boneMats(tpl, P) {
  const out = new Float32Array(224), W = new Array(14);
  for (let i = 0; i < 14; i++) {
    const p = tpl.piv[i], q = P[i];
    let L = M4.T(p[0] + q.tx, p[1] + q.ty, p[2] + q.tz);
    if (q.ry) L = M4.mul(L, M4.RY(q.ry)); if (q.rx) L = M4.mul(L, M4.RX(q.rx)); if (q.rz) L = M4.mul(L, M4.RZ(q.rz));
    if (q.sx !== 1 || q.sy !== 1 || q.sz !== 1) L = M4.mul(L, M4.S(q.sx, q.sy, q.sz));
    L = M4.mul(L, M4.T(-p[0], -p[1], -p[2]));
    W[i] = tpl.par[i] >= 0 ? M4.mul(W[tpl.par[i]], L) : L; out.set(W[i], i * 16);
  }
  return { out, W };
}
const seg = (p, a, b) => clamp((p - a) / (b - a), 0, 1);
function hopPose(J, p) {
  const f = J.fig;
  if (p < .2) { const k = Math.sin(p / .2 * Math.PI / 2); f.sy *= 1 - .17 * k; f.sx *= 1 + .08 * k; f.sz *= 1 + .08 * k; J.armA.rx += .4 * k; J.armB.rx += .4 * k; }
  else if (p < .8) { const k = (p - .2) / .6, s = Math.sin(k * Math.PI); f.sy *= 1 + .14 * (1 - k); f.sx *= 1 - .05 * (1 - k); f.sz *= 1 - .05 * (1 - k); J.armA.rz -= .5 * s; J.armB.rz += .5 * s; J.legA.rx = -.35 * s; J.legB.rx = .25 * s; }
  else { const s = Math.sin((p - .8) / .2 * Math.PI); f.sy *= 1 - .2 * s; f.sx *= 1 + .1 * s; f.sz *= 1 + .1 * s; }
}
const hopHeight = (p, h) => (p < .2 || p > .8) ? 0 : Math.sin((p - .2) / .6 * Math.PI) * h;

// action styles: duration (s) and impact points (fraction of the duration)
const STYLES = {
  swing: { d: .72, imp: [.46] }, thrust: { d: .62, imp: [.42] }, bash: { d: .85, imp: [.42] }, slam: { d: .9, imp: [.52] },
  shoot: { d: .8, imp: [.56] }, triple: { d: 1.2, imp: [.32, .58, .84] }, throw: { d: .55, imp: [.3] }, volley: { d: .9, imp: [.36, .46, .56] },
  cast: { d: .85, imp: [.56] }, bigcast: { d: 1.2, imp: [.7] }, zap: { d: .8, imp: [.5] }, heal: { d: 1.05, imp: [.55] },
  breath: { d: 1.15, imp: [.32] }, leap: { d: 1.3, imp: [.72] }, spin: { d: .9, imp: [.5] }, roar: { d: 1.0, imp: [.42] }, clash: { d: .8, imp: [.4] },
  custom: { d: 1.0, imp: [.5] },
};
const DEF_STYLE = { tank: 'swing', fighter: 'swing', ranger: 'shoot', caster: 'cast', support: 'zap' };
const DEF_SUPER = { swing: 'bash', thrust: 'spin', bash: 'bash', slam: 'leap', shoot: 'triple', throw: 'volley', cast: 'bigcast', zap: 'heal', breath: 'breath', custom: 'custom' };
function actPose(a, J, st, p, power) {
  const f = J.fig, bo = J.body, A = J.armA, Bb = J.armB, pr = J.prop;
  if (st === 'swing') {
    const w = eOut(seg(p, 0, .38)), s = eIn(seg(p, .38, .5)), r = eInOut(seg(p, .5, 1)), a0 = A.rx, p0 = pr.rx;
    A.rx = lerp(lerp(lerp(a0, -2.75, w), .15, s), a0, r); pr.rx = lerp(lerp(lerp(p0, p0 + .4, w), p0 + .95, s), p0, r);
    bo.ry = lerp(lerp(0, .4, w), -.32, s) * (1 - r); bo.rx = lerp(lerp(0, .1, w), -.16, s) * (1 - r);
    f.sy *= 1 - .06 * w * (1 - s) + .05 * s * (1 - r);
  } else if (st === 'thrust') {
    const w = eOut(seg(p, 0, .34)), s = eIn(seg(p, .34, .44)), r = eInOut(seg(p, .56, 1)), a0 = A.rx;
    A.rx = lerp(lerp(lerp(a0, a0 + .45, w), -1.5, s), a0, r); A.rz = lerp(A.rz, A.rz + .25, s * (1 - r));
    f.tz = lerp(-1.6 * w, 3.6, s) * (1 - r); bo.rx = (-.08 * w + .14 * s) * (1 - r); bo.ry = (.25 * w - .2 * s) * (1 - r);
    f.sy *= 1 - .05 * w * (1 - s);
  } else if (st === 'bash') {
    const w = eOut(seg(p, 0, .25)), l = eIn(seg(p, .25, .42)), r = eInOut(seg(p, .62, 1)), b0 = Bb.rx;
    f.tz = lerp(-2.5 * w, 7, l) * (1 - r); Bb.rx = lerp(lerp(lerp(b0, .3, w), -1.35, l), b0, r); Bb.rz += .25 * l * (1 - r);
    bo.rx = (-.1 * w - .2 * l) * (1 - r); f.sy *= 1 - .08 * w * (1 - l) + .06 * l * (1 - r); J.head.rx -= .15 * l * (1 - r);
  } else if (st === 'slam' || st === 'leap') {
    const lp = st === 'leap', q = lp ? seg(p, .55, .72) : 0;
    const w = lp ? eOut(seg(p, .1, .5)) : eOut(seg(p, 0, .42)), s = lp ? eIn(q) : eIn(seg(p, .42, .52)), r = eInOut(seg(p, lp ? .8 : .6, 1));
    const a0 = A.rx, p0 = pr.rx, b0 = Bb.rx;
    A.rx = lerp(lerp(lerp(a0, -2.95, w), -.65, s), a0, r); pr.rx = lerp(lerp(lerp(p0, p0 - .3, w), p0 + 1.7, s), p0, r);
    Bb.rx = lerp(lerp(b0, -2.6 * w, 1) * (1 - s), b0, r);
    bo.rx = lerp(.14 * w, -.28, s) * (1 - r); f.sy *= (1 - .05 * w * (1 - s)) * (1 - .16 * s * (1 - r)); f.sx *= 1 + .08 * s * (1 - r); f.sz *= 1 + .08 * s * (1 - r);
    if (lp && p < .12) { const k = Math.sin(p / .12 * Math.PI / 2); f.sy *= 1 - .18 * k; f.sx *= 1 + .08 * k; }
  } else if (st === 'shoot' || st === 'triple') {
    const shots = st === 'shoot' ? [.56] : [.32, .58, .84];
    let k = 0, rel = 0;
    for (const sp of shots) { const s0 = sp - (st === 'shoot' ? .5 : .22); if (p >= s0 && p < sp) k = eOut((p - s0) / (sp - s0)); if (p >= sp && p < sp + .12) rel = 1 - (p - sp) / .12; }
    const aim = eOut(seg(p, 0, .15)) * (1 - eInOut(seg(p, .9, 1)));
    Bb.rx = lerp(Bb.rx, -1.5, aim); J.prop2.rx = lerp(J.prop2.rx, 0, aim); J.prop2.rz = lerp(J.prop2.rz, 0, aim); Bb.rz = lerp(Bb.rz, 0, aim);
    A.rx = lerp(A.rx, -1.45, Math.max(k, rel * .8) * aim); A.tz = -3.2 * k + 1.5 * rel; A.ry = .3 * k;
    bo.ry = .28 * aim; bo.rx = .05 * k - .06 * rel; f.sy *= 1 - .05 * rel;
    if (a.spec.ammo === 'prop') { for (const sp of shots) if (p >= sp && p < sp + (st === 'shoot' ? .3 : .12)) { pr.sx = pr.sy = pr.sz = 0; } }
  } else if (st === 'throw' || st === 'volley') {
    const w = eOut(seg(p, 0, .28)), s = eIn(seg(p, .28, .4)), r = eInOut(seg(p, .45, 1)), a0 = A.rx, b0 = Bb.rx;
    A.rx = lerp(lerp(lerp(a0, .5, w), -1.9, s), a0, r);
    if (st === 'volley') Bb.rx = lerp(lerp(lerp(b0, .5, w), -1.9, s), b0, r);
    bo.ry = (.3 * w - .45 * s) * (1 - r); f.sy *= 1 - .05 * w * (1 - s);
    if (a.spec.ammo === 'prop' && p > .3 && p < .9) pr.sx = pr.sy = pr.sz = 0;
  } else if (st === 'cast' || st === 'bigcast') {
    const big = st === 'bigcast', ip = big ? .7 : .56;
    const w = eOut(seg(p, 0, ip - .08)), s = eIn(seg(p, ip - .08, ip)), r = eInOut(seg(p, ip + .05, 1)), a0 = A.rx, b0 = Bb.rx;
    A.rx = lerp(lerp(lerp(a0, -2.5, w), -.5, s), a0, r); A.rz = lerp(A.rz, -.2, w * (1 - r));
    if (big) Bb.rx = lerp(lerp(lerp(b0, -2.5, w), -.5, s), b0, r);
    if (a.spec.ammo === 'prop') { const g = p < ip ? 1 + (big ? 1.1 : .45) * w : (p < .93 ? 0 : (p - .93) / .07); pr.sx *= g; pr.sy *= g; pr.sz *= g; }
    bo.rx = (.1 * w - .2 * s) * (1 - r); f.sy *= 1 - .07 * w * (1 - s) + .06 * s * (1 - r);
    J.extra.sy *= 1 + (big ? .6 : .25) * w * (1 - r);
  } else if (st === 'zap' || st === 'heal') {
    const heal = st === 'heal', w = eOut(seg(p, 0, .45)), s = eIn(seg(p, .45, .55)), r = eInOut(seg(p, .6, 1));
    if (heal) { pr.ty += 5 * w * (1 - r); A.rx = lerp(A.rx, -.5, w * (1 - r)); f.sy *= 1 + .08 * w * (1 - r); J.head.rx -= .25 * w * (1 - r); Bb.rz += .9 * w * (1 - r); }
    else { A.rx = lerp(A.rx, lerp(.25, -.75, s), (w) * (1 - r)); bo.rx = (.06 * w - .14 * s) * (1 - r); }
    J.extra.rx += (heal ? -.2 : .5 * s) * (1 - r);
    a.glowK = 1 + (heal ? 1.5 : 1.2) * Math.sin(Math.PI * seg(p, .3, .8));
  } else if (st === 'breath') {
    const w = eOut(seg(p, 0, .3)), s = eOut(seg(p, .3, .4)), hold = seg(p, .3, .85), r = eInOut(seg(p, .85, 1));
    J.head.rx += (-.32 * w + .5 * s) * (1 - r); bo.rx += (-.12 * w + .16 * s) * (1 - r);
    f.sy *= 1 + .07 * w * (1 - s) - .04 * hold * (1 - r); A.rx -= .3 * w * (1 - r); Bb.rx -= .3 * w * (1 - r);
  } else if (st === 'spin') {
    const w = eOut(seg(p, 0, .18)), sp = eInOut(seg(p, .18, .78)), r = eInOut(seg(p, .78, 1));
    f.ry = sp * TAU * (power ? 2 : 1); A.rz -= 1.3 * w * (1 - r); A.rx = lerp(A.rx, -1.3, w * (1 - r)); Bb.rz += .9 * w * (1 - r);
    f.sy *= 1 - .08 * w * (1 - sp) + .04 * Math.sin(sp * Math.PI);
  } else if (st === 'roar') {
    const w = eOut(seg(p, 0, .3)), s = eOut(seg(p, .3, .45)), r = eInOut(seg(p, .7, 1));
    J.head.rx -= (.15 * w + .3 * s) * (1 - r); A.rz -= 1.0 * s * (1 - r); Bb.rz += 1.0 * s * (1 - r); A.rx -= .6 * s * (1 - r); Bb.rx -= .6 * s * (1 - r);
    f.sy *= 1 - .08 * w * (1 - s) + .08 * s * (1 - r); bo.rx -= .12 * s * (1 - r);
  } else if (st === 'clash') {
    const k = Math.sin(Math.PI * p); A.rx -= 1.2 * k; A.rz -= .5 * k; f.sy *= 1 + .1 * k; J.head.rx -= .15 * k; Bb.rx -= .9 * k;
  }
}

// ============================================================ actors (one per view)
function mkActor(tpl) {
  const P = newPose(), J = {}; BONE_NAMES.forEach((n, i) => { J[n] = P[i]; });
  const a = { tpl, P, J, x: 0, y: 0, z: 0, yaw: 0, size: 1, sizeK: 1, act: null, spec: {}, hop: null, hitT: 9, dieT0: null, spawnT: -9, hide: [0, 0, 0], seed: Math.random() * TAU,
    blinkUntil: 0, nextBlink: .8 + Math.random() * 2.5, dbl: 0, fid: null, nextFid: 2.5 + Math.random() * 4, fx: [], proj: [], arcs: [], breath: null, glowK: 1, last: -1, M: null, W: null };
  a.A = { t: 0, s: 0, ph: 0, power: false, hide: a.hide, piv: n => tpl.piv[B[n]], K: KIT, actor: a,
    burst: (p, n, c, o = {}) => burst(a, p, n, cols(c) || C_SPARK, o.speed || 1.2, o.size || .035, o.life || .5, o.gravity ?? 3, o.up ?? 1),
    at: (bone, p) => wp(a, B[bone], p), shoot: (o = {}) => launch(a, Object.assign({}, a.spec, o)), forward: (d = 1, y = .35) => fwdPt(a, d, y) };
  return a;
}
function wp(a, bi, p) { const q = M4.xf(a.W[bi], p); return M4.xf(a.M, q); }
function fwdPt(a, d, y) { const k = a.size * a.tpl.scale; return [a.x + Math.sin(a.yaw) * d, y * k, a.z + Math.cos(a.yaw) * d]; }
function handPt(a, spec) {
  if (spec.from) return wp(a, B[spec.from.bone || 'armA'], spec.from.at || [0, 0, 0]);
  const t = a.tpl;
  if (spec.ammo === 'prop') return wp(a, B.prop, t.piv[B.prop]);
  const pa = t.piv[B.armA]; return wp(a, B.armA, [pa[0], pa[1] - 5.5, pa[2] + 1.5]);
}
function burst(a, p, n, cs, sp, size, life, grav, up = 1) {
  const k = a.size * a.tpl.scale;
  for (let i = 0; i < n; i++) {
    const an = Math.random() * TAU, s = sp * (.4 + Math.random() * .8) * k;
    a.fx.push({ x: p[0], y: p[1], z: p[2], vx: Math.cos(an) * s, vy: (Math.random() * .8 + .5) * sp * up * k, vz: Math.sin(an) * s, s: size * k * (.7 + Math.random() * .6), c: cs[Math.floor(Math.random() * cs.length)], e: cs === C_DUST ? 0 : 1, life: life * (.7 + Math.random() * .6), age: 0, g: grav * k });
  }
}
function ring(a, y, n, cs, sp, size) { const k = a.size * a.tpl.scale; for (let i = 0; i < n; i++) { const an = i / n * TAU; a.fx.push({ x: a.x + Math.cos(an) * .25 * k, y, z: a.z + Math.sin(an) * .25 * k, vx: Math.cos(an) * sp * k, vy: .3 * k, vz: Math.sin(an) * sp * k, s: size * k, c: cs[i % cs.length], e: 1, life: .45, age: 0, g: 1 }); } }
function launch(a, spec, yawOff = 0, sizeMul = 1) {
  const pm = projMesh(a.tpl, spec), from = handPt(a, spec), reach = (spec.reach || 1.25) * (a.size > .7 ? 1 : a.size + .3);
  const yaw = a.yaw + yawOff, k = a.size * a.tpl.scale;
  const to = [a.x + Math.sin(yaw) * reach, .3 * k, a.z + Math.cos(yaw) * reach];
  a.proj.push({ pm, from, to, yaw, t: 0, d: spec.flight || .4, h: spec.arc ?? .25, size: (pm.look.size || 1) * (spec.projSize || 1) * sizeMul * (a.power ? 1.5 : 1) * a.size, spin: 0 });
}
function arc(a, from, to, heal) { a.arcs.push({ from, to, t0: a.A.t, d: heal ? .45 : .3, heal }); }
function play(a, name, t) {
  const m = a.tpl.m;
  if (a.dieT0 != null && name !== 'death') return;
  if (name === 'hit') { a.hitT = 0; a.hitAt = t; if (a.W) burst(a, wp(a, B.body, [0, 8, 3]), 6, C_SPARK, 1.3, .035, .3, 3); if (m.hooks && m.hooks.hit) m.hooks.hit(a.A); return; }
  if (name === 'hop') { if (!a.act) a.hop = { t0: t, d: m.hopTime || .46 }; return; }
  if (name === 'death') { if (a.dieT0 == null) { a.dieT0 = t; a.act = null; a.hop = null; a.burst = false; } return; }
  if (name !== 'attack' && name !== 'super') return;
  const atk = Object.assign({ style: DEF_STYLE[m.cls] || 'swing' }, m.attack || {});
  const spec = name === 'super' ? Object.assign({}, atk, { style: DEF_SUPER[atk.style] || atk.style }, m.super || {}) : atk;
  const S = STYLES[spec.style] || STYLES.swing;
  a.spec = spec; a.power = name === 'super'; a.A.power = a.power; a.hop = null;
  a.act = { name, style: spec.style, t0: t, d: (spec.time || S.d), imps: spec.impacts || S.imp, done: 0 };
  if (a.power && a.W) { const k = a.size * a.tpl.scale; for (let i = 0; i < 14; i++) { const an = i / 14 * TAU; a.fx.push({ x: a.x + Math.cos(an) * .3 * k, y: .05, z: a.z + Math.sin(an) * .3 * k, vx: 0, vy: (.9 + Math.random() * .6) * k, vz: 0, s: .03 * k, c: C_GOLD[i % 3], e: 1, life: .7, age: 0, g: -.2 }); } }
}
function impact(a, k) {
  const sp = a.spec, st = a.act.style, m = a.tpl.m, pw = a.power, K = a.size * a.tpl.scale;
  const front = () => { const p = fwdPt(a, .42 * K, .45); return p; };
  if (st === 'swing' || st === 'thrust' || st === 'spin') burst(a, front(), pw ? 14 : 7, cols(sp.sparks) || (pw ? C_GOLD : C_SPARK), 1.4, .035, .35, 3);
  else if (st === 'bash') { burst(a, front(), 10, cols(sp.sparks) || C_SPARK, 1.6, .04, .35, 3); burst(a, fwdPt(a, .3 * K, .03), 6, C_DUST, .7, .04, .5, 3); }
  else if (st === 'slam') { burst(a, fwdPt(a, .45 * K, .05), 8, C_DUST, .8, .04, .5, 3); burst(a, fwdPt(a, .45 * K, .1), 8, cols(sp.sparks) || C_STORM, 1.6, .035, .4, 3); }
  else if (st === 'leap') { ring(a, .04, 16, cols(sp.sparks) || [[1, .92, .4], [.85, .75, 1]], 2.4, .045); burst(a, [a.x, .05, a.z], 14, cols(sp.sparks) || C_STORM, 2, .04, .5, 4, .5); }
  else if (st === 'roar' || st === 'clash') ring(a, .3 * K, 14, cols(sp.sparks) || C_GOLD, 1.6, .035);
  else if (st === 'shoot' || st === 'triple' || st === 'throw' || st === 'cast' || st === 'bigcast') { launch(a, sp, 0, st === 'bigcast' ? 1.7 : 1); if (sp.hides) a.hide[k % 3] = 1; }
  else if (st === 'volley') { launch(a, sp, (k - 1) * .35); if (sp.hides) a.hide[k % 3] = 1; }
  else if (st === 'zap') arc(a, handPt(a, sp), fwdPt(a, sp.reach || 1.15, .4), false);
  else if (st === 'heal') { const from = handPt(a, sp); for (const an of [-1.2, 0, 1.2]) arc(a, from, [a.x + Math.sin(a.yaw + an) * .9, .35 * K, a.z + Math.cos(a.yaw + an) * .9], true); burst(a, [a.x, .4 * K, a.z], 12, C_HEAL, .7, .03, .8, -.6); }
  else if (st === 'breath') a.breath = { from: sp.from, colors: cols(sp.colors) || C_FIRE };
  if (m.hooks && m.hooks.impact) m.hooks.impact(k, a.A, st, a.act.name);
}
function idlePose(a, t) {
  const J = a.J, m = a.tpl.m, I = m.idle || {};
  const ph = t * TAU * (I.rate || 1.05) + a.seed, s = Math.sin(ph), br = I.breathe ?? 1, sw = I.sway ?? 1, as = I.swing ?? 1;
  J.fig.sy = 1 + .028 * s * br; J.fig.sx = J.fig.sz = 1 - .014 * s * br;
  J.head.rz = .045 * Math.sin(ph * .5) * sw; J.head.rx = .03 * Math.sin(ph + 1) * sw;
  J.armA.rx = -.12 + .06 * s * as; J.armA.rz = -.06; J.armB.rx = -.12 - .06 * s * as; J.armB.rz = .06;
  J.extra.rx = .12 + .1 * Math.sin(ph * 1.3) * (I.extraSwing ?? 1);
  if (I.pose) for (const n in I.pose) { const b = J[n]; if (!b) continue; const o = I.pose[n]; for (const k in o) { if (k[0] === 's') b[k] *= o[k]; else b[k] += o[k]; } }
  if (I.bob) for (const n in I.bob) { const b = J[n]; if (!b) continue; const o = I.bob[n], w = Math.sin(t * TAU * (o.rate || 1) + a.seed + (o.phase || 0)); for (const k in o) { if (k === 'rate' || k === 'phase') continue; if (k[0] === 's') b[k] *= 1 + o[k] * w; else b[k] += o[k] * w; } }
  a.A.s = s; a.A.ph = ph; a.A.t = t;
  if (m.hooks && m.hooks.idle) m.hooks.idle(J, t, a.A);
  // fidgets: glance around, twirl the prop, shift weight
  if (I.fidget !== false && !a.noFid && !a.act && !a.hop) {
    if (!a.fid && t > a.nextFid) a.fid = { t0: t, kind: (I.fidgets || ['glance', 'twirl', 'shift'])[Math.floor(Math.random() * (I.fidgets || [0, 0, 0]).length)], d: 1.3, side: Math.random() < .5 ? -1 : 1 };
    if (a.fid) {
      const p = (t - a.fid.t0) / a.fid.d;
      if (p >= 1) { a.fid = null; a.nextFid = t + 3.5 + Math.random() * 4.5; }
      else {
        const k = Math.sin(p * Math.PI), sd = a.fid.side;
        if (a.fid.kind === 'glance') { J.head.ry += .42 * sstep(0, .25, p) * sstep(1, .75, p) * sd; }
        else if (a.fid.kind === 'twirl') { J.armA.rx -= .3 * k; J.prop.rz += .45 * Math.sin(p * TAU * 2) * k; J.prop2.rz -= .25 * Math.sin(p * TAU * 2) * k; }
        else if (a.fid.kind === 'shift') { J.fig.rz += .05 * k * sd; J.fig.tx += .6 * k * sd; J.head.rz -= .05 * k * sd; }
        if (m.hooks && m.hooks.fidget) m.hooks.fidget(J, p, a.A, a.fid.kind);
      }
    }
  }
}
function stepActor(a, t, dt) {
  const m = a.tpl.m, J = a.J; resetPose(a.P); a.glowK = 1; a.A.t = t;
  idlePose(a, t);
  let hy = 0;
  if (a.hop) {
    const p = (t - a.hop.t0) / a.hop.d;
    if (p >= 1) a.hop = null; else { hopPose(J, p); hy = hopHeight(p, .3 * a.size); if (m.hooks && m.hooks.hop) { const r = m.hooks.hop(J, p, a.A); if (typeof r === 'number') hy = r * a.size; } }
  }
  let p = 0;
  if (a.act) {
    p = (t - a.act.t0) / a.act.d;
    if (p >= 1) { a.act = null; a.hide[0] = a.hide[1] = a.hide[2] = 0; a.breath = null; a.power = false; a.A.power = false; }
    else {
      actPose(a, J, a.act.style, p, a.power);
      if (a.act.style === 'leap') { const q = seg(p, .1, .72); hy = Math.max(hy, Math.sin(q * Math.PI) * .6 * a.size); }
      const hook = m.hooks && (a.act.name === 'super' ? (m.hooks.super || null) : m.hooks.attack);
      if (hook) { const r = hook(J, p, a.A, a.act.style); if (typeof r === 'number') hy = r * a.size; }
    }
  }
  if (a.hitT < .35) { const k = Math.sin((1 - a.hitT / .35) * Math.PI); J.fig.rx -= .16 * k; J.fig.sy *= 1 - .1 * k; J.fig.sx *= 1 + .05 * k; J.fig.sz *= 1 + .05 * k; }
  let dead = false;
  if (a.dieT0 != null) {
    const el = t - a.dieT0, k = clamp(el / .32, 0, 1);
    J.fig.rx -= .7 * eIn(k); J.fig.sy *= 1 - .25 * k; J.fig.sx *= 1 + .1 * k; J.fig.sz *= 1 + .1 * k; J.armA.rz -= 1.2 * k; J.armB.rz += 1.2 * k;
    if (m.hooks && m.hooks.death) m.hooks.death(J, k, a.A);
    if (el > .32) dead = true;
    if (el > 1.9) { a.dieT0 = null; a.spawnT = t; dead = false; }
  }
  a.hitT += dt;
  const pop = t - a.spawnT < .35 ? Math.max(.01, eBack((t - a.spawnT) / .35)) : 1;
  a.sizeK = pop;
  // matrices
  const s = VS * a.tpl.scale * a.size * pop;
  a.M = M4.mul(M4.mul(M4.T(a.x, hy, a.z), M4.RY(a.yaw)), M4.mul(M4.S(s, s, s), M4.T(0, 2, 0)));
  const bm = boneMats(a.tpl, a.P); a.W = bm.W; a.bones = bm.out; a.hy = hy;
  if (a.dieT0 != null && dead && !a.burst) { a.burst = true; burst(a, [a.x, .45 * a.size, a.z], 34, a.tpl.debris, 1.6, .055, 1.6, 7, 1.1); burst(a, [a.x, .5 * a.size, a.z], 10, C_DUST, .8, .04, .6, 1, .6); }
  if (a.act) while (a.act && a.act.done < a.act.imps.length && p >= a.act.imps[a.act.done]) { impact(a, a.act.done); a.act.done++; }
  a.dead = dead;
  // breath stream
  if (a.breath && a.act && p > .32 && p < .85) {
    const b = a.breath, k = a.size * a.tpl.scale, from = b.from ? wp(a, B[b.from.bone || 'head'], b.from.at) : wp(a, B.head, [0, a.tpl.piv[B.head][1] + 3, 7]);
    for (let i = 0; i < 3; i++) { const sy = a.yaw + (Math.random() - .5) * .5, sp = (1.6 + Math.random() * 1.2) * k * (a.power ? 1.4 : 1);
      a.fx.push({ x: from[0], y: from[1], z: from[2], vx: Math.sin(sy) * sp, vy: (Math.random() - .3) * .5 * k, vz: Math.cos(sy) * sp, s: (.03 + Math.random() * .03) * k, c: b.colors[Math.floor(Math.random() * b.colors.length)], e: 1, life: .45, age: 0, g: -.3, grow: 1 }); }
  }
  // dynamic particles
  for (const q of a.fx) { q.age += dt; q.vy -= q.g * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; if (q.y < q.s * .5 && q.vy < 0) { q.y = q.s * .5; q.vy *= -.35; q.vx *= .55; q.vz *= .55; } }
  a.fx = a.fx.filter(q => q.age < q.life);
  for (const pj of a.proj) {
    pj.t += dt; const k = clamp(pj.t / pj.d, 0, 1); pj.spin += dt * 22;
    pj.x = lerp(pj.from[0], pj.to[0], k); pj.z = lerp(pj.from[2], pj.to[2], k); pj.y = lerp(pj.from[1], pj.to[1], k) + 4 * pj.h * k * (1 - k) * a.size;
    const tr = pj.pm.look.trail; if (tr && Math.random() < .8) a.fx.push({ x: pj.x, y: pj.y, z: pj.z, vx: 0, vy: .2, vz: 0, s: .022 * pj.size, c: tr[Math.floor(Math.random() * tr.length)], e: 1, life: .25, age: 0, g: 0 });
    if (k >= 1) { pj.done = true; burst(a, [pj.x, pj.y, pj.z], a.power ? 16 : 8, pj.pm.look.burst || C_SPARK, 1.2, .035, .35, 3); }
  }
  a.proj = a.proj.filter(q => !q.done);
  a.arcs = a.arcs.filter(r => t - r.t0 < r.d);
}
function drawActor(S, a, t) {
  const tp = a.tpl, m = tp.m, sc = VS * tp.scale * a.size * a.sizeK;
  if (!a.dead) {
    if (t > a.nextBlink) { a.blinkUntil = t + .12; a.nextBlink = t + 2.2 + Math.random() * 2.8; if (Math.random() < .22) a.dbl = t + .27; }
    if (a.dbl && t > a.dbl) { a.blinkUntil = t + .1; a.dbl = 0; }
    const flash = a.hitT < .09 ? (1 - a.hitT / .09) * .2 : 0;
    S.draws.push({ mesh: tp.mesh, model: a.M, bones: a.bones, flash, flashC: [1, .82, .7], yh: tp.H, blink: t < a.blinkUntil ? 1 : 0, lid: tp.lid });
    if (!a.noAmb) for (const g of tp.glows) {
      const bw = a.W[g.b]; if (Math.abs(bw[0]) + Math.abs(bw[5]) + Math.abs(bw[10]) < .05) continue;
      const p = wp(a, g.b, g.p), fl = 1 + g.fl * Math.sin(t * 13 + p[0] * 5);
      S.glows.push(p[0], p[1], p[2], g.r * a.size * a.sizeK * (.8 + .2 * a.glowK), g.c, g.a * fl * a.glowK);
    }
    if (!a.noAmb) for (let ei = 0; ei < tp.emit.length; ei++) {
      const E = tp.emit[ei], n = E.n;
      for (let i = 0; i < n; i++) {
        const h1 = hash3(i, ei, 1) - .5, h2 = hash3(i, ei, 2) - .5, h3 = hash3(i, ei, 3) - .5;
        let p, size = E.size, c;
        if (E.kind === 'flame') { const ph = frac(t * 1.15 * E.speed + i / n + a.seed); p = [E.at[0] + h1 * E.sp[0] + Math.sin(ph * 6 + i) * 1.2 * ph, E.at[1] + ph * E.rise, E.at[2] + h2 * E.sp[2]]; c = E.c[Math.min(E.c.length - 1, Math.floor(ph * E.c.length))]; size *= (1 - ph * .7) * 1.1; }
        else if (E.kind === 'spark') { const fr = Math.floor(t * 15 * E.speed) + i * 31; if (hash3(fr, i, 5 + ei) < E.chance) continue; p = [E.at[0] + (hash3(fr, 1, i) - .5) * E.sp[0], E.at[1] + (hash3(fr, 2, i) - .5) * E.sp[1], E.at[2] + (hash3(fr, 3, i) - .5) * E.sp[2]]; c = E.c[i % E.c.length]; size *= .5 + hash3(fr, 4, i) * .5; }
        else if (E.kind === 'rise' || E.kind === 'bubble') { const ph = frac(t * .5 * E.speed + i / n + a.seed); p = [E.at[0] + h1 * E.sp[0] + Math.sin(ph * 7 + i) * .8, E.at[1] + h3 * E.sp[1] + ph * E.rise, E.at[2] + h2 * E.sp[2]]; c = E.c[i % E.c.length]; size *= ph > .8 ? (1 - ph) * 5 : 1; }
        else if (E.kind === 'smoke') { const ph = frac(t * .35 * E.speed + i / n + a.seed); p = [E.at[0] + h1 * E.sp[0] + ph * 1.5, E.at[1] + ph * E.rise, E.at[2] + h2 * E.sp[2]]; c = E.c[i % E.c.length]; size *= (.6 + ph) * (ph > .75 ? (1 - ph) * 4 : 1); }
        else if (E.kind === 'orbit') { const an = t * E.speed * TAU * .5 + i / n * TAU; p = [E.at[0] + Math.cos(an) * E.sp[0], E.at[1] + Math.sin(t * 2 + i) * E.sp[1] * .5, E.at[2] + Math.sin(an) * E.sp[0]]; c = E.c[i % E.c.length]; }
        else if (E.kind === 'drip') { const ph = frac(t * .6 * E.speed + i / n + a.seed); p = [E.at[0] + h1 * E.sp[0], E.at[1] - ph * E.rise, E.at[2] + h2 * E.sp[2]]; c = E.c[i % E.c.length]; size *= ph > .85 ? (1 - ph) * 6 : 1; }
        else continue;
        const w = wp(a, E.b, p); S.parts.push(w[0], w[1], w[2], sc * size, c, E.e);
      }
    }
    if (m.hooks && m.hooks.fx) m.hooks.fx(t, a.A, (p, size, c, e = 1) => { S.parts.push(p[0], p[1], p[2], sc * size, rgb(c), e); }, (p, r, c, al = .5) => S.glows.push(p[0], p[1], p[2], r * a.size, rgb(c), al));
  }
  for (const q of a.fx) { const k = 1 - q.age / q.life; S.parts.push(q.x, q.y, q.z, q.s * (q.grow ? (1 + (1 - k) * 1.5) * Math.sqrt(k) : Math.sqrt(k)), q.c, q.e); }
  for (const pj of a.proj) {
    let M = M4.mul(M4.T(pj.x, pj.y, pj.z), M4.RY(pj.yaw)); const look = pj.pm.look;
    if (look.spin === 'fly') M = M4.mul(M4.mul(M, M4.RX(Math.PI / 2)), M4.RX(pj.spin));
    else if (look.spin === 'arrow') M = M4.mul(M, M4.RX(Math.PI / 2 + (pj.t / pj.d - .5) * .8));
    else if (look.spin === 'tumble') M = M4.mul(M, M4.mul(M4.RY(pj.spin * .3), M4.RX(pj.spin * .21)));
    const s = VS * pj.size;
    S.draws.push({ mesh: pj.pm.mesh, model: M4.mul(M, M4.S(s, s, s)), noShadow: true, grad: 0 });
    if (look.glow) S.glows.push(pj.x, pj.y, pj.z, look.glow[0] * pj.size, look.glow[1], .6);
  }
  for (const r of a.arcs) {
    const seed = Math.floor(t * 24), N = 12; let prev = r.from;
    for (let i = 1; i <= N; i++) {
      const k = i / N, j = i === N ? 0 : .08 * a.size;
      const p = [lerp(r.from[0], r.to[0], k) + (hash3(seed, i, 1) - .5) * j * 2, lerp(r.from[1], r.to[1], k) + Math.sin(k * Math.PI) * .22 * a.size + (hash3(seed, i, 2) - .5) * j * 2, lerp(r.from[2], r.to[2], k) + (hash3(seed, i, 3) - .5) * j * 2];
      for (let s = 0; s < 3; s++) { const kk = s / 3; S.parts.push(lerp(prev[0], p[0], kk), lerp(prev[1], p[1], kk), lerp(prev[2], p[2], kk), .028 * a.size, r.heal ? [.85, 1, .7] : [1, .97, .75], 1); }
      prev = p;
    }
    S.glows.push(r.to[0], r.to[1], r.to[2], .16 * a.size, r.heal ? [.5, 1, .4] : [1, .9, .4], .35);
  }
}

// ============================================================ environments: hero dioramas (FORMAT.md §14)
// An environment is a small static voxel block the hero stands on (instead of the team ring): ground below
// y = 0 (part 0), props on top (part 1), in character voxels with the hero at the origin facing +z.
const WATER = 8;
const ENVS = Object.create(null), ENV_TPL = Object.create(null);
const ENV_CAM = { yaw: .42, pitch: .55, figYaw: -.12, sway: .06 };
// the board light seen from an environment turned by `yaw` (world = RY(yaw) · env)
function envLightDir(yaw) { const L = L_BOARD.dir, c = Math.cos(yaw), s = Math.sin(yaw); return [c * L[0] - s * L[2], L[1], s * L[0] + c * L[2]]; }
// env id for a model id: the env itself, the env whose `hero` names it, else its skinOf's env
function envOf(id) {
  if (id == null) return null; id = String(id);
  if (ENVS[id]) return id;
  for (const k in ENVS) { const h = ENVS[k].hero; if (h === id || (Array.isArray(h) && h.includes(id))) return k; }
  const m = MODELS[id]; return m && m.skinOf && m.skinOf !== id ? envOf(m.skinOf) : null;
}
function envTpl(id) {
  const key = String(id); if (ENV_TPL[key]) return ENV_TPL[key];
  const E = ENVS[key]; if (!E) return null;
  const V = new Vox();
  try { E.build(V, KIT, E.options || {}); }
  catch (e) { console.error('[VOX] env "' + key + '" failed to build', e); V.m.clear(); V.box(-12, 11, -4, -1, -9, 8, (x, y) => y === -1 ? 0x8fbf6a : 0x8a6a4a, 0); }
  const cam = Object.assign({}, ENV_CAM, E.camera || {});
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, z0 = 1e9, z1 = -1e9;
  for (const e of V.m.values()) {
    e[4] = e[1] < 0 ? 0 : 1; e[5] &= ~(16 | EYE); e.length = 6;
    x0 = Math.min(x0, e[0]); x1 = Math.max(x1, e[0] + 1); y0 = Math.min(y0, e[1]); y1 = Math.max(y1, e[1] + 1); z0 = Math.min(z0, e[2]); z1 = Math.max(z1, e[2] + 1);
  }
  // baked soft shadows (the app has no shadow map): 4 rays toward the light from every open top face;
  // glowing voxels neither cast nor take them
  const L = envLightDir(cam.yaw), solid = (x, y, z) => { const q = V.get(x, y, z); return !!q && !(q[5] & 3); };
  for (const e of V.m.values()) {
    if ((e[5] & 3) || V.has(e[0], e[1] + 1, e[2])) continue;
    let hits = 0;
    for (const o of [[.25, .25], [.75, .25], [.25, .75], [.75, .75]]) {
      let x = e[0] + o[0], y = e[1] + 1.02, z = e[2] + o[1];
      for (let i = 0; i < 160 && y < y1 + 1; i++) { x += L[0] * .5; y += L[1] * .5; z += L[2] * .5; if (solid(Math.floor(x), Math.floor(y), Math.floor(z))) { hits++; break; } }
    }
    if (hits) e[6] = 1 - (E.shadow ?? .3) * hits / 4;
  }
  const t = {
    id: key, E, V, mesh: meshVox(V, { cullAny: true, skipBottomBelow: 1e9 }), cam, stand: (E.stand || [0, 0, 0]).slice(0, 3),
    fp: { x0, x1, y0, y1, z0, z1, w: x1 - x0, d: z1 - z0 }, seed: hash3(key.length, key.charCodeAt(0) || 1, 7) * TAU,
    glows: (E.glows || []).map(g => ({ p: g.at || [0, 0, 0], r: g.r || .15, c: rgb(g.color ?? 0xffd27a), a: g.a ?? .55, fl: g.flicker ?? .12 })),
    emit: (E.particles || []).map(P => ({ kind: P.kind || 'spark', at: P.at || [0, 0, 0], sp: P.spread || [2, 2, 2], n: P.count || 6, speed: P.speed || 1, rise: P.rise ?? 8, size: P.size || 1, c: cols(P.colors) || C_SPARK, e: P.emissive ?? 1, chance: P.chance ?? .45 })),
  };
  ENV_TPL[key] = t; return t;
}
// ambient life of an environment (same emitter maths as a model's, in env voxels, through matrix M)
function drawEnvFx(S, et, M, t) {
  for (let gi = 0; gi < et.glows.length; gi++) {
    const g = et.glows[gi], p = M4.xf(M, g.p), fl = 1 + g.fl * Math.sin(t * 13 + gi * 5);
    S.glows.push(p[0], p[1], p[2], g.r, g.c, g.a * fl);
  }
  for (let ei = 0; ei < et.emit.length; ei++) {
    const E = et.emit[ei], n = E.n;
    for (let i = 0; i < n; i++) {
      const p = envEmitPoint(E, ei, i, t, et.seed); if (!p) continue;
      const w = M4.xf(M, p); S.parts.push(w[0], w[1], w[2], VS * p[3], p[4], E.e);
    }
  }
}
// one particle of emitter E (index ei) at time t: [x, y, z, size, color] in env voxels, or null when hidden
function envEmitPoint(E, ei, i, t, seed) {
  const n = E.n, h1 = hash3(i, ei, 1) - .5, h2 = hash3(i, ei, 2) - .5, h3 = hash3(i, ei, 3) - .5;
  let x, y, z, size = E.size, c;
  if (E.kind === 'flame') { const ph = frac(t * 1.15 * E.speed + i / n + seed); x = E.at[0] + h1 * E.sp[0] + Math.sin(ph * 6 + i) * 1.2 * ph; y = E.at[1] + ph * E.rise; z = E.at[2] + h2 * E.sp[2]; c = E.c[Math.min(E.c.length - 1, Math.floor(ph * E.c.length))]; size *= (1 - ph * .7) * 1.1; }
  else if (E.kind === 'spark') { const fr = Math.floor(t * 15 * E.speed) + i * 31; if (hash3(fr, i, 5 + ei) < E.chance) return null; x = E.at[0] + (hash3(fr, 1, i) - .5) * E.sp[0]; y = E.at[1] + (hash3(fr, 2, i) - .5) * E.sp[1]; z = E.at[2] + (hash3(fr, 3, i) - .5) * E.sp[2]; c = E.c[i % E.c.length]; size *= .5 + hash3(fr, 4, i) * .5; }
  else if (E.kind === 'rise' || E.kind === 'bubble') { const ph = frac(t * .5 * E.speed + i / n + seed); x = E.at[0] + h1 * E.sp[0] + Math.sin(ph * 7 + i) * .8; y = E.at[1] + h3 * E.sp[1] + ph * E.rise; z = E.at[2] + h2 * E.sp[2]; c = E.c[i % E.c.length]; size *= ph > .8 ? (1 - ph) * 5 : 1; }
  else if (E.kind === 'smoke') { const ph = frac(t * .35 * E.speed + i / n + seed); x = E.at[0] + h1 * E.sp[0] + ph * 1.5; y = E.at[1] + ph * E.rise; z = E.at[2] + h2 * E.sp[2]; c = E.c[i % E.c.length]; size *= (.6 + ph) * (ph > .75 ? (1 - ph) * 4 : 1); }
  else if (E.kind === 'orbit') { const an = t * E.speed * TAU * .5 + i / n * TAU; x = E.at[0] + Math.cos(an) * E.sp[0]; y = E.at[1] + Math.sin(t * 2 + i) * E.sp[1] * .5; z = E.at[2] + Math.sin(an) * E.sp[0]; c = E.c[i % E.c.length]; }
  else if (E.kind === 'drip') { const ph = frac(t * .6 * E.speed + i / n + seed); x = E.at[0] + h1 * E.sp[0]; y = E.at[1] - ph * E.rise; z = E.at[2] + h2 * E.sp[2]; c = E.c[i % E.c.length]; size *= ph > .85 ? (1 - ph) * 6 : 1; }
  else if (E.kind === 'fall') { const ph = frac(t * .3 * E.speed + i / n + seed); x = E.at[0] + h1 * E.sp[0] + Math.sin(ph * 5 + i * 2) * 1.6; y = E.at[1] + h3 * E.sp[1] - ph * E.rise; z = E.at[2] + h2 * E.sp[2] + Math.cos(ph * 4 + i) * 1.2; c = E.c[i % E.c.length]; size *= ph < .1 ? ph * 10 : ph > .9 ? (1 - ph) * 10 : 1; }
  else return null;
  return [x, y, z, size, c];
}
function defineEnv(id, env) {
  if (!env || typeof env.build !== 'function') { console.warn('[VOX] defineEnv("' + id + '"): env.build(V, K) is required'); return; }
  ENVS[id] = env; delete ENV_TPL[id];
}

// ============================================================ views
const VIEWS = new Set(), PT = new PBuf(PT_BUF), GW = new PBuf(GW_BUF);
let TILE = null, rafId = 0, IO = null;
function tileMesh() {
  if (TILE) return TILE; const V = new Vox();
  for (let x = 0; x < 11; x++) for (let z = 0; z < 11; z++) { const h = hash3(x, 7, z); V.set(x, 1, z, h < .12 ? 0xa8d383 : ((x + z) & 1 ? 0x9fcb79 : 0x98c572), 0); V.set(x, 0, z, 0x9b7a55, 0); }
  TILE = meshVox(V, { cullAny: true }); return TILE;
}
function findBg(el) {
  for (let e = el; e && e.nodeType === 1; e = e.parentElement) { const c = cssToHex(getComputedStyle(e).backgroundColor); if (c != null) return c; }
  return 0xf6f2ec;
}
function lightVP(L, c, R, depth = 40) { const e = [c[0] + L.dir[0] * depth * .5, c[1] + L.dir[1] * depth * .5, c[2] + L.dir[2] * depth * .5]; return M4.mul(M4.ortho(-R, R, -R, R, .1, depth), M4.lookAt(e, c, [0, 1, 0])); }
function renderView(v, t) {
  if (v.env) { const et = envTpl(v.env === true ? envOf(v.id) : v.env); if (et) return renderEnvView(v, t, et); }
  const r = v.cv.getBoundingClientRect(); if (r.width < 4 || r.height < 4) return;
  const dpr = Math.min(window.devicePixelRatio || 1, 2), w = Math.round(r.width * dpr), h = Math.round(r.height * dpr);
  if (v.cv.width !== w || v.cv.height !== h) { v.cv.width = w; v.cv.height = h; }
  const tpl = tplFor(v.id, v.team);
  if (!v.actor || v.actor.tpl !== tpl) { v.actor = mkActor(tpl); v.actor.spawnT = -9; }
  const a = v.actor, dt = a.last < 0 ? 0 : clamp(t - a.last, 0, .1); a.last = t;
  while (v.queue.length) play(a, v.queue.shift(), t);
  a.yaw = v.facing + (v.turn ? t * .42 : 0);
  a.size = v.board ? fit(v.id) : 1;
  stepActor(a, t, dt);
  if (v.bg == null) v.bg = findBg(v.el);
  const bg = rgb(v.bg), aspect = w / h;
  let cam, L, LVP;
  if (v.board) {
    const pitch = 55 * Math.PI / 180, f = 20 * Math.PI / 180, tg = Math.tan(f / 2), F = .66;
    const d = Math.max(1 / (F * 2 * tg * aspect), 1.3 / (F * 2 * tg)), tgt = [0, .42, 0];
    const eye = [0, tgt[1] + d * Math.sin(pitch), d * Math.cos(pitch)];
    cam = { V: M4.lookAt(eye, tgt, [0, 1, 0]), P: M4.persp(f, aspect, .5, 80), eye }; L = L_BOARD; LVP = lightVP(L, [0, .3, 0], 1.6);
  } else {
    const H = (tpl.H + 2) * VS * tpl.scale, fov = 25 * Math.PI / 180, dist = H * 3.2 / Math.min(1, aspect * 1.05), el = .3, tgt = [0, H * .5, 0];
    const eye = [0, tgt[1] + Math.sin(el) * dist, Math.cos(el) * dist];
    cam = { V: M4.lookAt(eye, tgt, [0, 1, 0]), P: M4.persp(fov, aspect, .1, 60), eye }; L = L_STUDIO; LVP = lightVP(L, [0, .6, 0], 1.8);
  }
  PT.reset(); GW.reset();
  const S = { w, h, bg, V: cam.V, P: cam.P, eye: cam.eye, L, LVP, draws: [], parts: PT, glows: GW, time: t, ground: v.tile ? null : { r: 6, bg, blob: a.dead ? 0 : .22 * a.sizeK } };
  if (v.tile) S.draws.push({ mesh: tileMesh(), model: M4.mul(M4.T(-.5, -2 / 11, -.5), M4.S(1 / 11, 1 / 11, 1 / 11)), grad: 0 });
  drawActor(S, a, t);
  renderScene(S, v.ctx);
}
// a hero on its environment: orthographic diorama camera (as the app draws it), the team ring hidden
function renderEnvView(v, t, et) {
  const r = v.cv.getBoundingClientRect(); if (r.width < 4 || r.height < 4) return;
  const dpr = Math.min(window.devicePixelRatio || 1, 2), w = Math.round(r.width * dpr), h = Math.round(r.height * dpr);
  if (v.cv.width !== w || v.cv.height !== h) { v.cv.width = w; v.cv.height = h; }
  const tpl = tplFor(v.id, v.team);
  if (!v.actor || v.actor.tpl !== tpl) { v.actor = mkActor(tpl); v.actor.spawnT = -9; }
  const a = v.actor, dt = a.last < 0 ? 0 : clamp(t - a.last, 0, .1); a.last = t;
  while (v.queue.length) play(a, v.queue.shift(), t);
  const cam = et.cam, yaw0 = cam.yaw + (v.envYaw || 0), yaw = yaw0 + (v.turn ? Math.sin(t * TAU / 14) * cam.sway : 0);
  const c = Math.cos(yaw), s = Math.sin(yaw), st = et.stand;
  a.size = 1; a.x = (c * st[0] + s * st[2]) * VS; a.z = (-s * st[0] + c * st[2]) * VS;
  a.yaw = yaw + cam.figYaw + (v.facing || 0);
  stepActor(a, t, dt);
  if (v.bg == null) v.bg = findBg(v.el);
  // framing: the env box and the figure's height at the resting yaw, so the frame holds still while it sways
  const P = cam.pitch, cp = Math.cos(P), sp = Math.sin(P), fp = et.fp, cr = Math.cos(yaw0), sr = Math.sin(yaw0);
  const top = Math.max(fp.y1, (tpl.H + 2) * tpl.scale), lift = 2 * VS * tpl.scale;
  let u0 = 1e9, u1 = -1e9, q0 = 1e9, q1 = -1e9;
  for (const X of [fp.x0, fp.x1]) for (const Y of [fp.y0, top]) for (const Z of [fp.z0, fp.z1]) {
    const wx = (cr * X + sr * Z) * VS, wy = Y * VS + lift, wz = (-sr * X + cr * Z) * VS, u = wx, q = wy * cp - wz * sp;
    u0 = Math.min(u0, u); u1 = Math.max(u1, u); q0 = Math.min(q0, q); q1 = Math.max(q1, q);
  }
  const aspect = w / h, pad = 1.06, hh = Math.max((q1 - q0) / 2, (u1 - u0) / 2 / aspect) * pad, hw = hh * aspect;
  const uc = (u0 + u1) / 2, qc = (q0 + q1) / 2, tgt = [uc, qc * cp, -qc * sp], D = 12, eye = [tgt[0], tgt[1] + sp * D, tgt[2] + cp * D];
  const Vm = M4.lookAt(eye, tgt, [0, 1, 0]), Pm = M4.ortho(-hw, hw, -hh, hh, .1, D * 2);
  const L = L_BOARD, LVP = lightVP(L, [0, .4, 0], Math.max(fp.w, fp.d, top) * VS * .8, 12);
  PT.reset(); GW.reset();
  const S = { w, h, bg: rgb(v.bg), V: Vm, P: Pm, eye, L, LVP, draws: [], parts: PT, glows: GW, time: t, ground: null };
  const EM = M4.mul(M4.mul(M4.T(0, lift, 0), M4.RY(yaw)), M4.S(VS, VS, VS));
  S.draws.push({ mesh: et.mesh, model: EM, grad: 0, noShadow: true });
  drawEnvFx(S, et, EM, t);
  drawActor(S, a, t);
  const fig = S.draws.find(q => q.mesh === tpl.mesh);
  if (fig && fig.bones) { fig.bones = Float32Array.from(fig.bones); fig.bones.fill(0, 0, 16); } // no team ring on an environment
  renderScene(S, v.ctx);
}
const BUDGET_MS = 9, STATS = { views: 0, visible: 0, drawn: 0, ms: 0 };
function loop(ts) {
  rafId = requestAnimationFrame(loop);
  const t = ts / 1000, t0 = performance.now(), vis = [];
  for (const v of VIEWS) if (v.visible) vis.push(v);
  vis.sort((p, q) => p.drawn - q.drawn);
  let n = 0;
  for (const v of vis) {
    if (n > 0 && performance.now() - t0 > BUDGET_MS) break;
    try { renderView(v, t); } catch (e) { if (!v.err) { v.err = 1; console.error('[VOX] view "' + v.id + '"', e); } }
    v.drawn = t; n++;
  }
  STATS.views = VIEWS.size; STATS.visible = vis.length; STATS.drawn = n; STATS.ms = Math.round((performance.now() - t0) * 10) / 10;
}
function view(container, id, opts = {}) {
  if (!container) throw new Error('VOX.view: container required');
  const cv = document.createElement('canvas'), size = opts.size;
  cv.style.display = 'block';
  if (size) { cv.style.width = size + 'px'; cv.style.height = size + 'px'; }
  else { cv.style.width = '100%'; cv.style.height = container.clientHeight > 8 ? '100%' : 'auto'; if (!(container.clientHeight > 8)) cv.style.aspectRatio = '1'; }
  container.appendChild(cv);
  const v = { el: container, cv, ctx: cv.getContext('2d'), id: String(id), team: opts.team || 'blue', turn: !!opts.turn, facing: opts.facing ?? (opts.board ? 0 : .45),
    board: opts.board ?? (size ? size <= 110 : false), tile: !!opts.tile, bg: opts.bg != null ? (typeof opts.bg === 'string' ? parseInt(opts.bg.replace('#', ''), 16) : opts.bg) : null,
    env: opts.env || null, envYaw: +opts.envYaw || 0, visible: !IO, drawn: -1, queue: [], actor: null };
  cv.__vox = v; VIEWS.add(v); if (IO) IO.observe(cv);
  if (!rafId) rafId = requestAnimationFrame(loop);
  return {
    play(action) { v.queue.push(action); },
    setFacing(rad) { v.facing = +rad || 0; },
    setTeam(team) { v.team = team; },
    destroy() { VIEWS.delete(v); if (IO) IO.unobserve(cv); cv.remove(); },
    canvas: cv,
  };
}
if ('IntersectionObserver' in window) IO = new IntersectionObserver(es => { for (const e of es) { const v = e.target.__vox; if (v) v.visible = e.isIntersecting; } }, { rootMargin: '120px' });

// ============================================================ export + sampling API (bake tools, overlap checkers)
// Deterministic: while a sampler steps, Math.random is swapped for a seeded generator, so the same
// (id, team, seed, action schedule, dt) always gives the same frames. Nothing here touches views.
function withRand(R, fn) { const saved = Math.random; Math.random = R; try { return fn(); } finally { Math.random = saved; } }
const POSE_KEYS = ['rx', 'ry', 'rz', 'tx', 'ty', 'tz', 'sx', 'sy', 'sz'];
function actionSpec(m, name) {
  const atk = Object.assign({ style: DEF_STYLE[m.cls] || 'swing' }, m.attack || {});
  return name === 'super' ? Object.assign({}, atk, { style: DEF_SUPER[atk.style] || atk.style }, m.super || {}) : atk;
}
function clipInfo(id, name) {
  const t = tplFor(id, 'blue'), m = t.m;
  if (name === 'attack' || name === 'super') { const sp = actionSpec(m, name), S = STYLES[sp.style] || STYLES.swing; return { duration: sp.time || S.d, impacts: (sp.impacts || S.imp).slice(), style: sp.style }; }
  if (name === 'hit') return { duration: .35, impacts: [0] };
  if (name === 'hop') return { duration: m.hopTime || .46, impacts: [] };
  if (name === 'death') return { duration: 1.9, impacts: [.32 / 1.9], topple: .32 };
  if (name === 'fidget') return { duration: 1.3, impacts: [], kinds: (m.idle && m.idle.fidget === false) ? [] : ((m.idle && m.idle.fidgets) || ['glance', 'twirl', 'shift']).slice() };
  return { duration: 1 / ((m.idle && m.idle.rate) || 1.05), impacts: [] };   // idle: one breath
}
function snapshot(a, t) {
  const S = { draws: [], parts: { a: [], push(x, y, z, s, c, e) { this.a.push([x, y, z, s, c[0], c[1], c[2], e]); } }, glows: { a: [], push(x, y, z, r, c, al) { this.a.push([x, y, z, r, c[0], c[1], c[2], al]); } } };
  drawActor(S, a, t);
  const proj = a.proj.map(pj => {
    const look = pj.pm.look; let ry = pj.yaw, rx = 0;
    if (look.spin === 'fly') rx = Math.PI / 2 + pj.spin; else if (look.spin === 'arrow') rx = Math.PI / 2 + (pj.t / pj.d - .5) * .8; else if (look.spin === 'tumble') { ry += pj.spin * .3; rx = pj.spin * .21; }
    const d = S.draws.find(q => q.mesh === pj.pm.mesh && q.noShadow && !q.__used); if (d) d.__used = 1;
    return { key: pj.pm.key, x: pj.x, y: pj.y, z: pj.z, ry, rx, size: VS * pj.size, k: clamp(pj.t / pj.d, 0, 1), M: d ? Array.from(d.model) : null };
  });
  const body = S.draws.find(q => q.mesh === a.tpl.mesh);
  return {
    t, dead: !!a.dead, hy: a.hy || 0, pop: a.sizeK, flash: body ? body.flash : 0, blink: !!(body && body.blink),
    pose: a.P.map(b => POSE_KEYS.map(k => b[k])), bones: Array.from(a.bones), model: Array.from(a.M),
    world: Array.from({ length: 14 }, (_, i) => Array.from(M4.mul(a.M, a.W[i]))),
    parts: S.parts.a, glows: S.glows.a, proj,
  };
}
// sampler(id, { team, seed, size, yaw, fidgets, ambient }) -> { play(action), fidget(kind), step(dt), snap(), t }
// ambient: false leaves the model's own `glows` and `particles` emitters out of frames (a runtime can rebuild them)
function sampler(id, o = {}) {
  const R = rng(o.seed ?? 1), tpl = tplFor(String(id), o.team || 'blue');
  let t = 0;
  const a = withRand(R, () => mkActor(tpl));
  a.size = o.size ?? 1; a.yaw = o.yaw ?? 0; a.spawnT = -9; a.last = 0; a.noFid = o.fidgets === false; a.noAmb = o.ambient === false;
  withRand(R, () => stepActor(a, 0, 0));
  return {
    actor: a, get t() { return t; },
    play(name) { withRand(R, () => play(a, name, t)); return this; },
    fidget(kind, side = 1) { const I = tpl.m.idle || {}; if (I.fidget !== false) { a.fid = { t0: t, kind, d: 1.3, side }; a.nextFid = 1e9; } return this; },
    step(dt) { return withRand(R, () => { t += dt; stepActor(a, t, dt); return snapshot(a, t); }); },
    snap() { return withRand(R, () => snapshot(a, t)); },
  };
}
// sample(id, action, t, { at, dt, team, seed, fidgets }) -> the frame t seconds after start, action played at `at` (default 0)
function sample(id, action, t, o = {}) {
  const dt = o.dt || 1 / 60, at = o.at || 0, s = sampler(id, Object.assign({ fidgets: false }, o));
  let played = !action || action === 'idle', f = null;
  if (!played && at <= 0) { s.play(action); played = true; }
  if (t <= 0) return s.snap();
  while (s.t < t - 1e-9) {
    const step = Math.min(dt, t - s.t);
    if (!played && s.t + step >= at - 1e-9) { f = s.step(Math.max(0, at - s.t)); s.play(action); played = true; continue; }
    f = s.step(step);
  }
  return f || s.snap();
}
const voxList = V => [...V.m.values()].map(e => e.slice());
function exportModel(id, o = {}) {
  id = String(id);
  const team = o.team || 'blue', t = tplFor(id, team), m = t.m;
  return {
    id, known: t.id !== '?', name: m.name || id, cls: m.cls || null, element: m.element || null, rarity: m.rarity || null, skinOf: m.skinOf || null,
    height: t.H, scale: t.scale, fit: fit(id), team, teamColor: TEAM[team] ?? TEAM.blue,
    bones: BONE_NAMES.slice(), pivots: t.piv.map(p => p.slice()), parents: t.par.slice(),
    voxels: voxList(t.vox), lid: m.eyes && m.eyes.lid != null ? m.eyes.lid : 0x2a2420,
    footprint: Object.assign({}, t.fp), debris: t.debris.map(c => c.slice()),
    glows: t.glows.map(g => ({ bone: BONE_NAMES[g.b], at: g.p.slice(), r: g.r, color: g.c.slice(), a: g.a, flicker: g.fl })),
    particles: t.emit.map(E => ({ kind: E.kind, bone: BONE_NAMES[E.b], at: E.at.slice(), spread: E.sp.slice(), count: E.n, speed: E.speed, rise: E.rise, size: E.size, colors: E.c.map(c => c.slice()), emissive: E.e, chance: E.chance })),
    attack: Object.assign(clipInfo(id, 'attack'), { projectile: typeof actionSpec(m, 'attack').projectile === 'object' ? 'custom' : actionSpec(m, 'attack').projectile || null }),
    super: Object.assign(clipInfo(id, 'super'), { projectile: typeof actionSpec(m, 'super').projectile === 'object' ? 'custom' : actionSpec(m, 'super').projectile || null }),
    hop: clipInfo(id, 'hop'), fidgets: clipInfo(id, 'fidget').kinds, breath: clipInfo(id, 'idle').duration,
    hooks: Object.keys(m.hooks || {}),
  };
}
function exportProjectile(key) {
  const P = PROJ_VOX[key] || (PROJ_BUILD[key] ? (projMesh(null, { projectile: key }), PROJ_VOX[key]) : null);
  if (!P) return null;
  const L = P.look;
  return { key, voxels: voxList(P.vox), spin: L.spin || 'tumble', size: L.size || 1, glow: L.glow ? { r: L.glow[0], color: L.glow[1].slice() } : null, trail: L.trail ? L.trail.map(c => c.slice()) : null, burst: L.burst ? L.burst.map(c => c.slice()) : null };
}

// environments (FORMAT.md §14): the built voxels (part 0 ground, 1 props; e[6] = top-face shade), camera, emitters
function envHeroes(envId) { return Object.keys(MODELS).filter(m => envOf(m) === envId); }
function exportEnv(id) {
  const key = ENVS[id] ? String(id) : envOf(id), t = key && envTpl(key); if (!t) return null;
  const E = t.E;
  return {
    kind: 'env', id: t.id, known: true, name: E.name || t.id, hero: E.hero || null, element: E.element || null, heroes: envHeroes(t.id),
    camera: Object.assign({}, t.cam), stand: t.stand.slice(), footprint: Object.assign({}, t.fp), voxels: voxList(t.V),
    glows: t.glows.map(g => ({ at: g.p.slice(), r: g.r, color: g.c.slice(), a: g.a, flicker: g.fl })),
    particles: t.emit.map(P => ({ kind: P.kind, at: P.at.slice(), spread: P.sp.slice(), count: P.n, speed: P.speed, rise: P.rise, size: P.size, colors: P.c.map(c => c.slice()), emissive: P.e, chance: P.chance })),
  };
}

// ============================================================ public API
const KIT = { B, BONES: BONE_NAMES, VS, E1, E2, E3, GL: GLOSSY, GLOSSY, EYE, TEAM, shade, cmix, hash3, clamp, lerp, frac, sstep, eOut, eIn, eInOut, eBack, TAU, sym, mx, rgb, seg, STYLES: Object.keys(STYLES), colors: COLSETS, WATER };
function define(id, model) {
  if (!model || typeof model.build !== 'function') { console.warn('[VOX] define("' + id + '"): model.build(V, K, team) is required'); return; }
  MODELS[id] = model;
  for (const k in TPL) if (k.split(':')[0] === id || k.startsWith('?')) delete TPL[k];
  for (const v of VIEWS) if (v.id === id) v.actor = null;
}
window.VOX = {
  __kit: true, version: '1.2',
  define, has: id => !!MODELS[id], ids: () => Object.keys(MODELS), model: id => MODELS[id] || null,
  view, fit, kit: KIT, stats: () => Object.assign({}, STATS),
  // export + sampling (FORMAT.md §13)
  exportModel, exportProjectile, projectiles: () => Object.keys(PROJ_VOX), sample, sampler, clipInfo,
  // hero environments (FORMAT.md §14)
  defineEnv, envs: () => Object.keys(ENVS), env: id => ENVS[id] || null, envOf, exportEnv,
};
})();
