import { guard } from "./context";
import type { Formation } from "./formations";

/**
 * One pile of fabric scraps for the whole page.
 *
 * Every scrap is a frayed offcut or loose thread, dyed from the clothes shredded on this page.
 * Sections register an element and a shape; whichever section is nearest the
 * middle of the screen gets the pile. Simulation is on the CPU, drawing is a
 * single instanced WebGL2 call, or small stamps on a 2D canvas without WebGL2.
 */

const VERT = `#version 300 es
precision highp float;
layout(location=0) in vec4 a; // x, y, rotation, size
layout(location=1) in vec4 b; // flip, swatch, seed, lift
layout(location=2) in float alpha;
uniform vec2 view;
out vec2 lp; out vec2 ld;
flat out vec4 k;   // shadow, kind, swatch, size
flat out vec2 s;   // seeds
out float al;
float h(float n){ return fract(sin(n*91.345+b.z*47.853)*43758.5453); }
const vec2 Q[6] = vec2[](vec2(-1,-1),vec2(1,-1),vec2(1,1),vec2(-1,-1),vec2(1,1),vec2(-1,1));
void main(){
  bool shadow = gl_VertexID < 6;
  vec2 c = Q[gl_VertexID%6];
  float kind = h(50.);
  bool thread = kind < .13;
  float asp = mix(.62,1.5,h(20.));
  // offcuts are never square: each corner wanders
  float n = c.x*2.+c.y;
  vec2 p = c*vec2(asp,1./asp)*.6 + (thread ? vec2(0.) : (vec2(h(n+3.),h(n+13.))-.5)*.3);
  if(thread) p = c*vec2(1.15,.42);
  lp = c;
  float sn = sin(a.z), cs = cos(a.z);
  mat2 r = mat2(cs,sn,-sn,cs);
  ld = vec2(-.55,-.83)*r;
  vec2 q = p; q.x *= b.x;
  if(shadow) q *= 1.08+.2*b.w;
  q = r*q*a.w;
  if(shadow) q += vec2(.06,.11)*a.w*(.5+2.2*b.w);
  k = vec4(shadow?1.:0., kind, b.y, a.w);
  s = vec2(h(30.),h(31.));
  al = alpha*(.72+.28*b.x);
  vec2 pos = (a.xy+q)/view*2.-1.;
  gl_Position = vec4(pos.x,-pos.y,0.,1.);
}`;
const FRAG = `#version 300 es
precision highp float;
uniform sampler2D tex;
in vec2 lp; in vec2 ld; in float al;
flat in vec4 k; flat in vec2 s;
out vec4 o;
float h(float n){ return fract(sin(n*12.9898+s.x*78.233)*43758.5453); }
vec3 dye(float n){ // a colour lifted from the cloth itself
  vec2 u = vec2(.1+.8*fract(s.x+n*.37), (k.z+.2+.6*fract(s.y+n*.61))/5.);
  return textureLod(tex,u,2.6).rgb;
}
void main(){
  float px = 2.4/k.w;
  float m;
  if(k.y < .13){
    float y = .62*sin(lp.x*(2.+3.*s.x)+s.y*6.28)*(1.-.3*lp.x*lp.x);
    float w = .13+px*.6;
    m = (1.-smoothstep(w,w+px*2.4,abs(lp.y-y)))*(1.-smoothstep(.93,1.,abs(lp.x)));
    if(k.x>.5){ o=vec4(0.,0.,0.,m*.22*al); return; }
    o = vec4(mix(dye(0.),vec3(1.),.22)*(.95-.35*(lp.y-y)/w*.5),1.)*m*al; return;
  }
  // cut edges fray into single threads
  float n = clamp(k.w*.42,6.,15.);
  float fx = .8+.2*h(floor(lp.y*n)+40.), fy = .8+.2*h(floor(lp.x*n)+90.);
  m = (1.-smoothstep(fx-px,fx+px*.4,abs(lp.x)))*(1.-smoothstep(fy-px,fy+px*.4,abs(lp.y)));
  if(k.x>.5){
    vec2 e = 1.-smoothstep(vec2(.45),vec2(1.),abs(lp));
    o = vec4(0.,0.,.01,1.)*e.x*e.y*.55*al; return;
  }
  vec3 c = dye(0.);
  vec2 g = lp*n*3.1416;
  float v = s.y*5., wv;
  if(v<1.5) wv = sin(g.x)*sin(g.y);                       // plain weave
  else if(v<2.6) wv = sin((g.x+g.y)*.8);                  // twill
  else if(v<3.4){ c = mix(c,dye(3.),step(0.,sin(lp.x*9.+s.x*6.))); wv = sin(g.y)*.7; }  // stripe
  else if(v<4.){ c = mix(c,dye(5.),.5*step(.25,sin(lp.x*7.))+.5*step(.25,sin(lp.y*7.))); wv = sin(g.x)*sin(g.y); } // check
  else wv = sin(g.y*1.2);                                 // rib
  float fringe = smoothstep(.74,.86,max(abs(lp.x),abs(lp.y)));
  float fold = sin(dot(lp,vec2(cos(s.x*6.28),sin(s.x*6.28)))*2.1+s.y*6.28);
  float light = 1.06 + .13*fold + .17*dot(lp,ld) + wv*(.085-.03*fringe);
  c = mix(c*light, c*light+.07, fringe);
  o = vec4(min(c*1.08,1.),1.)*m*al;
}`;

const STRIDE = 9;
const FLAT_ROT = 0.35;

/** Ready-made scraps for the 2D canvas, SHAPES per colour. */
const SHAPES = 6;
const STAMP = 72;
function stamps(atlas: HTMLCanvasElement) {
  return Array.from({ length: 5 * SHAPES }, (_, i) => {
    const cv = document.createElement("canvas");
    cv.width = cv.height = STAMP;
    const c = cv.getContext("2d")!, half = STAMP / 2, at = (s: number) => half + s * half * (0.5 + Math.random() * 0.22);
    const shape = new Path2D();
    const wide = 0.75 + Math.random() * 0.5;
    [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, b]) => shape.lineTo(at(a * wide), at(b / wide)));
    shape.closePath();
    c.save();
    c.shadowColor = "#0007"; c.shadowBlur = 5; c.shadowOffsetX = 2; c.shadowOffsetY = 4;
    c.fill(shape);
    c.restore();
    c.clip(shape);
    // a few threads' worth of the cloth, blown up, so each scrap is close to one colour
    c.drawImage(atlas, Math.random() * 236, ((i / SHAPES) | 0) * 256 + Math.random() * 236, 16, 16, 0, 0, STAMP, STAMP);
    c.lineWidth = 1.5;
    for (let k = 0; k < STAMP; k += 6) {
      c.strokeStyle = "#ffffff30"; c.beginPath(); c.moveTo(k, 0); c.lineTo(k, STAMP); c.stroke();
      c.strokeStyle = "#0000001c"; c.beginPath(); c.moveTo(0, k); c.lineTo(STAMP, k); c.stroke();
    }
    return cv;
  });
}

type Stage = { el: HTMLElement; form: Formation };

export class ScrapEngine {
  private gl: WebGL2RenderingContext | null = null;
  private flat: CanvasRenderingContext2D | null = null;
  private stamps: HTMLCanvasElement[] = [];
  private d = 1;
  private n: number;
  private x: Float32Array;
  private y: Float32Array;
  private vx: Float32Array;
  private vy: Float32Array;
  private r: Float32Array;
  private vr: Float32Array;
  private tr: Float32Array;
  private tx: Float32Array;
  private ty: Float32Array;
  private col: Uint8Array;
  private next: Uint8Array;
  private flip: Float32Array;
  private wait: Float32Array;
  private seed: Float32Array;
  /** 1 in the hand, 2 thrown. */
  private hand: Uint8Array;
  private held = 0;
  private mvx = 0;
  private mvy = 0;
  private data: Float32Array;
  private size = 20;
  private goalSize = 20;
  private lift = 0.3;
  private alpha = 1;
  private age = 0;
  private stages = new Map<string, Stage>();
  private active = "";
  private raf = 0;
  private last = 0;
  private acc = 0;
  private scroll = 0;
  private px = -999;
  private py = -999;
  private pvx = 0;
  private pvy = 0;
  private w = 0;
  private h = 0;
  private quiet = 0;
  private ready = false;
  /** Nothing is shredded until the reader reaches the machine. */
  private born = false;
  private still: boolean;
  private view: WebGLUniformLocation | null = null;
  private off = new AbortController();

  constructor(private canvas: HTMLCanvasElement, private atlas: HTMLCanvasElement, plain: boolean, giveUp: () => void) {
    this.still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const n = (this.n = innerWidth < 760 ? 2800 : 4200);
    const f = () => new Float32Array(n);
    this.x = f(); this.y = f(); this.vx = f(); this.vy = f();
    this.r = f(); this.vr = f(); this.tr = f(); this.tx = f(); this.ty = f();
    this.flip = f().fill(1); this.wait = f(); this.seed = f();
    this.hand = new Uint8Array(n);
    this.col = new Uint8Array(n); this.next = new Uint8Array(n);
    this.data = new Float32Array(n * STRIDE);
    for (let i = 0; i < n; i++) {
      this.x[i] = Math.random() * innerWidth;
      this.y[i] = -Math.random() * innerHeight * 0.9 - 30;
      this.r[i] = Math.random() * 6.28;
      this.seed[i] = Math.random();
      this.col[i] = this.next[i] = (Math.random() * 5) | 0;
    }

    if (plain) {
      this.flat = canvas.getContext("2d");
      this.stamps = stamps(atlas);
    } else {
      this.gl = canvas.getContext("webgl2", { antialias: true, alpha: true, premultipliedAlpha: true });
      if (!this.gl) throw new Error("WebGL2 unavailable");
      this.setup(this.gl);
      guard(canvas, this.off.signal, () => this.setup(this.gl!), giveUp);
    }

    this.scroll = scrollY;
    this.fit();
    const o = { signal: this.off.signal, passive: true };
    addEventListener("pointermove", (e) => {
      if (this.px > -900) {
        this.pvx += e.clientX - this.px;
        this.pvy += e.clientY - this.py;
      }
      this.px = e.clientX;
      this.py = e.clientY;
      this.quiet = 0;
    }, o);
    addEventListener("pointerup", (e) => { if (e.pointerType === "touch") this.px = -999; }, o);
    addEventListener("pointerdown", (e) => {
      if (e.pointerType === "touch") { this.px = e.clientX; this.py = e.clientY; }
      if ((e.target as Element).closest("a,button,input,label,p,h1,h2,h3,[data-solid]")) return;
      if (e.pointerType === "mouse" && e.button === 0 && !this.still) {
        this.px = e.clientX; this.py = e.clientY;
        this.held = performance.now();
        document.documentElement.classList.add("grabbing");
      } else this.burst(e.clientX, e.clientY);
    }, o);
    const letGo = (e: PointerEvent) => {
      if (!this.held) return;
      const quick = performance.now() - this.held < 170;
      this.held = 0;
      document.documentElement.classList.remove("grabbing");
      this.release();
      if (quick) this.burst(e.clientX, e.clientY);
    };
    addEventListener("pointerup", letGo, o);
    addEventListener("pointercancel", letGo, o);
    addEventListener("selectstart", (e) => { if (this.held) e.preventDefault(); }, { signal: this.off.signal });
    this.ready = true;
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
    this.view = gl.getUniformLocation(prog, "view");
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, this.data.byteLength, gl.DYNAMIC_DRAW);
    [4, 4, 1].reduce((o, len, i) => {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, len, gl.FLOAT, false, STRIDE * 4, o * 4);
      gl.vertexAttribDivisor(i, 1);
      return o + len;
    }, 0);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, this.atlas);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    this.w = 0; // measure again
  }

  destroy() {
    cancelAnimationFrame(this.raf);
    this.off.abort();
  }

  set(id: string, el: HTMLElement, form: Formation) {
    this.stages.set(id, { el, form });
    if (id === this.active) this.form();
  }

  drop(id: string) {
    this.stages.delete(id);
    if (id === this.active) this.active = "";
  }

  burst(cx: number, cy: number, power = 1) {
    if (this.still) return;
    const R = 190;
    for (let i = 0; i < this.n; i++) {
      const dx = this.x[i] - cx, dy = this.y[i] - cy, d = Math.hypot(dx, dy) || 1;
      if (d > R) continue;
      const f = (1 - d / R) * 24 * power;
      this.vx[i] += (dx / d) * f + (Math.random() - 0.5) * 6;
      this.vy[i] += (dy / d) * f - Math.random() * 7;
      this.vr[i] += (Math.random() - 0.5) * 0.5;
      this.wait[i] = 14 + Math.random() * 26;
    }
    this.quiet = 0;
  }

  /** Open the hand: whatever is in it keeps the speed of the throw. */
  private release() {
    const cap = Math.min(1, 24 / (Math.hypot(this.mvx, this.mvy) || 1));
    this.mvx *= cap;
    this.mvy *= cap;
    for (let i = 0; i < this.n; i++) {
      if (this.hand[i] !== 1) continue;
      this.hand[i] = 2;
      this.vx[i] = this.mvx * (0.7 + this.seed[i] * 0.7) + (Math.random() - 0.5) * 7;
      this.vy[i] = this.mvy * (0.7 + this.seed[i] * 0.7) + (Math.random() - 0.5) * 7;
      this.vr[i] += (Math.random() - 0.5) * 0.5;
      this.wait[i] = 34 + Math.random() * 40;
    }
    this.quiet = 0;
  }

  /** Checked every frame: the resize event can fire before a phone layout has settled. */
  private fit() {
    const { canvas, gl } = this;
    const w = canvas.clientWidth, h = canvas.clientHeight;
    const d = this.flat ? 1.5 : Math.min(devicePixelRatio || 1, 2);
    if (w === this.w && h === this.h && d === this.d) return;
    // the address bar changes the height, which isn't a reason to settle again
    const wider = w !== this.w;
    this.w = w; this.h = h; this.d = d;
    canvas.width = w * d;
    canvas.height = h * d;
    gl?.viewport(0, 0, canvas.width, canvas.height);
    gl?.uniform2f(this.view, w, h);
    this.quiet = 0;
    if (wider) this.form();
  }

  /** Turn the active stage's shape into one landing spot per scrap. */
  private form() {
    const s = this.stages.get(this.active);
    if (!s || !this.ready) return;
    const w = s.el.clientWidth, h = s.el.clientHeight;
    if (!w || !h) return;
    const q = 0.5, cw = Math.ceil(w * q), ch = Math.ceil(h * q);
    const c = document.createElement("canvas");
    c.width = cw; c.height = ch;
    const ctx = c.getContext("2d", { willReadFrequently: true })!;
    ctx.scale(q, q);
    s.form.draw(ctx, w, h);
    const px = ctx.getImageData(0, 0, cw, ch).data;
    let ink = 0;
    for (let i = 3; i < px.length; i += 4) if (px[i] > 127) ink++;
    if (!ink) return;
    const { n } = this;
    const step = Math.sqrt(ink / n);
    const pts: number[][] = [];
    const inked = (a: number, b: number) =>
      a >= 0 && b >= 0 && a < cw && b < ch && px[((b | 0) * cw + (a | 0)) * 4 + 3] > 127;
    for (let b = step / 2; b < ch; b += step)
      for (let a = step / 2; a < cw; a += step) {
        const ja = a + (Math.random() - 0.5) * step, jb = b + (Math.random() - 0.5) * step;
        if (inked(ja, jb)) pts.push([ja / q, jb / q]);
      }
    if (!pts.length) return;
    for (let i = pts.length - 1; i > 0; i--) {
      const j = (Math.random() * (i + 1)) | 0;
      [pts[i], pts[j]] = [pts[j], pts[i]];
    }
    const base = pts.length;
    while (pts.length < n) {
      const p = pts[(Math.random() * base) | 0];
      pts.push([p[0] + (Math.random() - 0.5) * 3, p[1] + (Math.random() - 0.5) * 3]);
    }
    pts.length = n;
    // match left to left so the pile flows across instead of shuffling
    const jitter = w * 0.16;
    const key = new Float32Array(n);
    for (let i = 0; i < n; i++) key[i] = this.x[i] + (Math.random() - 0.5) * jitter;
    const order = Array.from({ length: n }, (_, i) => i).sort((a, b) => key[a] - key[b]);
    pts.sort((a, b) => a[0] - b[0]);
    this.goalSize = Math.min(46, Math.max(8, (step / q) * (this.w < 760 ? 2.05 : 2.35))) * (s.form.scale ?? 1);
    const box = s.el.getBoundingClientRect();
    const near = s.form.mode !== "fall";
    for (let k = 0; k < n; k++) {
      const i = order[k], p = pts[k];
      this.tx[i] = p[0];
      this.ty[i] = p[1];
      this.next[i] = s.form.colour(p[0], p[1], w, h);
      if (this.next[i] !== this.col[i] && this.flip[i] >= 1) this.flip[i] = -Math.random() * 0.9;
      const turn = Math.round(this.r[i] / Math.PI) * Math.PI;
      this.tr[i] = near && s.form.flat ? turn + (Math.random() - 0.5) * FLAT_ROT * 7 : this.r[i] + (Math.random() - 0.5) * 2;
      this.wait[i] = Math.random() * (near ? 16 : 34);
      if (this.still) {
        this.x[i] = box.left + p[0]; this.y[i] = box.top + p[1];
        this.r[i] = this.tr[i]; this.col[i] = this.next[i]; this.flip[i] = 1; this.wait[i] = 0;
      }
    }
    if (this.still) this.size = this.goalSize;
    this.age = 0;
    this.quiet = 0;
  }

  private choose() {
    let best = "", dist = Infinity;
    const mid = this.h * 0.52;
    for (const [id, s] of this.stages) {
      const b = s.el.getBoundingClientRect();
      if (!b.height) continue;
      const d = mid < b.top ? b.top - mid : mid > b.bottom ? mid - b.bottom : 0;
      const score = d - (id === this.active ? 40 : 0);
      if (score < dist) { dist = score; best = id; }
    }
    if (!this.born) {
      if (dist > this.h * 0.3) return;
      this.born = true;
      const b = this.stages.get(best)!.el.getBoundingClientRect();
      for (let i = 0; i < this.n; i++) {
        this.x[i] = b.left + b.width * (0.4 + Math.random() * 0.2);
        this.y[i] = b.top - Math.random() * 500;
      }
    }
    if (best && best !== this.active) {
      this.active = best;
      this.form();
    }
  }

  private tick = (now: number) => {
    this.raf = requestAnimationFrame(this.tick);
    const dt = Math.min(50, now - (this.last || now));
    this.last = now;
    this.fit();
    const dy = scrollY - this.scroll;
    this.scroll = scrollY;
    if (dy) {
      this.quiet = 0;
      for (let i = 0; i < this.n; i++) this.y[i] -= dy * (this.still ? 1 : 1 - this.seed[i] * 0.16);
    }
    this.choose();
    const s = this.stages.get(this.active);
    if (!s || this.quiet > 40) return;
    const b = s.el.getBoundingClientRect();
    this.acc += dt;
    let moved = 0;
    while (this.acc >= 16) {
      this.acc -= 16;
      moved = this.step(b.left, b.top, s.form);
      if (moved < 0.02) this.quiet++;
    }
    this.draw();
  };

  private step(ox: number, oy: number, form: Formation) {
    const { n, x, y, vx, vy, r, vr, tx, ty, tr, wait, flip, col, next, seed } = this;
    this.age++;
    this.size += (this.goalSize - this.size) * 0.07;
    this.lift += ((form.flat ? 0 : 0.28) - this.lift) * 0.12;
    this.alpha += ((form.fade && this.age > 62 ? 0 : 1) - this.alpha) * 0.12;
    const { hand } = this;
    const holding = this.held > 0;
    this.mvx = this.mvx * 0.75 + this.pvx * 0.25;
    this.mvy = this.mvy * 0.75 + this.pvy * 0.25;
    if (holding) this.quiet = 0;
    const speed = Math.hypot(this.pvx, this.pvy);
    const sweep = !holding && !this.still && speed > 0.6 && this.px > -900;
    const R = 46 + Math.min(70, speed * 1.6);
    const sx = Math.max(-34, Math.min(34, this.pvx)), sy = Math.max(-34, Math.min(34, this.pvy));
    const push = Math.min(1, speed / 14);
    const fall = form.mode === "fall";
    let sum = Math.abs(this.goalSize - this.size) + ((form.fade ? this.alpha > 0.005 : this.alpha < 0.99) ? n : 0);
    for (let i = 0; i < n; i++) {
      if (sweep) {
        const dx = x[i] - this.px, dy = y[i] - this.py;
        const d2 = dx * dx + dy * dy;
        if (d2 < R * R) {
          const d = Math.sqrt(d2) || 1, f = (1 - d / R) * push;
          vx[i] += (dx / d) * f * 5 + sx * f * 0.42;
          vy[i] += (dy / d) * f * 5 + sy * f * 0.42;
          vr[i] += (seed[i] - 0.5) * f * 0.5;
          wait[i] = Math.max(wait[i], 12 + seed[i] * 34);
        }
      }
      const gx = ox + tx[i], gy = oy + ty[i];
      if (hand[i] === 2 && wait[i] <= 0) hand[i] = 0;
      if (holding) {
        const dx = this.px - x[i], dy = this.py - y[i];
        if (!hand[i] && dx * dx + dy * dy < 150 * 150) hand[i] = 1;
        if (hand[i] === 1) {
          // pack into a ball around the cursor
          const an = seed[i] * 251, ra = Math.sqrt((seed[i] * 97) % 1) * 78;
          vx[i] = (vx[i] + (dx + Math.cos(an) * ra) * 0.09) * 0.7;
          vy[i] = (vy[i] + (dy + Math.sin(an) * ra) * 0.09) * 0.7;
          vr[i] = vr[i] * 0.9 + this.mvx * 0.0006;
          x[i] += vx[i]; y[i] += vy[i]; r[i] += vr[i];
          sum += 1;
          continue;
        }
      }
      if (hand[i] === 2 && wait[i] > 0) {
        wait[i]--;
        vx[i] *= 0.985;
        vy[i] = vy[i] * 0.985 + 0.55;
        if (y[i] > this.h - 12 && vy[i] > 0) { vy[i] *= -0.35; vx[i] *= 0.7; }
        if ((x[i] < 8 && vx[i] < 0) || (x[i] > this.w - 8 && vx[i] > 0)) vx[i] *= -0.5;
      } else if (wait[i] > 0) {
        wait[i]--;
        vx[i] *= 0.9; vy[i] *= 0.9;
      } else if (fall && y[i] < gy - 2) {
        vy[i] = Math.min(34, vy[i] + 0.85);
        vx[i] = vx[i] * 0.9 + (gx - x[i]) * 0.012;
        vr[i] += (seed[i] - 0.5) * 0.02;
        if (y[i] + vy[i] > gy) { y[i] = gy; vy[i] = 0; vr[i] = 0; tr[i] = r[i]; }
      } else {
        const k = 0.028 + seed[i] * 0.04;
        vx[i] = (vx[i] + (gx - x[i]) * k) * 0.8;
        vy[i] = (vy[i] + (gy - y[i]) * k) * 0.8;
        vr[i] = (vr[i] + (tr[i] - r[i]) * 0.03) * 0.86;
      }
      x[i] += vx[i]; y[i] += vy[i]; r[i] += vr[i];
      sum += Math.abs(vx[i]) + Math.abs(vy[i]);
      if (flip[i] < 1) {
        const was = flip[i];
        flip[i] = Math.min(1, was + 0.055);
        if (was < 0.5 && flip[i] >= 0.5) col[i] = next[i];
        sum += 1;
      } else if (col[i] !== next[i]) flip[i] = 0;
    }
    this.pvx *= 0.55; this.pvy *= 0.55;
    return sum / n;
  }

  private drawFlat() {
    const { flat: g, d } = this;
    if (!g) return;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, this.canvas.width, this.canvas.height);
    if (this.alpha < 0.01) return;
    g.globalAlpha = Math.min(1, this.alpha);
    for (let i = 0; i < this.n; i++) {
      if (this.y[i] < -60 || this.y[i] > this.h + 60) continue;
      const f = this.flip[i];
      const s = this.size * (0.8 + this.seed[i] * 0.45) * d, k = f > 0 && f < 1 ? Math.abs(Math.cos(f * Math.PI)) : 1;
      const cs = Math.cos(this.r[i]) * s, sn = Math.sin(this.r[i]) * s;
      g.setTransform(cs * k, sn * k, -sn, cs, this.x[i] * d, this.y[i] * d);
      g.drawImage(this.stamps[this.col[i] * SHAPES + ((this.seed[i] * SHAPES) | 0)], -1, -1, 2, 2);
    }
    g.globalAlpha = 1;
  }

  private draw() {
    const { gl, data, n } = this;
    if (!gl) return this.drawFlat();
    for (let i = 0, o = 0; i < n; i++, o += STRIDE) {
      const v = Math.abs(this.vx[i]) + Math.abs(this.vy[i]);
      const f = this.flip[i];
      data[o] = this.x[i];
      data[o + 1] = this.y[i];
      data[o + 2] = this.r[i];
      data[o + 3] = this.size * (0.8 + this.seed[i] * 0.45);
      data[o + 4] = f > 0 && f < 1 ? Math.abs(Math.cos(f * Math.PI)) : 1;
      data[o + 5] = this.col[i];
      data[o + 6] = this.seed[i];
      data[o + 7] = this.lift + Math.min(1.4, v * 0.05);
      data[o + 8] = this.alpha;
    }
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, data);
    gl.drawArraysInstanced(gl.TRIANGLES, 0, 12, n);
  }
}
