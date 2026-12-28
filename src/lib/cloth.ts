import { guard } from "./context";

/**
 * Cloth you can cut, pull and draw aside.
 *
 * Each cloth is a grid of cells joined by links. A cut breaks links, corners shared by
 * two sides of the cut are split in two, and the new corners are moved onto the blade
 * so the edge follows the scissors. Verlet on the CPU, drawn with WebGL2, or on a plain
 * 2D canvas where there is no WebGL2.
 */
export type Spec = {
  mode: "cut" | "pull" | "curtain";
  /** Paint the cloth. Anything left transparent isn't there. */
  paint: (ctx: CanvasRenderingContext2D, w: number, h: number) => void;
  x: number; y: number; w: number; h: number;
  cell: number;
  /** Where it is pegged, 0 to 1 across. */
  pins: number[];
  /** Height of the floor, for pieces to land on. */
  floor?: number;
  onPins?: (p: { x: number; y: number }[]) => void;
  /** cut: number of pieces. pull: 1 once it falls. curtain: 1 open, 0 closed. */
  onChange?: (n: number) => void;
};

const TILT = 0.3;

class Cloth {
  cols: number; rows: number;
  n = 0;
  x: Float32Array; y: Float32Array; z: Float32Array;
  ox: Float32Array; oy: Float32Array; oz: Float32Array;
  rx: Float32Array; ry: Float32Array;
  pin: Int16Array; free: Uint8Array; edge: Float32Array; nor: Float32Array;
  on: Uint8Array; right: Uint8Array; down: Uint8Array;
  v: Uint16Array;
  ca = new Uint16Array(0); cb = new Uint16Array(0); cl = new Float32Array(0); ck = new Float32Array(0);
  cn = 0;
  pinX: number[] = []; pinY: number[] = [];
  index = new Uint16Array(0);
  dirty = true;
  dropped = false;
  gone = false;
  open = 0; openTo = 0;
  hold = -1; hx = 0; hy = 0;
  pieces = 1;
  tex: WebGLTexture | null = null;
  ibo: WebGLBuffer | null = null;
  t = Math.random() * 100;
  image: HTMLCanvasElement;

  constructor(public el: HTMLElement, public spec: Spec) {
    const { w, h, cell } = spec;
    const C = (this.cols = Math.max(4, Math.round(w / cell)));
    const R = (this.rows = Math.max(4, Math.round(h / cell)));
    const d = Math.min(2, Math.max(1.5, devicePixelRatio || 1), 4000 / w);
    const cv = (this.image = document.createElement("canvas"));
    cv.width = Math.ceil(w * d); cv.height = Math.ceil(h * d);
    const ctx = cv.getContext("2d", { willReadFrequently: true })!;
    ctx.scale(d, d);
    spec.paint(ctx, w, h);
    const px = ctx.getImageData(0, 0, cv.width, cv.height).data;

    const cap = (C + 1) * (R + 1) * 4;
    const f = () => new Float32Array(cap);
    this.x = f(); this.y = f(); this.z = f(); this.ox = f(); this.oy = f(); this.oz = f();
    this.rx = f(); this.ry = f(); this.edge = f(); this.nor = new Float32Array(cap * 3);
    this.pin = new Int16Array(cap).fill(-1);
    this.free = new Uint8Array(cap);
    this.on = new Uint8Array(C * R); this.right = new Uint8Array(C * R); this.down = new Uint8Array(C * R);
    this.v = new Uint16Array(C * R * 4);
    for (let j = 0; j <= R; j++)
      for (let i = 0; i <= C; i++) {
        const k = this.n++;
        this.rx[k] = (i / C) * w; this.ry[k] = (j / R) * h;
        this.x[k] = this.ox[k] = spec.x + this.rx[k];
        this.y[k] = this.oy[k] = spec.y + this.ry[k];
        this.z[k] = this.oz[k] = Math.sin(i * 0.7) * 4 + Math.sin(j * 0.4 + i * 0.2) * 4;
      }
    for (let j = 0; j < R; j++)
      for (let i = 0; i < C; i++) {
        const c = j * C + i;
        let ink = false;
        for (let a = 0; a <= 4 && !ink; a++)
          for (let b = 0; b <= 4 && !ink; b++) {
            const u = Math.min(cv.width - 1, (((i + a / 4) / C) * cv.width) | 0);
            const s = Math.min(cv.height - 1, (((j + b / 4) / R) * cv.height) | 0);
            ink = px[(s * cv.width + u) * 4 + 3] > 100;
          }
        this.on[c] = ink ? 1 : 0;
        const tl = j * (C + 1) + i;
        this.v.set([tl, tl + 1, tl + C + 1, tl + C + 2], c * 4);
      }
    for (let j = 0; j < R; j++)
      for (let i = 0; i < C; i++) {
        const c = j * C + i;
        if (!this.on[c]) continue;
        this.right[c] = i < C - 1 && this.on[c + 1] ? 1 : 0;
        this.down[c] = j < R - 1 && this.on[c + C] ? 1 : 0;
      }
    spec.pins.forEach((p) => {
      const i = Math.min(C - 1, Math.round(p * C));
      for (let j = 0; j < R; j++) {
        if (!this.on[j * C + i]) continue;
        const k = this.v[(j * C + i) * 4];
        this.pin[k] = this.pinX.length;
        this.pinX.push(this.x[k]); this.pinY.push(this.y[k]);
        break;
      }
    });
    this.link();
    this.count();
    spec.onPins?.(this.pinX.map((x, i) => ({ x, y: this.pinY[i] })));
    for (let i = 0; i < 90; i++) this.step(0);
  }

  /** Turn cells and links into distance constraints and triangles. */
  link() {
    const { cols: C, rows: R, on, right, down, v } = this;
    const a: number[] = [], b: number[] = [], k: number[] = [], ix: number[] = [];
    const add = (p: number, q: number, s: number) => { a.push(p); b.push(q); k.push(s); };
    for (let j = 0; j < R; j++)
      for (let i = 0; i < C; i++) {
        const c = j * C + i;
        if (!on[c]) continue;
        const [p, q, r, s] = [v[c * 4], v[c * 4 + 1], v[c * 4 + 2], v[c * 4 + 3]];
        if (!(j && down[c - C])) add(p, q, 1);
        if (!(i && right[c - 1])) add(p, r, 1);
        add(q, s, 1); add(r, s, 1); add(p, s, 0.5); add(q, r, 0.5);
        if (right[c]) add(p, v[(c + 1) * 4 + 1], 0.06);
        if (down[c]) add(p, v[(c + C) * 4 + 2], 0.06);
        ix.push(p, q, r, q, s, r);
      }
    this.ca = Uint16Array.from(a); this.cb = Uint16Array.from(b); this.ck = Float32Array.from(k);
    this.cn = a.length;
    this.cl = new Float32Array(this.cn);
    for (let i = 0; i < this.cn; i++) this.cl[i] = Math.hypot(this.rx[a[i]] - this.rx[b[i]], this.ry[a[i]] - this.ry[b[i]]) || 0.5;
    this.index = Uint16Array.from(ix);
    this.dirty = true;
  }

  /** Find separate pieces and set loose the ones no longer pegged. */
  count() {
    const { cols: C, on, right, down, v } = this;
    const seen = new Uint8Array(on.length);
    let total = 0;
    for (let s = 0; s < on.length; s++) {
      if (!on[s] || seen[s]) continue;
      const list = [s];
      seen[s] = 1;
      let held = false;
      for (let h = 0; h < list.length; h++) {
        const c = list[h];
        for (let q = 0; q < 4; q++) if (this.pin[v[c * 4 + q]] >= 0) held = true;
        const go = (o: number) => { if (!seen[o]) { seen[o] = 1; list.push(o); } };
        if (right[c]) go(c + 1);
        if (down[c]) go(c + C);
        if (c % C && right[c - 1]) go(c - 1);
        if (c >= C && down[c - C]) go(c - C);
      }
      if (list.length > 2) total++;
      if (held) continue;
      const kz = (Math.random() - 0.5) * 5, kx = (Math.random() - 0.5) * 2.4, mid = this.y[v[list[0] * 4]];
      for (const c of list)
        for (let q = 0; q < 4; q++) {
          const p = v[c * 4 + q];
          if (this.free[p]) continue;
          this.free[p] = 1;
          this.oz[p] -= kz * (1 + (this.y[p] - mid) * 0.012);
          this.ox[p] -= kx;
        }
    }
    this.pieces = total;
  }

  cut(ax: number, ay: number, bx: number, by: number) {
    const { cols: C, rows: R, on, right, down, v, x, y, z } = this;
    const cx = (c: number) => (x[v[c * 4]] + x[v[c * 4 + 3]]) / 2;
    const cy = (c: number) => {
      const p = v[c * 4], q = v[c * 4 + 3];
      return (y[p] + y[q] + (z[p] + z[q]) * TILT) / 2;
    };
    const side = (px: number, py: number, qx: number, qy: number, mx: number, my: number) => (qx - px) * (my - py) - (qy - py) * (mx - px);
    const hit = (x1: number, y1: number, x2: number, y2: number) =>
      side(ax, ay, bx, by, x1, y1) * side(ax, ay, bx, by, x2, y2) < 0 && side(x1, y1, x2, y2, ax, ay) * side(x1, y1, x2, y2, bx, by) < 0;
    const near = this.spec.cell * 2.5;
    const lx = Math.min(ax, bx) - near, hx = Math.max(ax, bx) + near, ly = Math.min(ay, by) - near, hy = Math.max(ay, by) + near;
    const corners = new Set<number>();
    for (let c = 0; c < on.length; c++) {
      if (!on[c]) continue;
      const mx = cx(c), my = cy(c);
      if (mx < lx || mx > hx || my < ly || my > hy) continue;
      const i = c % C, j = (c / C) | 0;
      if (right[c] && hit(mx, my, cx(c + 1), cy(c + 1))) {
        right[c] = 0;
        corners.add(j * (C + 1) + i + 1); corners.add((j + 1) * (C + 1) + i + 1);
      }
      if (down[c] && hit(mx, my, cx(c + C), cy(c + C))) {
        down[c] = 0;
        corners.add((j + 1) * (C + 1) + i); corners.add((j + 1) * (C + 1) + i + 1);
      }
    }
    if (!corners.size) return false;
    const len = Math.hypot(bx - ax, by - ay) || 1, ux = (bx - ax) / len, uy = (by - ay) / len;
    for (const g of corners) {
      const i = g % (C + 1), j = (g / (C + 1)) | 0;
      // the four cells around this corner, and which of their own corners it is
      const around = [[i - 1, j - 1, 3], [i, j - 1, 2], [i - 1, j, 1], [i, j, 0]].map(([a, b, q]) =>
        a >= 0 && b >= 0 && a < C && b < R && on[b * C + a] ? { c: b * C + a, q } : null);
      const [tl, tr, bl] = around;
      const group = [0, 1, 2, 3];
      const join = (a: number, b: number) => { const o = group[b], m = group[a]; group.forEach((q, k) => { if (q === o) group[k] = m; }); };
      if (tl && right[tl.c]) join(0, 1);
      if (bl && right[bl.c]) join(2, 3);
      if (tl && down[tl.c]) join(0, 2);
      if (tr && down[tr.c]) join(1, 3);
      const owner = new Map<number, number>();
      const moved = new Set<number>();
      around.forEach((a, k) => {
        if (!a) return;
        const at = a.c * 4 + a.q, p = v[at];
        if (!owner.has(p)) { owner.set(p, group[k]); return; }
        if (owner.get(p) === group[k]) return;
        if (!moved.has(p)) { moved.add(p); this.snap(p, a.c, ax, ay, ux, uy); }
        // one new corner per group, shared by every cell in it
        if (this.n >= x.length) return;
        const m = this.n++;
        for (const arr of [x, y, z, this.ox, this.oy, this.oz, this.rx, this.ry]) arr[m] = arr[p];
        this.pin[m] = this.pin[p]; this.free[m] = this.free[p];
        this.edge[m] = this.edge[p] = 1;
        around.forEach((b, h) => { if (b && group[h] === group[k] && v[b.c * 4 + b.q] === p) v[b.c * 4 + b.q] = m; });
        owner.set(m, group[k]);
      });
    }
    this.link();
    this.count();
    return true;
  }

  /** Move a corner onto the blade, in space and on the pattern. */
  private snap(p: number, c: number, ax: number, ay: number, ux: number, uy: number) {
    const { x, y, z, v } = this;
    const py = y[p] + z[p] * TILT;
    const off = (x[p] - ax) * -uy + (py - ay) * ux;
    if (Math.abs(off) > this.spec.cell * 0.8) return;
    const dx = off * uy, dy = -off * ux;
    const a = v[c * 4], b = v[c * 4 + 1], d = v[c * 4 + 2];
    const e1x = x[b] - x[a], e1y = y[b] - y[a] + (z[b] - z[a]) * TILT;
    const e2x = x[d] - x[a], e2y = y[d] - y[a] + (z[d] - z[a]) * TILT;
    const det = e1x * e2y - e1y * e2x;
    if (Math.abs(det) < this.spec.cell) return;
    const s = (dx * e2y - dy * e2x) / det, t = (e1x * dy - e1y * dx) / det;
    if (Math.abs(s) > 0.8 || Math.abs(t) > 0.8) return;
    const { rx, ry } = this;
    const r1x = rx[b] - rx[a], r1y = ry[b] - ry[a], r2x = rx[d] - rx[a], r2y = ry[d] - ry[a];
    rx[p] += s * r1x + t * r2x; ry[p] += s * r1y + t * r2y;
    x[p] += dx; this.ox[p] += dx; y[p] += dy; this.oy[p] += dy;
  }

  drop() {
    if (this.dropped) return;
    this.dropped = true;
    this.pin.fill(-1);
    this.count();
    this.spec.onChange?.(1);
  }

  nearest(px: number, py: number) {
    let best = -1, d = 60 * 60;
    for (let i = 0; i < this.index.length; i++) {
      const k = this.index[i];
      const q = (this.x[k] - px) ** 2 + (this.y[k] + this.z[k] * TILT - py) ** 2;
      if (q < d) { d = q; best = k; }
    }
    return best;
  }

  step(wind: number, bx = -9999, by = 0, bvx = 0, bvy = 0) {
    const { n, x, y, z, ox, oy, oz, pin, free, spec } = this;
    this.t += 1 / 60;
    const t = this.t, floor = spec.floor ?? Infinity;
    this.open += (this.openTo - this.open) * 0.09;
    const push = Math.min(1, Math.hypot(bvx, bvy) / 30);
    for (let i = 0; i < n; i++) {
      if (pin[i] >= 0) continue;
      const loose = free[i];
      const drag = loose ? 0.992 : 0.975;
      let vx = (x[i] - ox[i]) * drag, vy = (y[i] - oy[i]) * drag, vz = (z[i] - oz[i]) * drag;
      const sp = Math.hypot(vx, vy, vz);
      if (sp > 45) { vx *= 45 / sp; vy *= 45 / sp; vz *= 45 / sp; }
      vy += loose ? 0.5 : 0.17;
      if (wind) {
        const g = Math.sin(t * 0.9 + x[i] * 0.004) * 0.6 + 0.4;
        vz += wind * (Math.sin(t * 2.1 + x[i] * 0.012 + y[i] * 0.009) * 0.09 * (0.5 + g));
        vx += wind * Math.sin(t * 0.7 + y[i] * 0.004) * 0.02;
      }
      if (push) {
        const d = (x[i] - bx) ** 2 + (y[i] - by) ** 2;
        if (d < 14400) {
          const f = (1 - d / 14400) * push;
          vz -= f * 1.7; vx += bvx * f * 0.035; vy += bvy * f * 0.02;
        }
      }
      ox[i] = x[i]; oy[i] = y[i]; oz[i] = z[i];
      x[i] += vx; y[i] += vy; z[i] += vz;
    }
    const { ca, cb, cl, ck, cn } = this;
    const loops = spec.mode === "curtain" ? 8 : 10;
    for (let l = 0; l < loops; l++) {
      for (let c = 0; c < cn; c++) {
        const a = ca[c], b = cb[c];
        const dx = x[b] - x[a], dy = y[b] - y[a], dz = z[b] - z[a];
        const d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 0.001;
        const pa = pin[a] >= 0, pb = pin[b] >= 0;
        if (pa && pb) continue;
        const f = ((d - cl[c]) / d) * ck[c] * (pa || pb ? 1 : 0.5);
        if (!pa) { x[a] += dx * f; y[a] += dy * f; z[a] += dz * f; }
        if (!pb) { x[b] -= dx * f; y[b] -= dy * f; z[b] -= dz * f; }
      }
      if (this.hold >= 0) {
        const k = this.hold;
        if (pin[k] < 0) { x[k] = this.hx; y[k] = this.hy; z[k] = 30; }
      }
    }
    let low = Infinity;
    for (let i = 0; i < n; i++) {
      const p = pin[i];
      if (p >= 0) {
        x[i] = ox[i] = spec.x + (this.pinX[p] - spec.x) * (1 - 0.86 * this.open);
        z[i] = oz[i] = (p % 2 ? 1 : -1) * 16 * Math.min(1, this.open * 2.4);
        y[i] = oy[i] = this.pinY[p] - z[i] * TILT;
      } else if (y[i] > floor) {
        y[i] = floor;
        ox[i] = x[i] - (x[i] - ox[i]) * 0.35;
        oz[i] = z[i] - (z[i] - oz[i]) * 0.35;
        if (z[i] > 130) z[i] = 130;
      }
      if (spec.mode === "curtain" && p < 0) {
        // the gathered cloth stays inside the frame and off the words behind it
        const far = spec.x + spec.w * (1 - 0.86 * this.open) + 22;
        if (x[i] < spec.x - 4) x[i] = spec.x - 4;
        else if (x[i] > far) x[i] = far;
      }
      if (y[i] < low) low = y[i];
    }
    if (this.dropped && low > this.el.clientHeight + innerHeight) this.gone = true;
    // a hard enough tug pops the pegs
    if (spec.mode === "pull" && this.hold >= 0 && !this.dropped) {
      const k = this.hold;
      if (Math.hypot(this.hx - spec.x - this.rx[k], this.hy - spec.y - this.ry[k]) > 95) this.drop();
    }
  }

  normals() {
    const { nor, v, on, x, y, z, n } = this;
    nor.fill(0, 0, n * 3);
    for (let c = 0; c < on.length; c++) {
      if (!on[c]) continue;
      const a = v[c * 4], b = v[c * 4 + 1], d = v[c * 4 + 2], e = v[c * 4 + 3];
      const ux = x[e] - x[a], uy = y[e] - y[a], uz = z[e] - z[a];
      const wx = x[d] - x[b], wy = y[d] - y[b], wz = z[d] - z[b];
      const nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx;
      for (const k of [a, b, d, e]) { nor[k * 3] += nx; nor[k * 3 + 1] += ny; nor[k * 3 + 2] += nz; }
    }
  }
}

const VERT = `#version 300 es
precision highp float;
layout(location=0) in vec3 p; layout(location=1) in vec3 n; layout(location=2) in vec2 r; layout(location=3) in float e;
uniform vec2 view, off, size;
out vec3 vn; out vec2 uv; out vec2 rest; out float edge;
void main(){
  vec2 s = off + vec2(p.x, p.y + p.z*${TILT});
  gl_Position = vec4(s.x/view.x*2.-1., 1.-s.y/view.y*2., clamp(-p.z/900., -.99, .99), 1.);
  vn = n; uv = r/size; rest = r; edge = e;
}`;
const FRAG = `#version 300 es
precision highp float;
uniform sampler2D tex; uniform float flatness;
in vec3 vn; in vec2 uv; in vec2 rest; in float edge;
out vec4 o;
float h(float x){ return fract(sin(x*127.1)*43758.5453); }
void main(){
  vec4 c = texture(tex, uv);
  if(c.a < .5) discard;
  c.rgb /= c.a;
  // cut edges come apart into threads
  float th = max(h(floor(rest.x*.62)), h(floor(rest.y*.62)+71.));
  if(edge > .52 + .46*th) discard;
  vec3 n = normalize(vn + vec3(0.,0.,1e-4));
  bool back = n.z < 0.; if(back) n = -n;
  float d = dot(n, normalize(vec3(-.5,-.55,.75)));
  float light = mix(.42 + .8*d, 1., flatness);
  float weave = sin(rest.x*2.6)*sin(rest.y*2.6);
  c.rgb *= light + weave*.025;
  c.rgb = mix(c.rgb, c.rgb*1.12+.05, smoothstep(.45,.8,edge));
  if(back) c.rgb = mix(c.rgb, vec3(dot(c.rgb,vec3(.33))), .3)*.9+.06;
  o = vec4(c.rgb, 1.);
}`;

export class ClothEngine {
  private gl: WebGL2RenderingContext | null = null;
  private flat: CanvasRenderingContext2D | null = null;
  private w = 0; private h = 0; private d = 1;
  private list = new Map<string, Cloth>();
  /** Cloths further down the page, made only when the reader gets close. */
  private waiting = new Map<string, { el: HTMLElement; spec: Spec }>();
  private abort = new Map<string, AbortController>();
  private u: Record<string, WebGLUniformLocation | null> = {};
  private raf = 0;
  private last = 0;
  private acc = 0;
  private mx = -9999; private my = 0; private vx = 0; private vy = 0;
  private blank = false;
  private off = new AbortController();
  readonly calm = matchMedia("(prefers-reduced-motion: reduce)").matches;

  constructor(private canvas: HTMLCanvasElement, plain: boolean, giveUp: () => void) {
    if (plain) this.flat = canvas.getContext("2d");
    else {
      this.gl = canvas.getContext("webgl2", { antialias: true, alpha: true, premultipliedAlpha: true });
      if (!this.gl) throw new Error("WebGL2 unavailable");
      this.setup(this.gl);
      guard(canvas, this.off.signal, () => {
        this.setup(this.gl!);
        for (const c of this.list.values()) this.upload(c);
      }, giveUp);
    }
    this.fit();
    addEventListener("pointermove", (e) => {
      // a hand holding scissors or cloth, or a finger, makes no breeze
      if (this.mx > -9000 && e.pointerType === "mouse" && !e.buttons) { this.vx += e.clientX - this.mx; this.vy += e.clientY - this.my; }
      this.mx = e.clientX; this.my = e.clientY;
    }, { signal: this.off.signal, passive: true });
    this.raf = requestAnimationFrame(this.tick);
  }

  private setup(gl: WebGL2RenderingContext) {
    const prog = gl.createProgram()!;
    for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]] as const) {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? "shader");
      gl.attachShader(prog, s);
    }
    gl.linkProgram(prog);
    gl.useProgram(prog);
    for (const k of ["view", "off", "size", "flatness"]) this.u[k] = gl.getUniformLocation(prog, k);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    [3, 3, 2, 1].reduce((o, len, i) => {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, len, gl.FLOAT, false, 36, o * 4);
      return o + len;
    }, 0);
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    this.w = 0; // measure again
  }

  destroy() {
    cancelAnimationFrame(this.raf);
    this.off.abort();
    for (const id of [...this.list.keys()]) this.drop(id);
  }

  /** Checked every frame: the resize event can fire before a phone layout has settled. */
  private fit() {
    const { canvas, gl } = this;
    const w = canvas.clientWidth, h = canvas.clientHeight;
    const d = this.flat ? 1.5 : Math.min(2, Math.max(1.5, devicePixelRatio || 1));
    if (w === this.w && h === this.h && d === this.d) return;
    this.w = w; this.h = h; this.d = d;
    this.blank = false;
    canvas.width = w * d;
    canvas.height = h * d;
    gl?.viewport(0, 0, canvas.width, canvas.height);
    gl?.uniform2f(this.u.view, w, h);
  }

  set(id: string, el: HTMLElement, spec: Spec) {
    this.drop(id);
    this.waiting.set(id, { el, spec });
    if (this.close(el, 0)) this.make(id);
  }

  private close(el: HTMLElement, margin: number) {
    const b = el.getBoundingClientRect();
    return b.top < innerHeight * (1 + margin) && b.bottom > -innerHeight * margin;
  }

  private make(id: string) {
    const w = this.waiting.get(id);
    if (!w) return;
    this.waiting.delete(id);
    const { el, spec } = w;
    const c = new Cloth(el, spec);
    this.upload(c);
    this.list.set(id, c);
    this.listen(id, c);
  }

  private upload(c: Cloth) {
    const { gl } = this;
    if (!gl) return;
    c.tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, c.tex);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c.image);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    c.ibo = gl.createBuffer();
    c.dirty = true;
  }

  drop(id: string) {
    this.waiting.delete(id);
    const c = this.list.get(id);
    if (!c) return;
    this.gl?.deleteTexture(c.tex);
    this.gl?.deleteBuffer(c.ibo);
    this.abort.get(id)?.abort();
    this.list.delete(id);
  }

  /** Let a pegged cloth fall. */
  release(id: string) { this.make(id); this.list.get(id)?.drop(); }
  draw(id: string, open: number) {
    this.make(id);
    const c = this.list.get(id);
    if (!c) return;
    c.openTo = open;
    if (this.calm) c.open = open;
  }
  slice(id: string, a: [number, number], b: [number, number]) {
    const c = this.list.get(id);
    if (!c) return;
    const { x, y, w, h } = c.spec;
    if (c.cut(x + a[0] * w, y + a[1] * h, x + b[0] * w, y + b[1] * h)) c.spec.onChange?.(c.pieces);
  }

  private listen(id: string, c: Cloth) {
    const ac = new AbortController();
    this.abort.set(id, ac);
    const o = { signal: ac.signal };
    const { el, spec } = c;
    let on = false, lx = 0, ly = 0, sx = 0, from = 0;
    const at = (e: PointerEvent) => {
      const b = el.getBoundingClientRect();
      return [e.clientX - b.left, e.clientY - b.top] as const;
    };
    el.addEventListener("pointerdown", (e) => {
      if (e.button) return;
      [lx, ly] = at(e);
      sx = lx;
      from = c.openTo;
      if (spec.mode === "pull") {
        c.hold = c.nearest(lx, ly);
        if (c.hold < 0) return;
        c.hx = lx; c.hy = ly;
      }
      on = true;
      el.setPointerCapture(e.pointerId);
    }, o);
    el.addEventListener("pointermove", (e) => {
      if (!on) return;
      const [x, y] = at(e);
      if (spec.mode === "cut") {
        if (Math.hypot(x - lx, y - ly) < 3) return;
        // the cloth sways between two events, so each snip overlaps the one before
        const d = Math.hypot(x - lx, y - ly), k = (spec.cell * 1.3) / d;
        if (c.cut(lx - (x - lx) * k, ly - (y - ly) * k, x, y)) spec.onChange?.(c.pieces);
      } else if (spec.mode === "pull") { c.hx = x; c.hy = y; }
      else c.openTo = Math.max(0, Math.min(1, from - (x - sx) / (spec.w * 0.8)));
      lx = x; ly = y;
    }, o);
    const up = () => {
      if (!on) return;
      on = false;
      c.hold = -1;
      if (spec.mode === "curtain") {
        const moved = c.openTo - from;
        if (Math.abs(moved) > 0.02) c.openTo = moved > 0.12 ? 1 : moved < -0.12 ? 0 : from;
        spec.onChange?.(c.openTo);
      }
    };
    el.addEventListener("pointerup", up, o);
    el.addEventListener("pointercancel", up, o);
  }

  /** Without WebGL each cell is a small piece of the picture, skewed into place and then shaded. */
  private drawFlat(c: Cloth, b: DOMRect) {
    const g = this.flat;
    if (!g) return;
    c.normals();
    const { cols: C, rows: R, on, v, x, y, z, nor, image, spec } = c, { d } = this;
    const iw = image.width / C, ih = image.height / R;
    const place = (k: number) => {
      const p = v[k * 4], q = v[k * 4 + 1], r = v[k * 4 + 2];
      const px = x[p], py = y[p] + z[p] * TILT;
      g.setTransform((x[q] - px) * d, (y[q] + z[q] * TILT - py) * d, (x[r] - px) * d, (y[r] + z[r] * TILT - py) * d, (b.left + px) * d, (b.top + py) * d);
    };
    for (let k = 0; k < C * R; k++) {
      if (!on[k]) continue;
      place(k);
      // a little overlap hides the joins
      g.drawImage(image, (k % C) * iw, ((k / C) | 0) * ih, iw * 1.08, ih * 1.08, 0, 0, 1.08, 1.08);
    }
    g.globalCompositeOperation = "source-atop";
    const even = spec.mode === "curtain" ? 0.45 * (1 - c.open) : 0;
    for (let k = 0; k < C * R; k++) {
      if (!on[k]) continue;
      const p = v[k * 4] * 3;
      const nx = nor[p], ny = nor[p + 1], nz = nor[p + 2], len = (Math.hypot(nx, ny, nz) || 1) * (nz < 0 ? -1 : 1) * 1.056;
      const light = (0.42 + (0.8 * (-0.5 * nx - 0.55 * ny + 0.75 * nz)) / len) * (1 - even) + even;
      g.fillStyle = light < 1 ? `rgba(0,0,0,${Math.min(0.6, 1 - light).toFixed(2)})` : `rgba(255,255,255,${Math.min(0.3, (light - 1) * 0.6).toFixed(2)})`;
      place(k);
      g.fillRect(0, 0, 1, 1);
    }
    g.globalCompositeOperation = "source-over";
  }

  private tick = (now: number) => {
    this.raf = requestAnimationFrame(this.tick);
    this.acc = Math.min(50, this.acc + now - (this.last || now));
    this.last = now;
    this.fit();
    // one a frame, so scrolling never stalls
    for (const [id, w] of this.waiting) if (this.close(w.el, 0.9)) { this.make(id); break; }
    const H = this.h;
    const live: { c: Cloth; b: DOMRect }[] = [];
    for (const c of this.list.values()) {
      if (c.gone || (this.calm && c.dropped)) continue;
      const b = c.el.getBoundingClientRect();
      if (b.bottom > -80 && b.top < H + 40) live.push({ c, b });
    }
    while (this.acc >= 16) {
      this.acc -= 16;
      for (const { c, b } of live) c.step(this.calm ? 0 : 1, this.mx - b.left, this.my - b.top, this.vx, this.vy);
      this.vx *= 0.7; this.vy *= 0.7;
    }
    const { gl } = this;
    if (!live.length && this.blank) return;
    this.blank = !live.length;
    if (!gl) {
      this.flat?.setTransform(1, 0, 0, 1, 0, 0);
      this.flat?.clearRect(0, 0, this.canvas.width, this.canvas.height);
      for (const { c, b } of live) this.drawFlat(c, b);
      return;
    }
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    for (const { c, b } of live) {
      c.normals();
      const d = new Float32Array(c.n * 9);
      for (let i = 0, k = 0; i < c.n; i++, k += 9) {
        d[k] = c.x[i]; d[k + 1] = c.y[i]; d[k + 2] = c.z[i];
        d[k + 3] = c.nor[i * 3]; d[k + 4] = c.nor[i * 3 + 1]; d[k + 5] = c.nor[i * 3 + 2];
        d[k + 6] = c.rx[i]; d[k + 7] = c.ry[i]; d[k + 8] = c.edge[i];
      }
      gl.bufferData(gl.ARRAY_BUFFER, d, gl.DYNAMIC_DRAW);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, c.ibo);
      if (c.dirty) { gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, c.index, gl.DYNAMIC_DRAW); c.dirty = false; }
      gl.bindTexture(gl.TEXTURE_2D, c.tex);
      gl.uniform2f(this.u.off, b.left, b.top);
      gl.uniform2f(this.u.size, c.spec.w, c.spec.h);
      gl.uniform1f(this.u.flatness, c.spec.mode === "curtain" ? 0.45 * (1 - c.open) : 0);
      gl.drawElements(gl.TRIANGLES, c.index.length, gl.UNSIGNED_SHORT, 0);
    }
  };
}
