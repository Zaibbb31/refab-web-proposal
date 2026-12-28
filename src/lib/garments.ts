import type { Colour } from "./formations";

type Ctx = CanvasRenderingContext2D;
export type Cut = "shirt" | "towel" | "vest" | "trousers" | "skirt";

/** Five cloths, one for each panel colour ReFab makes. */
const PRINT: Record<Colour, (c: Ctx, w: number, h: number, u: number) => void> = {
  // Madras check: see-through bands crossing each other
  green(c, w, h, u) {
    c.fillStyle = "#159a5b"; c.fillRect(0, 0, w, h);
    const bands: [number, number, string][] = [[0, 9, "#0b4f3acc"], [13, 3, "#ffd23fcc"], [20, 12, "#ff4f86b8"], [35, 1.6, "#ffffffd0"], [40, 5, "#0b4f3a99"], [49, 1.6, "#ffffffd0"]];
    const step = 58 * u;
    for (const [a, b, k] of bands) {
      c.fillStyle = k;
      for (let x = -step * 0.3; x < w; x += step) c.fillRect(x + a * u, 0, b * u, h);
      for (let y = -step * 0.55; y < h; y += step) c.fillRect(0, y + a * u, w, b * u);
    }
  },
  // deckchair stripe
  cream(c, w, h, u) {
    c.fillStyle = "#fffaf0"; c.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 34 * u) {
      c.fillStyle = "#ef4023"; c.fillRect(x, 0, 15 * u, h);
      c.fillStyle = "#2a62d8"; c.fillRect(x + 22 * u, 0, 3 * u, h);
    }
  },
  // rust windowpane
  brown(c, w, h, u) {
    c.fillStyle = "#a8431d"; c.fillRect(0, 0, w, h);
    c.fillStyle = "#6f220f80";
    for (let x = 0; x < w; x += 24 * u) c.fillRect(x, 0, 12 * u, h);
    for (let y = 0; y < h; y += 24 * u) c.fillRect(0, y, w, 12 * u);
    c.fillStyle = "#ffb8d0";
    for (let x = 5 * u; x < w; x += 48 * u) c.fillRect(x, 0, 2 * u, h);
    for (let y = 5 * u; y < h; y += 48 * u) c.fillRect(0, y, w, 2 * u);
  },
  // block-printed flowers, stamped slightly off register
  yellow(c, w, h, u) {
    c.fillStyle = "#ffc917"; c.fillRect(0, 0, w, h);
    let row = 0;
    for (let y = 14 * u; y < h + 20 * u; y += 27 * u, row++)
      for (let x = row % 2 ? 0 : 16 * u; x < w + 20 * u; x += 32 * u) {
        const s = Math.sin(x * 12.9 + y * 78.2) * 43758.5, j = (s - Math.floor(s) - 0.5) * 2.4 * u;
        c.fillStyle = "#e2264d";
        for (let i = 0; i < 5; i++) {
          const a = (i / 5) * 6.283 - 1.57;
          c.beginPath(); c.ellipse(x + j + Math.cos(a) * 5 * u, y + j + Math.sin(a) * 5 * u, 4 * u, 2.7 * u, a, 0, 7); c.fill();
        }
        c.fillStyle = "#1d6b46";
        c.beginPath(); c.ellipse(x + 8 * u, y + 10 * u, 5 * u, 2 * u, 0.7, 0, 7); c.fill();
        c.fillStyle = "#ffc917"; c.beginPath(); c.arc(x, y, 1.8 * u, 0, 7); c.fill();
      }
  },
  // denim twill
  slate(c, w, h, u) {
    c.fillStyle = "#3f5fa3"; c.fillRect(0, 0, w, h);
    c.lineWidth = 2.6 * u;
    c.strokeStyle = "#dfe9ff3d";
    c.beginPath();
    for (let x = -h; x < w; x += 8 * u) { c.moveTo(x, h); c.lineTo(x + h, 0); }
    c.stroke();
    const g = c.createLinearGradient(0, 0, w, 0);
    g.addColorStop(0, "#1c2f6666"); g.addColorStop(0.3, "#cfdcff44"); g.addColorStop(0.5, "#1c2f6644"); g.addColorStop(0.7, "#cfdcff44"); g.addColorStop(1, "#1c2f6666");
    c.fillStyle = g; c.fillRect(0, 0, w, h);
  },
};

const OUTLINE: Record<Cut, (c: Ctx) => void> = {
  shirt(c) {
    c.moveTo(38, 3); c.quadraticCurveTo(50, 12, 62, 3);
    c.lineTo(76, 7); c.quadraticCurveTo(81, 9, 84, 15); c.lineTo(99, 42); c.lineTo(83, 50); c.lineTo(76, 38);
    c.lineTo(77, 95); c.quadraticCurveTo(66, 101, 50, 96); c.quadraticCurveTo(34, 101, 23, 95);
    c.lineTo(24, 38); c.lineTo(17, 50); c.lineTo(1, 42); c.lineTo(16, 15); c.quadraticCurveTo(19, 9, 24, 7);
  },
  towel(c) { c.rect(2, 2, 96, 96); },
  vest(c) {
    c.moveTo(20, 2); c.lineTo(33, 2); c.quadraticCurveTo(35, 30, 50, 30); c.quadraticCurveTo(65, 30, 67, 2); c.lineTo(80, 2);
    c.quadraticCurveTo(79, 30, 95, 38); c.lineTo(97, 98); c.lineTo(3, 98); c.lineTo(5, 38); c.quadraticCurveTo(21, 30, 20, 2);
  },
  trousers(c) {
    c.moveTo(12, 2); c.lineTo(88, 2); c.lineTo(97, 98); c.lineTo(58, 98); c.lineTo(50, 40); c.lineTo(42, 98); c.lineTo(3, 98);
  },
  skirt(c) {
    c.moveTo(22, 2); c.lineTo(78, 2); c.lineTo(99, 94); c.quadraticCurveTo(50, 103, 1, 94);
  },
};

export function garment(c: Ctx, cut: Cut, colour: Colour, w: number, h: number, u = w / 420) {
  const sx = w / 100, sy = h / 100;
  const path = (f: () => void) => { c.save(); c.scale(sx, sy); c.beginPath(); f(); c.restore(); };
  c.save();
  path(() => { OUTLINE[cut](c); c.closePath(); });
  c.clip();
  PRINT[colour](c, w, h, Math.max(0.3, u));
  // turned hem with a running stitch
  c.lineWidth = 10 * u; c.strokeStyle = "#0000001c"; c.stroke();
  c.setLineDash([7 * u, 5 * u]); c.lineWidth = 1.8 * u;
  c.save(); c.translate(w * 0.025, h * 0.025); c.scale(0.95, 0.95); c.strokeStyle = "#fffc"; c.stroke(); c.restore();
  c.setLineDash([]);
  if (cut === "shirt") {
    c.fillStyle = "#0002"; c.fillRect(w * 0.475, h * 0.08, w * 0.05, h);
    c.fillStyle = "#fff";
    for (let i = 0; i < 7; i++) {
      const y = h * (0.15 + i * 0.125);
      c.fillStyle = "#fff"; c.beginPath(); c.arc(w / 2, y, 6.5 * u, 0, 7); c.fill();
      c.fillStyle = "#3a0b22";
      for (const [a, b] of [[-2, -2], [2, -2], [-2, 2], [2, 2]]) { c.beginPath(); c.arc(w / 2 + a * u, y + b * u, 1.1 * u, 0, 7); c.fill(); }
    }
    path(() => { c.moveTo(38, 3); c.lineTo(50, 10); c.lineTo(43, 19); c.lineTo(33, 5); c.closePath(); c.moveTo(62, 3); c.lineTo(50, 10); c.lineTo(57, 19); c.lineTo(67, 5); c.closePath(); });
    c.fillStyle = "#fff"; c.fill(); c.strokeStyle = "#3a0b2255"; c.lineWidth = 2 * u; c.stroke();
    path(() => { c.moveTo(24, 38); c.lineTo(22, 12); c.moveTo(76, 38); c.lineTo(78, 12); });
    c.strokeStyle = "#0003"; c.lineWidth = 3 * u; c.stroke();
  } else if (cut === "trousers") {
    c.fillStyle = "#0002"; c.fillRect(0, 0, w, h * 0.09);
    c.strokeStyle = "#ffb03a"; c.lineWidth = 2.4 * u; c.setLineDash([7 * u, 4 * u]);
    path(() => { c.moveTo(0, 9); c.lineTo(100, 9); c.moveTo(50, 9); c.lineTo(50, 40); c.moveTo(16, 10); c.quadraticCurveTo(20, 24, 6, 26); c.moveTo(84, 10); c.quadraticCurveTo(80, 24, 94, 26); });
    c.stroke(); c.setLineDash([]);
  } else if (cut === "towel") {
    c.fillStyle = "#0b4f3a30"; c.fillRect(0, h * 0.86, w, h * 0.04);
  }
  c.restore();
}

/** A sewn-on patch with words on it, so print never fights the pattern. */
export function patch(c: Ctx, lines: string[], cx: number, cy: number, size: number, font: string, fill = "#fff", ink = "#3a0b22") {
  c.save();
  c.font = `700 ${size}px ${font}`;
  c.textAlign = "center"; c.textBaseline = "middle";
  const lh = size * 1.08, w = Math.max(...lines.map((l) => c.measureText(l).width)) + size * 1.1, h = lh * lines.length + size * 0.8;
  c.fillStyle = fill; c.beginPath(); c.roundRect(cx - w / 2, cy - h / 2, w, h, size * 0.2); c.fill();
  c.strokeStyle = ink; c.lineWidth = Math.max(1.5, size * 0.05); c.setLineDash([size * 0.22, size * 0.16]);
  c.beginPath(); c.roundRect(cx - w / 2 + size * 0.16, cy - h / 2 + size * 0.16, w - size * 0.32, h - size * 0.32, size * 0.1); c.stroke();
  c.fillStyle = ink;
  lines.forEach((l, i) => c.fillText(l, cx, cy + (i - (lines.length - 1) / 2) * lh + size * 0.04));
  c.restore();
}

export function swatch(c: Ctx, colour: Colour, w: number, h: number, u: number) { PRINT[colour](c, w, h, u); }

/** The scraps are dyed from this: five bands of our cloth, one above the other. */
export function atlas(): HTMLCanvasElement {
  const cv = document.createElement("canvas");
  cv.width = 256; cv.height = 1280;
  const c = cv.getContext("2d")!;
  (["green", "cream", "brown", "yellow", "slate"] as Colour[]).forEach((k, i) => {
    c.save();
    c.translate(0, i * 256);
    c.beginPath(); c.rect(0, 0, 256, 256); c.clip();
    PRINT[k](c, 256, 256, 0.9);
    c.restore();
  });
  return cv;
}
