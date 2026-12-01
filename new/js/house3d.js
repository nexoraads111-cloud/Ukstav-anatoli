/**
 * UKSTAV — illustrative 3D model of the house from the photos.
 * Zero dependencies: a tiny WebGL1 renderer (flat-shaded meshes, planar sun shadows, blueprint mode).
 * The geometry is built in code from the photographs — it is an illustration, not a survey.
 */
(function () {
  'use strict';

  /* ---------- tiny math ---------- */
  const v3 = {
    sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
    cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
    dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
    norm: (a) => {
      const l = Math.hypot(a[0], a[1], a[2]) || 1;
      return [a[0] / l, a[1] / l, a[2] / l];
    },
  };
  function perspective(fov, asp, n, f) {
    const t = 1 / Math.tan(fov / 2), nf = 1 / (n - f);
    return [t / asp, 0, 0, 0, 0, t, 0, 0, 0, 0, (f + n) * nf, -1, 0, 0, 2 * f * n * nf, 0];
  }
  function lookAt(e, c, u) {
    const z = v3.norm(v3.sub(e, c)), x = v3.norm(v3.cross(u, z)), y = v3.cross(z, x);
    return [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -v3.dot(x, e), -v3.dot(y, e), -v3.dot(z, e), 1];
  }
  function mul(a, b) {
    const o = new Array(16);
    for (let c = 0; c < 4; c++)
      for (let r = 0; r < 4; r++)
        o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
    return o;
  }
  const hex = (h) => [parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255];

  /* ---------- mesh builder ---------- */
  function Mesh() {
    this.v = []; // x y z  nx ny nz  r g b
    this.l = []; // line vertices
    this.s = []; // shadow-caster triangle positions
    this.g = []; // plan-grid lines (blueprint mode only)
    this.solidEnd = 0; // vertex count of ground + structures (blueprint hides foliage and fences)
  }
  Mesh.prototype.poly = function (pts, col, o) {
    o = o || {};
    let n = v3.norm(v3.cross(v3.sub(pts[1], pts[0]), v3.sub(pts[2], pts[0])));
    if (o.out && v3.dot(n, o.out) < 0) n = [-n[0], -n[1], -n[2]];
    if (o.n) n = o.n;
    const c = hex(col);
    for (let i = 1; i < pts.length - 1; i++) {
      [pts[0], pts[i], pts[i + 1]].forEach((p) => {
        this.v.push(p[0], p[1], p[2], n[0], n[1], n[2], c[0], c[1], c[2]);
        if (o.shadow) this.s.push(p[0], p[1], p[2]);
      });
    }
    if (o.edges) for (let i = 0; i < pts.length; i++) this.edge(pts[i], pts[(i + 1) % pts.length]);
  };
  Mesh.prototype.edge = function (a, b) {
    this.l.push(a[0], a[1], a[2], b[0], b[1], b[2]);
  };
  Mesh.prototype.box = function (x0, y0, z0, x1, y1, z1, col, o) {
    o = o || {};
    const e = o.edges !== false, sh = !!o.shadow;
    const P = (x, y, z) => [x, y, z];
    const F = [
      [[P(x1, y0, z0), P(x1, y1, z0), P(x1, y1, z1), P(x1, y0, z1)], [1, 0, 0]],
      [[P(x0, y0, z1), P(x0, y1, z1), P(x0, y1, z0), P(x0, y0, z0)], [-1, 0, 0]],
      [[P(x0, y1, z0), P(x0, y1, z1), P(x1, y1, z1), P(x1, y1, z0)], [0, 1, 0]],
      [[P(x1, y0, z1), P(x1, y1, z1), P(x0, y1, z1), P(x0, y0, z1)], [0, 0, 1]],
      [[P(x0, y0, z0), P(x0, y1, z0), P(x1, y1, z0), P(x1, y0, z0)], [0, 0, -1]],
    ];
    F.forEach((f) => this.poly(f[0], col, { n: f[1], shadow: sh }));
    if (e) {
      const c = [P(x0, y0, z0), P(x1, y0, z0), P(x1, y0, z1), P(x0, y0, z1), P(x0, y1, z0), P(x1, y1, z0), P(x1, y1, z1), P(x0, y1, z1)];
      [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7]].forEach((k) => this.edge(c[k[0]], c[k[1]]));
    }
  };
  /** Hip roof (or half-open roof) over a rectangle. Ridge runs along the longer side. */
  Mesh.prototype.roof = function (x0, z0, x1, z1, y0, rise, over, col, o) {
    o = o || {};
    const sh = o.shadow !== false;
    const X0 = x0 - over, X1 = x1 + over, Z0 = z0 - over, Z1 = z1 + over;
    const w = X1 - X0, d = Z1 - Z0, cx = (X0 + X1) / 2, cz = (Z0 + Z1) / 2;
    const alongX = w >= d;
    const half = Math.min(w, d) / 2;
    const k = (alongX ? w : d) / 2 - half; // half ridge length
    const yr = y0 + rise;
    const hipMin = o.hipMin !== false, hipMax = o.hipMax !== false;
    const out = [0, 0, 0];
    const mk = (pts, outv) => this.poly(pts, col, { out: outv, shadow: sh, edges: true });
    if (alongX) {
      const a = hipMin ? cx - k : X0, b = hipMax ? cx + k : X1;
      mk([[X0, y0, Z1], [X1, y0, Z1], [b, yr, cz], [a, yr, cz]], [0, 1, 1]);
      mk([[X1, y0, Z0], [X0, y0, Z0], [a, yr, cz], [b, yr, cz]], [0, 1, -1]);
      if (hipMin) mk([[X0, y0, Z0], [X0, y0, Z1], [a, yr, cz]], [-1, 1, 0]);
      if (hipMax) mk([[X1, y0, Z1], [X1, y0, Z0], [b, yr, cz]], [1, 1, 0]);
    } else {
      const a = hipMin ? cz - k : Z0, b = hipMax ? cz + k : Z1;
      mk([[X1, y0, Z0], [X1, y0, Z1], [cx, yr, b], [cx, yr, a]], [1, 1, 0]);
      mk([[X0, y0, Z1], [X0, y0, Z0], [cx, yr, a], [cx, yr, b]], [-1, 1, 0]);
      if (hipMin) mk([[X0, y0, Z0], [X1, y0, Z0], [cx, yr, a]], [0, 1, -1]);
      if (hipMax) mk([[X1, y0, Z1], [X0, y0, Z1], [cx, yr, b]], [0, 1, 1]);
    }
    void out;
  };
  Mesh.prototype.ell = function (cx, cy, cz, rx, ry, rz, col, o) {
    o = o || {};
    const seg = o.seg || 7, rings = o.rings || 5, sh = o.shadow !== false;
    const pt = (i, j) => {
      const th = (j / rings) * Math.PI, ph = (i / seg) * Math.PI * 2;
      return [cx + rx * Math.sin(th) * Math.cos(ph), cy + ry * Math.cos(th), cz + rz * Math.sin(th) * Math.sin(ph)];
    };
    for (let j = 0; j < rings; j++)
      for (let i = 0; i < seg; i++) {
        const a = pt(i, j), b = pt(i + 1, j), c = pt(i + 1, j + 1), d = pt(i, j + 1);
        const out = [(a[0] + c[0]) / 2 - cx, (a[1] + c[1]) / 2 - cy, (a[2] + c[2]) / 2 - cz];
        if (j === 0) this.poly([a, c, d], col, { out, shadow: sh });
        else if (j === rings - 1) this.poly([a, b, c], col, { out, shadow: sh });
        else this.poly([a, b, c, d], col, { out, shadow: sh });
      }
  };

  /* ---------- the scene (metres; +z = street side, +x = right when facing the house front) ---------- */
  function buildScene() {
    const m = new Mesh();
    const C = {
      lawn: '#4b8a2b', lawn2: '#559632', mulch: '#4a2b20', wall: '#f1eee8', plinth: '#3d3d43', roof: '#7d3524', roof2: '#6b2c1e',
      brick: '#8a4b3b', frame: '#2b2e34', glass: '#6f8da3', deck: '#7a4a2a', slab: '#cbb9a2', paveA: '#625751', paveB: '#a8643a',
      water: '#1f93d6', coping: '#dcd7cb', gravel: '#ecece6', fence: '#8e9093', post: '#6f7174', wood: '#8a5a34', grass: '#c8a55c',
    };
    const G = -0.02;
    /* ground & surfaces (no edges) */
    m.box(-420, G - 0.3, -420, 420, G, 420, '#5d9a3a', { edges: false });
    m.box(-16, G, -18, 16, 0.0, 10.4, C.lawn, { edges: false });
    for (let z = -18, i = 0; z < 2; z += 1.4, i++) if (i % 2) m.box(-16, 0, z, 16, 0.012, Math.min(z + 1.4, 2), C.lawn2, { edges: false });
    // front driveway (pavers), two-tone bands
    m.box(-16, 0, 10.4, 16, 0.04, 19, C.paveA, { edges: false });
    m.box(1.6, 0.04, 10.4, 6.4, 0.052, 19, C.paveB, { edges: false });
    m.box(1.6, 0.04, 10.4, 1.75, 0.056, 19, '#8d8a86', { edges: false });
    m.box(6.25, 0.04, 10.4, 6.4, 0.056, 19, '#8d8a86', { edges: false });
    // mulch beds + path to the entrance
    m.box(-9, 0.04, 10.4, -1.2, 0.09, 16, C.mulch, { edges: false });
    m.box(2.2, 0.04, 10.4, 9.5, 0.09, 16, C.mulch, { edges: false });
    m.box(-1.2, 0.04, 10.4, 2.2, 0.08, 16, C.slab, { edges: false });
    // bed at the back of the lawn (left of the fence) and along the left fence
    m.box(-16, 0, -18, -14.6, 0.06, 2, C.mulch, { edges: false });
    m.box(-16, 0, -18, 16, 0.06, -17, C.mulch, { edges: false });

    /* main house — wing A (front) */
    const H = 3.0;
    m.box(-10, 0, 2, 8, 0.45, 10, C.plinth, { shadow: true });
    m.box(-10, 0.45, 2, 8, H, 10, C.wall, { shadow: true });
    m.roof(-10, 2, 8, 10, H, 2.0, 0.6, C.roof);
    // chimney
    m.box(-2.4, H, 5.6, -1.7, H + 3.0, 6.3, C.brick, { shadow: true });
    // entrance: dark brick pilasters + door
    m.box(-1.5, 0, 10, -0.7, H - 0.1, 10.28, '#4a4247', { shadow: true });
    m.box(1.5, 0, 10, 2.3, H - 0.1, 10.28, '#4a4247', { shadow: true });
    m.box(-0.5, 0.45, 10, 1.3, 2.55, 10.06, C.frame);
    m.box(-0.4, 0.5, 10.06, 0.0, 2.45, 10.08, C.glass, { edges: false });
    // windows on the street facade
    [[-8.2, -6.4], [-5.4, -3.6], [4.2, 6.6]].forEach((w) => {
      m.box(w[0], 1.0, 10, w[1] + (w[1] - w[0]) * 0, 2.25, 10.06, C.frame);
      m.box(w[0] + 0.1, 1.1, 10.06, w[1] - 0.1, 2.15, 10.08, C.glass, { edges: false });
    });

    /* wing B (back right) — roof ridge runs into wing A's roof */
    m.box(0, 0, -14, 8, 0.45, 2, C.plinth, { shadow: true });
    m.box(0, 0.45, -14, 8, H, 2, C.wall, { shadow: true });
    m.roof(0, -14, 8, 6, H, 2.0, 0.6, C.roof, { hipMax: false });
    // sliding glass wall on wing B facing the terrace (x = 0)
    m.box(-0.06, 0.45, -9.5, 0, 2.55, -2.6, C.frame);
    m.box(-0.08, 0.55, -9.3, -0.04, 2.45, -2.8, C.glass, { edges: false });
    m.box(-0.06, 1.0, -13, 0, 2.3, -11.4, C.frame);

    /* covered terrace behind wing A */
    m.box(-9.5, 0, -3.4, -0.1, 0.18, 2, C.deck, { edges: false });
    m.box(-10.2, H - 0.12, -3.6, 0, H + 0.02, 2.4, '#d9d4cb', { shadow: true });
    m.box(-10.2, H - 0.12, -3.62, 0, H + 0.02, -3.5, '#3d3d43', { edges: false });
    [[-9.9, -3.3], [-5.2, -3.3], [-0.45, -3.3]].forEach((p) => m.box(p[0], 0.18, p[1], p[0] + 0.28, H - 0.12, p[1] + 0.28, '#4a4247', { shadow: true }));
    // glass door on the rear of wing A
    m.box(-8.2, 0.45, 1.94, -1.6, 2.55, 2, C.frame);
    m.box(-8.0, 0.55, 1.9, -1.8, 2.45, 1.94, C.glass, { edges: false });
    // outdoor furniture (simple blocks)
    m.box(-8.6, 0.18, -2.6, -6.6, 0.75, -1.8, '#2f3238');
    m.box(-8.6, 0.18, -3.2, -8.0, 0.75, -1.8, '#2f3238');
    m.box(-5.9, 0.18, -2.6, -4.6, 0.5, -1.6, '#3a3d44');
    // stone slabs around the terrace
    m.box(-10.5, 0, -6.2, 0, 0.07, -3.4, C.slab, { edges: false });
    m.box(-10.5, 0, 2, -9.5, 0.07, 3.4, C.slab, { edges: false });
    m.box(-9.5, 0, 2, 0, 0.07, 3.4, C.slab, { edges: false });

    /* garden house (back-left) */
    m.box(-10, 0, -16.4, -2.4, 0.45, -10.4, C.plinth, { shadow: true });
    m.box(-10, 0.45, -16.4, -2.4, 2.8, -10.4, C.wall, { shadow: true });
    m.roof(-10, -16.4, -2.4, -10.4, 2.8, 1.55, 0.5, C.roof2);
    m.box(-8.8, 0.5, -10.46, -4.0, 2.5, -10.4, C.frame);
    m.box(-8.6, 0.6, -10.5, -4.2, 2.4, -10.46, C.glass, { edges: false });

    /* pool with stone coping and white gravel */
    m.box(-16, 0, -11.2, -10.2, 0.05, -0.8, C.gravel, { edges: false });
    m.box(-15.6, 0.0, -10.6, -11.2, 0.1, -10.0, C.coping);
    m.box(-15.6, 0.0, -2.0, -11.2, 0.1, -1.4, C.coping);
    m.box(-15.6, 0.0, -10.0, -15.0, 0.1, -2.0, C.coping);
    m.box(-11.8, 0.0, -10.0, -11.2, 0.1, -2.0, C.coping);
    m.box(-15.0, 0.0, -10.0, -11.8, 0.07, -2.0, C.water, { edges: false });

    /* stepping stones across the lawn */
    for (let i = 0; i < 6; i++) {
      const t = i / 5, x = -1.4 - 5.5 * t, z = -5.5 - 5.4 * t;
      m.box(x - 0.55, 0, z - 0.35, x + 0.55, 0.05, z + 0.35, '#b89f84', { edges: false });
    }

    /* air-conditioning unit */
    m.box(-0.5, 0.25, -6.4, -0.05, 1.05, -5.4, '#f2f2f0');
    m.ell(-0.28, 0.65, -5.92, 0.02, 0.18, 0.18, '#444', { seg: 6, rings: 3, shadow: false });

    /* carport / pergola in front, left */
    [[-16, 11.5], [-16, 16], [-12.2, 11.5], [-12.2, 16]].forEach((p) => m.box(p[0], 0, p[1], p[0] + 0.28, 2.7, p[1] + 0.28, C.wood, { shadow: true }));
    m.box(-16.2, 2.7, 11.3, -11.9, 2.9, 16.4, '#6a5946', { shadow: true });

    m.solidEnd = m.v.length / 9;
    /* fence (concrete panels) */
    const fence = (x0, z0, x1, z1) => m.box(x0, 0, z0, x1, 1.85, z1, C.fence, { shadow: true, edges: false });
    fence(-16.2, -18.2, -16, 19); // left
    fence(16, -18.2, 16.2, 19); // right
    fence(-16.2, -18.2, 16.2, -18); // back
    for (let z = -18; z <= 19; z += 3) {
      m.box(-16.25, 0, z - 0.1, -16, 1.95, z + 0.1, C.post, { edges: false, shadow: true });
      m.box(16, 0, z - 0.1, 16.25, 1.95, z + 0.1, C.post, { edges: false, shadow: true });
    }
    // street-side low wall (leave an opening at the driveway)
    m.box(-16, 0, 19, -9, 1.2, 19.2, C.fence, { edges: false, shadow: true });
    m.box(9, 0, 19, 16, 1.2, 19.2, C.fence, { edges: false, shadow: true });

    /* planting */
    const tree = (x, z, r, h, c1, c2) => {
      m.box(x - 0.1, 0, z - 0.1, x + 0.1, h * 0.55, z + 0.1, '#6b4a2f', { edges: false, shadow: true });
      m.ell(x, h * 0.78, z, r, r * 0.95, r, c1, { seg: 8, rings: 5 });
      m.ell(x + r * 0.35, h * 0.95, z - r * 0.2, r * 0.7, r * 0.65, r * 0.7, c2, { seg: 7, rings: 4 });
    };
    tree(-13.2, -0.6, 1.2, 3.4, '#6f8f4f', '#86a560'); // olive near the pool
    tree(13, 5, 2.6, 7.2, '#3d7a2a', '#4f8f35'); // tall tree, right
    tree(14.4, -9, 2.2, 6.2, '#43822d', '#58983b');
    tree(3.6, 13.4, 0.9, 3.0, '#8aa968', '#9fbb7c'); // young tree in the front bed
    m.ell(-6.6, 2.4 + 1.2, 12.2, 0.8, 1.9, 0.8, '#6c9157', { seg: 7, rings: 6 }); // weeping tree
    m.box(-6.7, 0, 12.1, -6.5, 1.5, 12.3, '#5c4a38', { edges: false });
    [[-3.6, 12.6], [-2.6, 14.2], [5.6, 12.2], [7.4, 14.6], [8.6, 11.4], [-8.2, 14.8], [-14, -14], [-12.8, -16], [-7, -17.4]].forEach((p) => {
      m.ell(p[0], 0.45, p[1], 0.45, 0.55, 0.45, C.grass, { seg: 6, rings: 3 });
    });
    [[-8.6, 13.7], [-1.6, 15.2], [6.6, 15.4]].forEach((p) => m.ell(p[0], 0.28, p[1], 0.55, 0.3, 0.55, '#5f8f4c', { seg: 6, rings: 3, shadow: false }));
    // plan grid and lot outline (visible in blueprint mode)
    for (let x = -16; x <= 16; x += 2) m.g.push(x, 0.02, -18, x, 0.02, 19);
    for (let z = -18; z <= 19; z += 2) m.g.push(-16, 0.02, z, 16, 0.02, z);
    [[-16, -18, 16, -18], [16, -18, 16, 19], [16, 19, -16, 19], [-16, 19, -16, -18]].forEach((e) => {
      m.edge([e[0], 0, e[1]], [e[2], 0, e[3]]);
      m.edge([e[0], 1.85, e[1]], [e[2], 1.85, e[3]]);
    });
    return m;
  }

  /* ---------- shaders ---------- */
  const VS = `attribute vec3 aPos;attribute vec3 aNor;attribute vec3 aCol;
uniform mat4 uVP;
varying vec3 vCol;varying vec3 vNor;varying vec3 vP;varying float vH;
void main(){vCol=aCol;vNor=aNor;vH=aPos.y;vP=aPos;gl_Position=uVP*vec4(aPos,1.0);}`;
  const FS = `precision mediump float;
uniform vec3 uSun;uniform vec3 uFog;uniform float uFogD;uniform float uFlat;uniform vec3 uFlatCol;uniform vec3 uCam;
varying vec3 vCol;varying vec3 vNor;varying vec3 vP;varying float vH;
void main(){
 if(uFlat>0.5){gl_FragColor=vec4(uFlatCol,1.0);return;}
 vec3 n=normalize(vNor);
 float d=max(dot(n,uSun),0.0);
 float hemi=0.5+0.5*n.y;
 vec3 amb=mix(vec3(0.44,0.42,0.40),vec3(0.58,0.66,0.78),hemi);
 float ao=mix(1.0,0.80+0.20*clamp(vH/2.8,0.0,1.0),1.0-abs(n.y));
 vec3 c=vCol*(amb*0.82*ao+vec3(1.0,0.95,0.86)*d*0.58);
 float dd=length(uCam-vP);float f=1.0-exp(-dd*dd*uFogD);
 gl_FragColor=vec4(mix(c,uFog,f),1.0);
}`;
  const VS_L = `attribute vec3 aPos;uniform mat4 uVP;void main(){gl_Position=uVP*vec4(aPos,1.0);}`;
  const FS_L = `precision mediump float;uniform vec4 uColor;void main(){gl_FragColor=uColor;}`;
  const VS_S = `attribute vec3 aPos;uniform mat4 uVP;uniform mat4 uSh;void main(){gl_Position=uVP*uSh*vec4(aPos,1.0);}`;
  const VS_SKY = `attribute vec2 aP;varying float vY;void main(){vY=aP.y*0.5+0.5;gl_Position=vec4(aP,0.9999,1.0);}`;
  const FS_SKY = `precision mediump float;varying float vY;uniform vec3 uTop;uniform vec3 uHor;
void main(){float t=smoothstep(0.38,1.0,vY);gl_FragColor=vec4(mix(uHor,uTop,t),1.0);}`;

  function compile(gl, vs, fs) {
    const mk = (t, s) => {
      const sh = gl.createShader(t);
      gl.shaderSource(sh, s);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh));
      return sh;
    };
    const p = gl.createProgram();
    gl.attachShader(p, mk(gl.VERTEX_SHADER, vs));
    gl.attachShader(p, mk(gl.FRAGMENT_SHADER, fs));
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    return p;
  }

  const VIEWS = {
    front: { yaw: 0.6, pitch: 0.34, dist: 40 },
    top: { yaw: 0.35, pitch: 1.3, dist: 50 },
    garden: { yaw: Math.PI + 0.55, pitch: 0.26, dist: 34 },
  };

  function init(canvas, opts) {
    opts = opts || {};
    const gl = canvas.getContext('webgl', { antialias: true, alpha: false, stencil: true, powerPreference: 'high-performance' }) ||
      canvas.getContext('experimental-webgl', { stencil: true });
    if (!gl) return null;

    const scene = buildScene();
    const pMain = compile(gl, VS, FS), pLine = compile(gl, VS_L, FS_L), pShadow = compile(gl, VS_S, FS_L), pSky = compile(gl, VS_SKY, FS_SKY);
    const bufV = gl.createBuffer(), bufL = gl.createBuffer(), bufS = gl.createBuffer(), bufQ = gl.createBuffer(), bufG = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, bufV);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(scene.v), gl.STATIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER, bufL);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(scene.l), gl.STATIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER, bufS);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(scene.s), gl.STATIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER, bufQ);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER, bufG);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(scene.g), gl.STATIC_DRAW);
    const nV = scene.v.length / 9, nL = scene.l.length / 3, nS = scene.s.length / 3, nG = scene.g.length / 3, nSolid = scene.solidEnd;

    const loc = (p, n) => gl.getUniformLocation(p, n);
    const U = {
      vp: loc(pMain, 'uVP'), cam: loc(pMain, 'uCam'), sun: loc(pMain, 'uSun'), fog: loc(pMain, 'uFog'), fogD: loc(pMain, 'uFogD'), flat: loc(pMain, 'uFlat'), flatCol: loc(pMain, 'uFlatCol'),
      lvp: loc(pLine, 'uVP'), lcol: loc(pLine, 'uColor'), svp: loc(pShadow, 'uVP'), ssh: loc(pShadow, 'uSh'), scol: loc(pShadow, 'uColor'),
      top: loc(pSky, 'uTop'), hor: loc(pSky, 'uHor'),
    };
    const A = {
      pos: gl.getAttribLocation(pMain, 'aPos'), nor: gl.getAttribLocation(pMain, 'aNor'), col: gl.getAttribLocation(pMain, 'aCol'),
      lpos: gl.getAttribLocation(pLine, 'aPos'), spos: gl.getAttribLocation(pShadow, 'aPos'), q: gl.getAttribLocation(pSky, 'aP'),
    };

    const sun = v3.norm([0.5, 0.8, 0.38]);
    const sh = [1, 0, 0, 0, -sun[0] / sun[1], 0, -sun[2] / sun[1], 0, 0, 0, 1, 0, 0.03 * sun[0] / sun[1], 0.03, 0.03 * sun[2] / sun[1], 1];
    const horizon = hex('#dbe8f3'), topSky = hex('#5f9be0'), navy = hex('#0b1a2c');

    const st = { yaw: VIEWS.front.yaw, pitch: VIEWS.front.pitch, dist: VIEWS.front.dist, tYaw: VIEWS.front.yaw, tPitch: VIEWS.front.pitch, tDist: VIEWS.front.dist, vy: 0, auto: !opts.reduceMotion, idleAt: 0, drag: false, blueprint: false, running: false, dirty: true };
    const target = [-1.5, 1.4, 0.5];

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, opts.maxDpr || 2);
      const w = Math.max(2, Math.floor(canvas.clientWidth * dpr)), h = Math.max(2, Math.floor(canvas.clientHeight * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      st.dirty = true;
    }

    function bindMain() {
      gl.bindBuffer(gl.ARRAY_BUFFER, bufV);
      gl.enableVertexAttribArray(A.pos);
      gl.vertexAttribPointer(A.pos, 3, gl.FLOAT, false, 36, 0);
      gl.enableVertexAttribArray(A.nor);
      gl.vertexAttribPointer(A.nor, 3, gl.FLOAT, false, 36, 12);
      gl.enableVertexAttribArray(A.col);
      gl.vertexAttribPointer(A.col, 3, gl.FLOAT, false, 36, 24);
    }

    function draw() {
      const bp = st.blueprint;
      const w = canvas.width, h = canvas.height;
      gl.viewport(0, 0, w, h);
      const cp = Math.cos(st.pitch);
      const eye = [target[0] + st.dist * cp * Math.sin(st.yaw), target[1] + st.dist * Math.sin(st.pitch), target[2] + st.dist * cp * Math.cos(st.yaw)];
      const vp = mul(perspective(0.72, w / h, 1, 900), lookAt(eye, target, [0, 1, 0]));

      gl.clearColor(0.9, 0.93, 0.96, 1);
      gl.clearStencil(0);
      gl.depthMask(true);
      gl.disable(gl.BLEND);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT | gl.STENCIL_BUFFER_BIT);

      // sky
      gl.disable(gl.DEPTH_TEST);
      gl.useProgram(pSky);
      gl.uniform3fv(U.top, bp ? navy : topSky);
      gl.uniform3fv(U.hor, bp ? [0.07, 0.14, 0.24] : horizon);
      gl.bindBuffer(gl.ARRAY_BUFFER, bufQ);
      gl.enableVertexAttribArray(A.q);
      gl.vertexAttribPointer(A.q, 2, gl.FLOAT, false, 0, 0);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.disableVertexAttribArray(A.q);

      // fills
      gl.enable(gl.DEPTH_TEST);
      gl.depthFunc(gl.LEQUAL);
      gl.useProgram(pMain);
      bindMain();
      gl.uniformMatrix4fv(U.vp, false, vp);
      gl.uniform3fv(U.cam, eye);
      gl.uniform3fv(U.sun, sun);
      gl.uniform3fv(U.fog, bp ? [0.07, 0.14, 0.24] : horizon);
      gl.uniform1f(U.fogD, bp ? 0.0 : 0.00005);
      gl.uniform1f(U.flat, bp ? 1 : 0);
      gl.uniform3fv(U.flatCol, [0.07, 0.14, 0.24]);
      gl.enable(gl.POLYGON_OFFSET_FILL);
      gl.polygonOffset(1, 1);
      gl.drawArrays(gl.TRIANGLES, 0, bp ? nSolid : nV);
      gl.disable(gl.POLYGON_OFFSET_FILL);
      gl.disableVertexAttribArray(A.nor);
      gl.disableVertexAttribArray(A.col);

      // planar sun shadows, one layer per pixel via stencil
      if (!bp) {
        gl.useProgram(pShadow);
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
        gl.enable(gl.STENCIL_TEST);
        gl.stencilFunc(gl.EQUAL, 0, 0xff);
        gl.stencilOp(gl.KEEP, gl.KEEP, gl.INCR);
        gl.depthMask(false);
        gl.uniformMatrix4fv(U.svp, false, vp);
        gl.uniformMatrix4fv(U.ssh, false, sh);
        gl.uniform4f(U.scol, 0.04, 0.09, 0.02, 0.34);
        gl.bindBuffer(gl.ARRAY_BUFFER, bufS);
        gl.vertexAttribPointer(A.spos, 3, gl.FLOAT, false, 0, 0);
        gl.drawArrays(gl.TRIANGLES, 0, nS);
        gl.disable(gl.STENCIL_TEST);
        gl.depthMask(true);
      }

      // architectural lines
      gl.useProgram(pLine);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      gl.uniformMatrix4fv(U.lvp, false, vp);
      gl.uniform4fv(U.lcol, bp ? [0.78, 0.88, 1, 0.95] : [0.1, 0.1, 0.12, 0.28]);
      gl.bindBuffer(gl.ARRAY_BUFFER, bufL);
      gl.vertexAttribPointer(A.lpos, 3, gl.FLOAT, false, 0, 0);
      gl.drawArrays(gl.LINES, 0, nL);
      if (bp) {
        gl.uniform4fv(U.lcol, [0.5, 0.7, 1, 0.16]);
        gl.bindBuffer(gl.ARRAY_BUFFER, bufG);
        gl.vertexAttribPointer(A.lpos, 3, gl.FLOAT, false, 0, 0);
        gl.drawArrays(gl.LINES, 0, nG);
      }
      gl.disable(gl.BLEND);
      gl.disableVertexAttribArray(A.spos);
    }

    function frame(t) {
      if (!st.running) return;
      requestAnimationFrame(frame);
      const prev = st.last || t;
      const dt = Math.min(0.05, (t - prev) / 1000);
      st.last = t;
      let moved = false;
      if (st.auto && !st.drag && t - st.idleAt > 2500) {
        st.tYaw += dt * 0.12;
        moved = true;
      }
      if (!st.drag && Math.abs(st.vy) > 0.0002) {
        st.tYaw += st.vy;
        st.vy *= 0.92;
        moved = true;
      }
      const k = 1 - Math.pow(0.001, dt);
      const ny = st.yaw + (st.tYaw - st.yaw) * k, np = st.pitch + (st.tPitch - st.pitch) * k, nd = st.dist + (st.tDist - st.dist) * k;
      if (Math.abs(ny - st.yaw) + Math.abs(np - st.pitch) + Math.abs(nd - st.dist) > 1e-5) moved = true;
      st.yaw = ny; st.pitch = np; st.dist = nd;
      if (moved || st.dirty) {
        st.dirty = false;
        draw();
      }
    }

    function start() {
      if (st.running) return;
      st.running = true;
      st.last = 0;
      requestAnimationFrame(frame);
    }
    function stop() {
      st.running = false;
    }

    /* interaction */
    const ptrs = new Map();
    let pinch = 0;
    const kick = () => { st.idleAt = performance.now(); st.dirty = true; };
    canvas.addEventListener('pointerdown', (e) => {
      canvas.setPointerCapture(e.pointerId);
      ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
      st.drag = true; st.vy = 0; kick();
      if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; pinch = Math.hypot(a.x - b.x, a.y - b.y); }
    });
    canvas.addEventListener('pointermove', (e) => {
      const p = ptrs.get(e.pointerId);
      if (!p) return;
      const dx = e.clientX - p.x, dy = e.clientY - p.y;
      p.x = e.clientX; p.y = e.clientY;
      if (ptrs.size === 2) {
        const [a, b] = [...ptrs.values()], d = Math.hypot(a.x - b.x, a.y - b.y);
        st.tDist = Math.min(80, Math.max(16, st.tDist * (pinch / (d || pinch))));
        pinch = d;
      } else {
        st.tYaw -= dx * 0.0065;
        st.vy = -dx * 0.0016;
        if (e.pointerType === 'mouse') st.tPitch = Math.min(1.35, Math.max(0.06, st.tPitch + dy * 0.004));
      }
      kick();
    });
    const up = (e) => { ptrs.delete(e.pointerId); if (!ptrs.size) st.drag = false; kick(); };
    canvas.addEventListener('pointerup', up);
    canvas.addEventListener('pointercancel', up);
    canvas.addEventListener('keydown', (e) => {
      const map = { ArrowLeft: () => (st.tYaw -= 0.12), ArrowRight: () => (st.tYaw += 0.12), ArrowUp: () => (st.tPitch = Math.min(1.35, st.tPitch + 0.08)), ArrowDown: () => (st.tPitch = Math.max(0.06, st.tPitch - 0.08)), '+': () => (st.tDist = Math.max(16, st.tDist - 4)), '-': () => (st.tDist = Math.min(80, st.tDist + 4)) };
      if (map[e.key]) { e.preventDefault(); map[e.key](); kick(); }
    });
    canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); stop(); });
    canvas.addEventListener('webglcontextrestored', () => { st.dirty = true; });

    const ro = 'ResizeObserver' in window ? new ResizeObserver(resize) : null;
    if (ro) ro.observe(canvas); else window.addEventListener('resize', resize);
    resize();
    draw();

    return {
      start, stop,
      view(name) {
        const v = VIEWS[name];
        if (!v) return;
        st.tYaw = v.yaw + Math.round((st.yaw - v.yaw) / (Math.PI * 2)) * Math.PI * 2;
        st.tPitch = v.pitch; st.tDist = v.dist; st.vy = 0; kick();
      },
      blueprint(on) { st.blueprint = !!on; st.dirty = true; },
      isBlueprint: () => st.blueprint,
      render() { st.dirty = true; if (!st.running) draw(); },
      stats: () => ({ triangles: nV / 3, lines: nL / 2 }),
    };
  }

  window.UKHouse = { init };
})();
