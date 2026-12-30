import type { Colour } from "./formations";

type Ctx = CanvasRenderingContext2D;

/** Five cloths, one for each panel colour ReFab makes. */
const PRINT: Record<Colour, (c: Ctx, w: number, h: number, u: number) => void> = {
  // Madras check: see-through bands crossing each other
  green(c, w, h, u) {
    c.fillStyle = "#2A641B"; c.fillRect(0, 0, w, h);
    const bands: [number, number, string][] = [[0, 9, "#1B2238cc"], [13, 3, "#E3BC78"], [20, 12, "#E3BC7870"], [35, 1.6, "#ffffffd0"], [40, 5, "#1B223899"], [49, 1.6, "#ffffffd0"]];
    const step = 58 * u;
    for (const [a, b, k] of bands) {
      c.fillStyle = k;
      for (let x = -step * 0.3; x < w; x += step) c.fillRect(x + a * u, 0, b * u, h);
      for (let y = -step * 0.55; y < h; y += step) c.fillRect(0, y + a * u, w, b * u);
    }
  },
  // deckchair stripe
  cream(c, w, h, u) {
    c.fillStyle = "#FFFFFF"; c.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 34 * u) {
      c.fillStyle = "#E3BC78"; c.fillRect(x, 0, 15 * u, h);
      c.fillStyle = "#1B2238"; c.fillRect(x + 22 * u, 0, 3 * u, h);
    }
  },
  // navy check over gold, with a white windowpane
  brown(c, w, h, u) {
    c.fillStyle = "#E3BC78"; c.fillRect(0, 0, w, h);
    c.fillStyle = "#1B223873";
    for (let x = 0; x < w; x += 24 * u) c.fillRect(x, 0, 12 * u, h);
    for (let y = 0; y < h; y += 24 * u) c.fillRect(0, y, w, 12 * u);
    c.fillStyle = "#FFFFFF";
    for (let x = 5 * u; x < w; x += 48 * u) c.fillRect(x, 0, 2 * u, h);
    for (let y = 5 * u; y < h; y += 48 * u) c.fillRect(0, y, w, 2 * u);
  },
  // block-printed flowers, stamped slightly off register
  yellow(c, w, h, u) {
    c.fillStyle = "#E3BC78"; c.fillRect(0, 0, w, h);
    let row = 0;
    for (let y = 14 * u; y < h + 20 * u; y += 27 * u, row++)
      for (let x = row % 2 ? 0 : 16 * u; x < w + 20 * u; x += 32 * u) {
        const s = Math.sin(x * 12.9 + y * 78.2) * 43758.5, j = (s - Math.floor(s) - 0.5) * 2.4 * u;
        c.fillStyle = "#2A641B";
        for (let i = 0; i < 5; i++) {
          const a = (i / 5) * 6.283 - 1.57;
          c.beginPath(); c.ellipse(x + j + Math.cos(a) * 5 * u, y + j + Math.sin(a) * 5 * u, 4 * u, 2.7 * u, a, 0, 7); c.fill();
        }
        c.fillStyle = "#1B2238";
        c.beginPath(); c.ellipse(x + 8 * u, y + 10 * u, 5 * u, 2 * u, 0.7, 0, 7); c.fill();
        c.fillStyle = "#E3BC78"; c.beginPath(); c.arc(x, y, 1.8 * u, 0, 7); c.fill();
      }
  },
  // denim twill
  slate(c, w, h, u) {
    c.fillStyle = "#1B2238"; c.fillRect(0, 0, w, h);
    c.lineWidth = 2.6 * u;
    c.strokeStyle = "#ffffff38";
    c.beginPath();
    for (let x = -h; x < w; x += 8 * u) { c.moveTo(x, h); c.lineTo(x + h, 0); }
    c.stroke();
    const g = c.createLinearGradient(0, 0, w, 0);
    g.addColorStop(0, "#1B223866"); g.addColorStop(0.3, "#ffffff26"); g.addColorStop(0.5, "#1B223844"); g.addColorStop(0.7, "#ffffff26"); g.addColorStop(1, "#1B223866");
    c.fillStyle = g; c.fillRect(0, 0, w, h);
  },
};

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
