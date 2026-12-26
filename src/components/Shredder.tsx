"use client";

import { useEffect, useMemo, useRef, useState, type PointerEvent } from "react";
import { block, COLOUR_NAME, COLOURS, idx, type Colour } from "@/lib/formations";
import type { Cut } from "@/lib/garments";
import { Garment, Stage, useChoices, usePile } from "./Pile";

const FULL = 6;
const RAIL: { colour: Colour; cut: Cut; name: string }[] = [
  { colour: "green", cut: "shirt", name: "shirt" },
  { colour: "cream", cut: "vest", name: "vest" },
  { colour: "yellow", cut: "skirt", name: "skirt" },
  { colour: "slate", cut: "trousers", name: "jeans" },
  { colour: "brown", cut: "shirt", name: "shirt" },
];

export function Shredder() {
  const pile = usePile();
  const { setMix } = useChoices();
  const [bag, setBag] = useState<Colour[]>(["green"]);
  const [pressed, setPressed] = useState(false);
  const [feed, setFeed] = useState<{ item: (typeof RAIL)[number]; n: number } | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const tray = useRef<HTMLDivElement>(null);
  const plate = useRef<HTMLDivElement>(null);
  const drag = useRef({ x: 0, y: 0, on: false, moved: false });

  const form = useMemo(() => {
    const c = bag.length ? bag.map(idx) : [0, 1, 2, 3, 4];
    if (pressed)
      return block(c, {
        flat: true, scale: 1.15,
        draw: (x, w, h) => { const t = Math.min(h - 16, (w - 56) / 2); x.fillRect(28, h - t - 22, w - 56, t); },
      });
    return block(c, {
      mode: "fall", scale: 1.2,
      draw: (x, w, h) => {
        const top = h * (0.9 - (bag.length / FULL) * 0.62);
        x.beginPath(); x.moveTo(0, h);
        for (let i = 0; i <= 40; i++) {
          const u = i / 40;
          x.lineTo(u * w, top + h * 0.1 * Math.cos(u * 6.28) + h * 0.025 * Math.sin(u * 23));
        }
        x.lineTo(w, h); x.fill();
      },
    });
  }, [bag, pressed]);

  const list = COLOURS.map((c) => [c, bag.filter((b) => b === c).length] as const).filter(([, n]) => n);
  const recipe = list.map(([c, n]) => (n > 1 ? `${n} parts ${COLOUR_NAME[c]}` : `1 part ${COLOUR_NAME[c]}`)).join(", ");
  useEffect(() => { setMix(pressed ? recipe : ""); }, [pressed, recipe, setMix]);

  const add = (item: (typeof RAIL)[number]) => {
    if (!pressed && bag.length >= FULL) return;
    setFeed((f) => ({ item, n: (f?.n ?? 0) + 1 }));
    setTimeout(() => {
      setBag((b) => (pressed ? [item.colour] : b.length < FULL ? [...b, item.colour] : b));
      setPressed(false);
      const r = tray.current?.getBoundingClientRect();
      if (r) pile?.burst(r.left + r.width / 2, r.top + 40, 0.7);
    }, 420);
  };
  const press = () => {
    const p = plate.current, r = tray.current?.getBoundingClientRect();
    if (!bag.length || !p || !r) return;
    setPressed(true);
    p.style.transition = "transform .2s cubic-bezier(.7,0,1,.6)";
    p.style.transform = `translateY(${r.height * 0.5}px)`;
    setTimeout(() => {
      pile?.burst(r.left, r.bottom - r.height * 0.25, 0.25);
      pile?.burst(r.right, r.bottom - r.height * 0.25, 0.25);
    }, 190);
    setTimeout(() => { p.style.transition = "transform .6s cubic-bezier(.3,1.3,.5,1)"; p.style.transform = ""; }, 620);
  };

  const down = (e: PointerEvent<HTMLButtonElement>) => {
    drag.current = { x: e.clientX, y: e.clientY, on: true, moved: false };
    if (e.pointerType === "mouse") e.currentTarget.setPointerCapture(e.pointerId);
  };
  const move = (e: PointerEvent<HTMLButtonElement>) => {
    const d = drag.current;
    if (!d.on || e.pointerType !== "mouse") return;
    const x = e.clientX - d.x, y = e.clientY - d.y;
    if (Math.hypot(x, y) > 6) d.moved = true;
    e.currentTarget.style.transform = `translate(${x}px,${y}px) rotate(${Math.max(-14, Math.min(14, e.movementX))}deg)`;
    e.currentTarget.style.zIndex = "9";
  };
  const up = (e: PointerEvent<HTMLButtonElement>, item: (typeof RAIL)[number]) => {
    const d = drag.current;
    if (!d.on) return;
    d.on = false;
    e.currentTarget.style.transform = "";
    e.currentTarget.style.zIndex = "";
    const b = box.current!.getBoundingClientRect();
    if (d.moved && e.clientX > b.left && e.clientX < b.right && e.clientY > b.top - 60 && e.clientY < b.bottom) add(item);
  };

  return (
    <section className="bg-tomato py-24 md:py-32">
      <div className="over wrap grid items-end gap-x-16 gap-y-6 md:grid-cols-[1.2fr_1fr]">
        <h2 className="loud lg">Feed the shredder</h2>
        <p className="body">
          This one is optional. Visitors choose the clothes, watch them get shredded, press their own panel, and send you the
          recipe to ask for a sample.
        </p>
      </div>

      <div className="wrap mt-14 grid items-start gap-x-16 gap-y-12 lg:grid-cols-[1fr_1.25fr]">
        <div className="top">
          <div className="relative">
            <div className="absolute inset-x-0 top-0 h-2.5 rounded-full bg-plum" />
            <ul className="flex items-start justify-between gap-1 pt-1">
              {RAIL.map((r) => (
                <li key={r.colour} className="w-1/5">
                  <button
                    className="group block w-full cursor-grab touch-pan-y select-none pt-2 active:cursor-grabbing disabled:opacity-40"
                    aria-label={`Shred the ${COLOUR_NAME[r.colour]} ${r.name}`}
                    disabled={!pressed && bag.length >= FULL}
                    onPointerDown={down} onPointerMove={move} onPointerUp={(e) => up(e, r)} onPointerCancel={(e) => up(e, r)}
                    onClick={() => { if (!drag.current.moved) add(r); drag.current.moved = false; }}
                  >
                    <svg viewBox="0 0 60 30" className="mx-auto w-3/5" aria-hidden>
                      <path d="M30 14V9a5 5 0 1 0-5-5M30 14 3 28h54z" fill="none" stroke="#3a0b22" strokeWidth="3" strokeLinejoin="round" />
                    </svg>
                    <Garment cut={r.cut} colour={r.colour} w={200} h={r.cut === "trousers" ? 290 : 220} className="-mt-1 w-full origin-top transition-transform duration-300 group-hover:rotate-[4deg] group-hover:scale-110" />
                  </button>
                </li>
              ))}
            </ul>
          </div>
          <div className="mt-10 min-h-[190px]" aria-live="polite">
            <p className="loud md">
              {!bag.length ? "It’s empty. Throw something in." : pressed ? "That’s your panel." : bag.length >= FULL ? "It’s full. Press it." : `${bag.length} in, room for ${FULL - bag.length} more`}
            </p>
            <p className="body mt-3">{pressed ? `ReFab gets this: “I pressed a panel on your site, ${recipe}. Could you make it?”` : recipe && `So far: ${recipe}.`}</p>
          </div>
          <div className="mt-4 flex flex-wrap gap-3">
            <button className="btn bg-plum text-white disabled:opacity-40" disabled={!bag.length} onClick={press}>{pressed ? "Press it again" : "Press it"}</button>
            <button className="btn border-3 border-plum" onClick={() => { setBag([]); setPressed(false); }}>Empty it</button>
          </div>
        </div>

        <div ref={box} className="relative">
          <div key={feed?.n ?? 0} className={"relative " + (feed ? "judder" : "")}>
            {/* the hopper */}
            <div className="relative mx-auto h-[150px] w-[62%] overflow-hidden" aria-hidden>
              {feed && (
                <div className="shred absolute inset-x-0 top-0 mx-auto w-[46%]">
                  <Garment cut={feed.item.cut} colour={feed.item.colour} w={200} h={200} className="w-full" />
                </div>
              )}
            </div>
            <svg viewBox="0 0 600 110" className="relative -mt-[70px] block w-full" aria-hidden>
              <path d="M70 0h460l-70 76H140z" fill="#fff" stroke="#3a0b22" strokeWidth="5" />
              <path d="M140 76h320v34H140z" fill="#3a0b22" />
              {Array.from({ length: 13 }, (_, i) => <path key={i} d={`M${150 + i * 24} 82l12 22 12-22z`} fill="#ffb0cb" />)}
            </svg>
          </div>
          <div className="relative overflow-hidden border-[6px] border-t-0 border-plum bg-sky">
            <div ref={tray}><Stage form={form} className="h-[340px] w-full md:h-[clamp(400px,42vw,560px)]" /></div>
            <div ref={plate} className="top !absolute inset-x-0 -top-px h-12" aria-hidden>
              <div className="h-9 bg-plum" />
              <div className="h-3 bg-pink" />
            </div>
          </div>
        </div>
      </div>
      <p className="over small wrap mt-10">An illustration. Real panels vary with each batch, and the finished tool would use photos of your own scraps.</p>
    </section>
  );
}
