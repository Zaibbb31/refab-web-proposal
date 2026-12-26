"use client";

import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { PANEL, SHIRT_KG } from "@/content";
import { COLOUR_NAME, COLOURS, type Colour } from "@/lib/formations";
import { Garment, useChoices } from "./Pile";

// Letters three panels wide and ten high. A panel is twice as wide as it is tall.
const FONT: Record<string, string> = {
  A: "111101111101101", B: "111101110101111", C: "111100100100111", D: "110101101101110", E: "111100110100111", F: "111100110100100",
  G: "111100101101111", H: "101101111101101", I: "111010010010111", J: "001001001101111", K: "101101110101101", L: "100100100100111",
  M: "101111111101101", N: "110101101101101", O: "111101101101111", P: "111101111100100", Q: "111101101111001", R: "111101110101101",
  S: "111100111001111", T: "111010010010010", U: "101101101101111", V: "101101101101010", W: "101101111111101", X: "101101010101101",
  Y: "101101010010010", Z: "111001010100111", "0": "111101101101111", "1": "010110010010111", "2": "111001111100111", "3": "111001111001111",
  "4": "101101111001001", "5": "111100111001111", "6": "111100111101111", "7": "111001010010010", "8": "111101111101111", "9": "111101111001111",
  "!": "010010010000010", "?": "110001010000010", "&": "010101010101011",
};
const FT = 304.8;
const MIN = { w: 5, h: 4 }, MAX = { w: 20, h: 9 };
const grid = (w: number, h: number) => ({ cols: Math.round((w * FT) / 200), rows: Math.round((h * FT) / 100) });

function letters(text: string, cols: number, rows: number) {
  const per = Math.max(1, Math.floor((cols + 1) / 4)), max = Math.max(1, Math.floor((rows + 2) / 12));
  const lines: string[] = [];
  for (let i = 0; i < text.length && lines.length < max; i += per) lines.push(text.slice(i, i + per).trim());
  const on = new Set<number>();
  const top = Math.floor((rows - (lines.length * 12 - 2)) / 2);
  lines.forEach((line, l) => {
    const left = Math.floor((cols - (line.length * 4 - 1)) / 2);
    [...line].forEach((ch, k) => {
      const bits = FONT[ch];
      if (bits) for (let i = 0; i < 15; i++) if (bits[i] === "1") for (const d of [0, 1]) on.add((top + l * 12 + ((i / 3) | 0) * 2 + d) * 1000 + left + k * 4 + (i % 3));
    });
  });
  return on;
}

export function Wall() {
  const { setWall } = useChoices();
  const [size, setSize] = useState({ w: 14, h: 7 });
  const [text, setText] = useState("REFAB");
  const [ground, setGround] = useState<Colour>("slate");
  const [ink, setInk] = useState<Colour>("yellow");
  const [laid, setLaid] = useState<Record<number, Colour>>({});
  const [touched, setTouched] = useState(false);
  const [photos, setPhotos] = useState<Record<string, HTMLImageElement> | null>(null);
  const [room, setRoom] = useState(0);
  const stage = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const from = useRef<[number, number] | null>(null);
  const busy = useRef<"" | "lay" | "size">("");

  useEffect(() => {
    const got: Record<string, HTMLImageElement> = {};
    Promise.all(COLOURS.map((c) => { const m = new Image(); m.src = `/refab/${c}.webp`; got[c] = m; return m.decode(); })).then(() => setPhotos(got)).catch(() => {});
    const ro = new ResizeObserver(([e]) => setRoom(e.contentRect.width));
    ro.observe(stage.current!);
    return () => ro.disconnect();
  }, []);

  // one scale for everything in the room, so the shirt is the right size for the wall
  const phone = room < 700;
  const ft = room ? (phone ? (room - 8) / MAX.w : Math.min((room - 150) / (MAX.w + 3), 66)) : 0;
  const W = size.w * ft, H = size.h * ft;
  const { cols, rows } = grid(size.w, size.h);

  useEffect(() => {
    const cv = canvas.current;
    if (!cv || !photos || !W) return;
    const d = Math.min(2, devicePixelRatio || 1);
    cv.width = W * d; cv.height = H * d;
    const c = cv.getContext("2d")!;
    c.scale(d, d);
    const on = letters(text.toUpperCase(), cols, rows);
    const pw = W / cols, ph = H / rows, gap = Math.min(1.5, pw * 0.05);
    for (let r = 0; r < rows; r++)
      for (let k = 0; k < cols; k++) {
        const key = r * 1000 + k, m = photos[laid[key] ?? (on.has(key) ? ink : ground)];
        const s = m.width * 0.42, sh = Math.min(s / 2, m.height * 0.6);
        c.drawImage(m, ((key * 61) % 101) / 101 * (m.width - s), ((key * 37) % 101) / 101 * (m.height - sh), s, sh, k * pw, r * ph, pw - gap, ph - gap);
      }
  }, [photos, W, H, cols, rows, text, ink, ground, laid]);

  const area = Math.round(size.w * size.h);
  const panels = cols * rows;
  const kg = Math.round(panels * PANEL.waste);
  const shirts = Math.round((panels * PANEL.waste) / SHIRT_KG);
  const colours = [...new Set([ground, ink, ...Object.values(laid)])].map((c) => COLOUR_NAME[c]).join(", ").replace(/, ([^,]*)$/, " and $1");
  const summary = `${size.w} by ${size.h} ft in ${colours}${text.trim() ? `, with “${text.trim()}” on it` : ""}`;
  useEffect(() => { if (touched) setWall(summary); }, [touched, summary, setWall]);

  const resize = (w: number, h: number) => {
    const lim = (v: number, a: number, b: number) => Math.max(a, Math.min(b, Math.round(v * 2) / 2));
    setTouched(true);
    setLaid({});
    setSize({ w: lim(w, MIN.w, MAX.w), h: lim(h, MIN.h, MAX.h) });
  };
  const lay = (e: PointerEvent) => {
    const b = canvas.current!.getBoundingClientRect();
    const k = Math.floor(((e.clientX - b.left) / b.width) * cols), r = Math.floor(((e.clientY - b.top) / b.height) * rows);
    // a quick hand skips panels between two events, so lay those as well
    const [k0, r0] = from.current ?? [k, r];
    from.current = [k, r];
    const n = Math.max(1, Math.abs(k - k0), Math.abs(r - r0));
    const add: Record<number, Colour> = {};
    for (let i = 0; i <= n; i++) {
      const a = Math.round(k0 + ((k - k0) * i) / n), b2 = Math.round(r0 + ((r - r0) * i) / n);
      if (a >= 0 && b2 >= 0 && a < cols && b2 < rows) add[b2 * 1000 + a] = ink;
    }
    setLaid((l) => ({ ...l, ...add }));
  };
  const keys = (e: KeyboardEvent) => {
    const m = { ArrowRight: [0.5, 0], ArrowLeft: [-0.5, 0], ArrowUp: [0, 0.5], ArrowDown: [0, -0.5] }[e.key];
    if (m) { e.preventDefault(); resize(size.w + m[0], size.h + m[1]); }
  };

  const picker = (label: string, value: Colour, set: (c: Colour) => void) => (
    <fieldset>
      <legend className="mb-2 font-bold">{label}</legend>
      <div className="flex gap-2">
        {COLOURS.map((c) => (
          <button
            key={c} aria-label={COLOUR_NAME[c]} aria-pressed={value === c}
            onClick={() => { setTouched(true); set(c); }}
            className="size-12 rounded-full bg-cover transition-transform hover:scale-110 aria-pressed:outline-4 aria-pressed:outline-offset-3 aria-pressed:outline-plum"
            style={{ backgroundImage: `url(/refab/${c}.webp)` }}
          />
        ))}
      </div>
    </fieldset>
  );

  return (
    <section className="overflow-x-clip bg-white pt-24 md:pt-32">
      <div className="over wrap grid items-end gap-x-16 gap-y-6 md:grid-cols-[1.25fr_1fr]">
        <h2 className="loud lg" aria-live="polite">Your wall eats {shirts.toLocaleString("en-IN")} shirts</h2>
        <p className="body">
          You don’t have finished rooms to photograph yet, so let visitors make one. This works now, in your five real panel
          colours. Pull the corner, write on it, or drag across it to lay panels.
        </p>
      </div>

      <div className="over wrap mt-12 grid items-end gap-x-12 gap-y-7 sm:grid-cols-2 lg:grid-cols-[1.2fr_auto_auto]">
        <label className="block font-bold">
          Write on the wall
          <input
            value={text} maxLength={14} spellCheck={false} autoComplete="off"
            onFocus={(e) => e.target.select()}
            onChange={(e) => { setTouched(true); setLaid({}); setText(e.target.value); }}
            className="loud mt-1 block w-full border-b-4 border-plum bg-transparent pb-1 pt-2 text-4xl uppercase outline-none focus:border-tomato"
          />
        </label>
        {picker("Wall", ground, setGround)}
        {picker("Writing", ink, setInk)}
      </div>

      <div ref={stage} className="relative mx-auto mt-12 w-[92%] max-w-[1360px]" style={{ height: ft ? MAX.h * ft + 50 : 420 }}>
        <div className="absolute bottom-0 left-0" style={{ width: W, height: H }}>
          <canvas
            ref={canvas} role="img"
            aria-label={`A wall ${summary}`}
            className="h-full w-full cursor-crosshair touch-pan-y"
            onPointerDown={(e) => { busy.current = "lay"; from.current = null; setTouched(true); e.currentTarget.setPointerCapture(e.pointerId); lay(e); }}
            onPointerMove={(e) => busy.current === "lay" && lay(e)}
            onPointerUp={() => (busy.current = "")} onPointerCancel={() => (busy.current = "")}
          />
          <span className="pointer-events-none absolute bottom-full left-0 mb-2 whitespace-nowrap font-bold">{size.w} ft wide, {size.h} ft high</span>
          <button
            aria-label={`Resize the wall. ${size.w} by ${size.h} feet. Use the arrow keys.`}
            onKeyDown={keys}
            onPointerDown={(e) => { busy.current = "size"; e.currentTarget.setPointerCapture(e.pointerId); }}
            onPointerMove={(e) => {
              if (busy.current !== "size") return;
              const b = stage.current!.getBoundingClientRect();
              resize((e.clientX - b.left) / ft, (b.bottom - e.clientY) / ft);
            }}
            onPointerUp={() => (busy.current = "")} onPointerCancel={() => (busy.current = "")}
            className="absolute -right-6 -top-6 grid size-14 cursor-nesw-resize touch-none place-items-center rounded-full border-4 border-white bg-tomato transition-[scale] hover:scale-115"
          >
            <svg viewBox="0 0 24 24" className="w-6" aria-hidden><path d="M13 3h8v8M21 3 3 21M11 21H3v-8" fill="none" stroke="#3a0b22" strokeWidth="3.4" /></svg>
          </button>
        </div>
        {!phone && ft > 0 && (
          <figure className="pointer-events-none absolute bottom-0 transition-[left] duration-200" style={{ left: W + 30 }}>
            <Garment cut="shirt" colour="green" w={220} h={210} className="!w-(--w)" />
            <style>{`figure{--w:${ft * 2.5}px}`}</style>
            <figcaption className="small mb-3 mt-2 w-36 font-semibold">A shirt, to scale</figcaption>
          </figure>
        )}
      </div>
      <div className="h-3 bg-plum" />

      <div className="bg-sky">
        <div className="over wrap grid items-start gap-x-16 gap-y-8 py-12 md:grid-cols-[1.25fr_1fr]">
          <p className="loud md">
            {panels.toLocaleString("en-IN")} panels, {area} sq ft, {kg} kg of fabric that didn’t get dumped
          </p>
          <div>
            <p aria-live="polite" className="rounded-3xl rounded-bl-none bg-white px-6 py-4">Hi ReFab, I made a wall on your site: {summary}. Can we talk about it?</p>
            <p className="small mt-3">
              Your team gets that on WhatsApp. Figures use your standard panel (200 × 100 mm, about 100 g of waste) before joints
              and cutting, and count a shirt as 200 g.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
