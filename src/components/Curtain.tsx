"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { useHang } from "./Pile";

const RINGS = Array.from({ length: 30 }, (_, i) => i / 29);

function wrapText(c: CanvasRenderingContext2D, text: string, x: number, y: number, max: number, lh: number) {
  let line = "";
  for (const word of text.split(" ")) {
    if (line && c.measureText(line + " " + word).width > max) { c.fillText(line, x, y); y += lh; line = word; }
    else line = line ? line + " " + word : word;
  }
  c.fillText(line, x, y);
  return y + lh;
}

export function Curtain() {
  const [open, setOpen] = useState(false);
  const room = useRef<HTMLImageElement | null>(null);
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    const img = new window.Image();
    img.src = "/refab/room.webp";
    img.decode().then(() => { room.current = img; setLoaded(true); }).catch(() => setLoaded(true));
  }, []);

  const { el, id, engine } = useHang((W, H, font) => ({
    mode: "curtain",
    x: 0, y: 0, w: W, h: H - 8,
    cell: Math.max(11, W / 74),
    pins: RINGS,
    onChange: (n) => setOpen(n > 0.5),
    paint(c, w, h) {
      const phone = w < 700, p = phone ? 24 : w * 0.05;
      const sans = getComputedStyle(document.body).fontFamily;
      c.fillStyle = "#fff"; c.fillRect(0, 0, w, h);
      const ph = phone ? h * 0.42 : h, pw = phone ? w : w * 0.5, px = w - pw;
      if (room.current) {
        const m = room.current, s = Math.max(pw / m.width, ph / m.height);
        c.drawImage(m, (m.width - pw / s) / 2, (m.height - ph / s) / 2, pw / s, ph / s, px, 0, pw, ph);
      }
      c.fillStyle = "#1B2238"; c.textBaseline = "alphabetic";
      const size = phone ? w * 0.079 : w * 0.0375;
      let y = phone ? ph + size * 1.5 : h * 0.24;
      c.font = `600 ${size}px ${font}`;
      y = wrapText(c, "What if textile waste became a wall?", p, y, phone ? w - p * 2 : w * 0.42, size * 1.04);
      const t = phone ? 12.75 : Math.max(12.75, w * 0.0124);
      c.font = `500 ${t}px ${sans}`;
      y += t * 0.4;
      for (const f of ["200 × 100 × 15 mm panels, for interiors", "Five colours, laid any way you like", "Pilot walls from 50 to 100 sq ft"]) { c.fillText(f, p, y); y += t * 1.6; }
      c.font = `700 ${t}px ${sans}`;
      const bw = c.measureText("Discuss a pilot wall").width + t * 2.4;
      c.fillStyle = "#E3BC78"; c.beginPath(); c.roundRect(p, y, bw, t * 2.7, t * 1.35); c.fill();
      c.fillStyle = "#1B2238"; c.fillText("Discuss a pilot wall", p + t * 1.2, y + t * 1.7);
      // hem
      c.strokeStyle = "#E3BC78"; c.lineWidth = 3; c.setLineDash([12, 8]);
      c.strokeRect(9, 9, w - 18, h - 18); c.setLineDash([]);
    },
  }), loaded);

  const go = (v: boolean) => { setOpen(v); engine?.draw(id, v ? 1 : 0); };

  return (
    <section className="overflow-x-clip bg-green py-24 text-white md:py-32">
      <div className="over wrap flex flex-wrap items-end justify-between gap-x-16 gap-y-8">
        <div>
          <h2 className="loud lg max-w-[11em]">Architects out front, investors behind the curtain</h2>
          <p className="body mt-5">
            One wants the panel size. The other wants the patent. Your site asks who’s visiting, then shows the right side.
          </p>
        </div>
        <div role="group" aria-label="Show the site to" className="flex rounded-full bg-navy p-1.5 text-[13.5px] font-bold text-white">
          {[false, true].map((v) => (
            <button key={String(v)} aria-pressed={open === v} onClick={() => go(v)} className="rounded-full px-5 pb-2 pt-2.5 aria-pressed:bg-gold aria-pressed:text-navy">
              {v ? "Investor" : "Architect"}
            </button>
          ))}
        </div>
      </div>

      <div className="mx-auto mt-14 w-[92%] max-w-[1360px]">
        <div className="h-3 rounded-full bg-white" />
        <div className="relative h-[620px] bg-navy text-gold md:h-[clamp(480px,46vw,680px)]">
          <div className="over ml-auto flex h-full w-[80%] flex-col justify-center gap-7 pl-5 pr-4 md:px-14" aria-hidden={!open}>
            <p className="loud lg max-w-[9em]">A wall material that starts in the bin</p>
            <ul className="body space-y-1.5">
              <li>Prototype panels made, binder patent pending</li>
              <li>Next up: pilot walls and accredited lab tests</li>
              <li>Supported by iTNT, MaDeIT and IIM Kozhikode LIVE</li>
            </ul>
            <span className="btn w-fit bg-gold text-navy">Ask for the deck</span>
          </div>
          <div ref={el} className="tug absolute inset-0 z-[3] select-none">
            <span className="sr-only">
              Architect view: What if textile waste became a wall? 200 × 100 × 15 mm panels, five colours, pilot walls from 50 to 100 sq ft.
            </span>
            {!loaded && <Image src="/refab/room.webp" alt="" width={600} height={400} className="hidden" />}
          </div>
        </div>
      </div>
      <p className="over small wrap mt-8">Drag the curtain left. This is a sketch: the final words and photos come from you.</p>
    </section>
  );
}
