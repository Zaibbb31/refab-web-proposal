export const COLOURS = ["green", "cream", "brown", "yellow", "slate"] as const;
export type Colour = (typeof COLOURS)[number];
export const COLOUR_NAME: Record<Colour, string> = {
  green: "green",
  cream: "cream",
  brown: "brown",
  yellow: "yellow",
  slate: "blue-grey",
};
export const idx = (c: Colour) => COLOURS.indexOf(c);

export type Formation = {
  /** Paint the shape in solid black. Scraps settle wherever there is ink. */
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void;
  /** Which swatch a scrap should show once it lands at x, y. */
  colour: (x: number, y: number, w: number, h: number) => number;
  /** spring: pulled into place. fall: dropped from wherever they are. */
  mode?: "spring" | "fall";
  /** Lie flat with no lift, as if pressed. */
  flat?: boolean;
  /** Fade out once settled, to hand over to real panels in the DOM. */
  fade?: boolean;
  /** Multiplier on the automatic scrap size. */
  scale?: number;
};

const pick = (list: number[]) => list[(Math.random() * list.length) | 0];

let family = "sans-serif";
export function setFamily(f: string) {
  family = f;
}

function fitFont(ctx: CanvasRenderingContext2D, text: string, w: number, h: number) {
  const set = (s: number) => {
    ctx.font = `800 ${s}px ${family}`;
  };
  set(100);
  const m = ctx.measureText(text);
  const tall = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent || 72;
  const size = Math.min((w / Math.max(1, m.width)) * 100, (h / tall) * 100);
  set(size);
  return ctx.measureText(text);
}

/** Letters, each cut mostly from one swatch with a few strays mixed in. */
export function word(text: string, palette: Colour[], align: "left" | "center" = "center"): Formation {
  let edges: number[] = [];
  let split = 0;
  let chars = [...text];
  return {
    draw(ctx, w, h) {
      chars = [...text];
      // tall, narrow spaces get two lines, like the logo: RE over FAB
      split = h / w > 0.7 && chars.length > 3 ? Math.floor(chars.length / 2) : 0;
      if (split) {
        const rows = [chars.slice(0, split), chars.slice(split)];
        edges = [];
        rows.forEach((row, r) => {
          const t = row.join("");
          const m = fitFont(ctx, t, w * 0.97, h * 0.47);
          const x = (w - m.width) / 2;
          ctx.fillText(t, x, r ? h * 0.52 + m.actualBoundingBoxAscent : h * 0.48 - m.actualBoundingBoxDescent);
          row.forEach((_, i) => edges.push(x + ctx.measureText(row.slice(0, i + 1).join("")).width));
        });
        return;
      }
      const m = fitFont(ctx, text, w * 0.97, h * 0.92);
      const x = align === "left" ? 0 : (w - m.width) / 2;
      const y = (h + m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2;
      ctx.fillText(text, x, y);
      edges = [...text].map((_, i) => x + ctx.measureText([...text].slice(0, i + 1).join("")).width);
    },
    colour(x, y, _w, h) {
      if (Math.random() < 0.07) return (Math.random() * 5) | 0;
      const from = split && y > h / 2 ? split : 0;
      const to = split && !from ? split : edges.length;
      let i = from;
      while (i < to - 1 && x >= edges[i]) i++;
      return idx(palette[i % palette.length]);
    },
  };
}

/** A wall in running bond, each panel cut from one swatch. Panels are twice as wide as tall. */
export function bricks(palette: Colour[]): Formation {
  const p = palette.map(idx);
  const size = (w: number, h: number) => {
    const cols = w < 480 ? 4 : 5, pw = w / cols, rows = Math.max(3, Math.round(h / (pw / 2)));
    return { cols, pw, rows, ph: h / rows };
  };
  return {
    draw(ctx, w, h) {
      const { cols, pw, rows, ph } = size(w, h), gap = pw * 0.07;
      for (let r = 0; r < rows; r++)
        for (let k = 0; k <= cols; k++) {
          const x = (k - (r % 2) / 2) * pw, l = Math.max(0, x), e = Math.min(w, x + pw - gap);
          if (e > l) ctx.fillRect(l, r * ph, e - l, ph - gap);
        }
    },
    colour(x, y, w, h) {
      if (Math.random() < 0.04) return (Math.random() * 5) | 0;
      const { pw, ph } = size(w, h);
      const r = Math.floor(y / ph), k = Math.floor(x / pw + (r % 2) / 2);
      return p[(k + r * 2) % p.length];
    },
  };
}

export function heap(): Formation {
  return {
    mode: "fall",
    scale: 1.15,
    draw(ctx, w, h) {
      ctx.beginPath();
      ctx.moveTo(0, h);
      for (let i = 0; i <= 60; i++) {
        const u = i / 60;
        const y =
          0.3 + 0.34 * Math.exp(-(((u - 0.62) / 0.2) ** 2)) + 0.2 * Math.exp(-(((u - 0.2) / 0.13) ** 2)) +
          0.025 * Math.sin(u * 31);
        ctx.lineTo(u * w, h - y * h);
      }
      ctx.lineTo(w, h);
      ctx.fill();
    },
    colour: () => (Math.random() * 5) | 0,
  };
}

/** A loose border around a rectangle. */
export function frame(inset: number, palette: Colour[]): Formation {
  const p = palette.map(idx);
  return {
    draw(ctx, w, h) {
      ctx.fillRect(0, 0, w, h);
      ctx.clearRect(inset, inset, w - inset * 2, h - inset * 2);
    },
    colour: () => pick(p),
  };
}

export function block(colours: number[], opts: Partial<Formation> = {}): Formation {
  return {
    draw: (ctx, w, h) => ctx.fillRect(0, 0, w, h),
    colour: () => pick(colours),
    ...opts,
  };
}

export type Sign = "home" | "material" | "wall" | "rooms" | "pilot" | "company" | "contact";

/** Pictograms for the stops on the page, drawn on a 100 by 100 grid. */
export function sign(name: Sign): Formation {
  const main: Record<Sign, Colour[]> = {
    home: ["green", "brown"],
    material: ["cream", "yellow", "green"],
    wall: ["yellow", "green"],
    rooms: ["brown", "cream"],
    pilot: ["green", "cream"],
    company: ["yellow", "brown", "green"],
    contact: ["green", "yellow"],
  };
  const [a, b, c] = main[name].map(idx);
  return {
    draw(ctx, w, h) {
      const s = Math.min(w, h) / 100;
      ctx.translate((w - 100 * s) / 2, (h - 100 * s) / 2);
      ctx.scale(s, s);
      const poly = (...p: number[]) => {
        ctx.beginPath();
        for (let i = 0; i < p.length; i += 2) ctx.lineTo(p[i], p[i + 1]);
        ctx.fill();
      };
      if (name === "home") {
        poly(50, 6, 98, 46, 2, 46);
        ctx.fillRect(14, 50, 72, 44);
        ctx.clearRect(41, 64, 18, 30);
      } else if (name === "material") {
        for (let i = 0; i < 3; i++) poly(50, 8 + i * 27, 98, 26 + i * 27, 50, 44 + i * 27 - 6, 2, 26 + i * 27);
      } else if (name === "wall") {
        for (let r = 0; r < 5; r++)
          for (let q = -1; q < 3; q++) {
            const x = q * 34 + (r % 2 ? 17 : 0);
            const l = Math.max(0, x);
            const e = Math.min(100, x + 30);
            if (e > l) ctx.fillRect(l, 6 + r * 18, e - l, 14);
          }
      } else if (name === "rooms") {
        ctx.beginPath();
        ctx.roundRect(16, 20, 68, 40, 10);
        ctx.roundRect(2, 42, 18, 36, 7);
        ctx.roundRect(80, 42, 18, 36, 7);
        ctx.fill();
        ctx.fillRect(23, 63, 54, 15);
        ctx.fillRect(10, 81, 7, 10);
        ctx.fillRect(83, 81, 7, 10);
      } else if (name === "pilot") {
        ctx.fillRect(12, 4, 8, 92);
        poly(24, 8, 94, 30, 24, 54);
      } else if (name === "company") {
        ctx.fillRect(4, 64, 26, 30);
        ctx.fillRect(37, 38, 26, 56);
        ctx.fillRect(70, 8, 26, 86);
      } else {
        ctx.beginPath();
        ctx.roundRect(4, 10, 92, 62, 14);
        ctx.fill();
        poly(20, 70, 48, 70, 18, 94);
        for (const x of [28, 50, 72]) ctx.clearRect(x - 5, 36, 10, 10);
      }
    },
    colour(x, y, w, h) {
      if (Math.random() < 0.06) return (Math.random() * 5) | 0;
      const s = Math.min(w, h) / 100;
      const u = (x - (w - 100 * s) / 2) / s;
      const v = (y - (h - 100 * s) / 2) / s;
      if (name === "home") return v < 48 ? a : b;
      if (name === "material") return v < 36 ? a : v < 63 ? b : c;
      if (name === "wall") return (Math.floor((v - 6) / 18) + Math.floor((u + 17) / 34)) % 2 ? a : b;
      if (name === "rooms") return v > 62 || u < 21 || u > 79 ? b : a;
      if (name === "pilot") return u < 22 ? b : a;
      if (name === "company") return u < 33 ? a : u < 66 ? b : c;
      return Math.random() < 0.8 ? a : b;
    },
  };
}

/** Freehand strokes, stored 0 to 1 across and as a share of the width down. */
export type Stroke = [number, number][];
export function strokes(list: Stroke[], palette: Colour[]): Formation {
  const p = palette.map(idx);
  return {
    scale: 1.25,
    draw(ctx, w, h) {
      ctx.lineWidth = Math.max(12, Math.min(w, h * 2) * 0.034);
      ctx.lineCap = ctx.lineJoin = "round";
      for (const s of list) {
        ctx.beginPath();
        ctx.moveTo(s[0][0] * w, s[0][1] * w);
        for (const [x, y] of s) ctx.lineTo(x * w + 0.01, y * w);
        ctx.stroke();
      }
    },
    colour: (x, _y, w) => (Math.random() < 0.1 ? (Math.random() * 5) | 0 : p[Math.min(p.length - 1, Math.floor((x / w) * p.length))]),
  };
}
