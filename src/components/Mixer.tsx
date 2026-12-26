"use client";

import { useEffect, useMemo, useRef, useState, type PointerEvent } from "react";
import { block, COLOURS, COLOUR_NAME, idx, type Colour } from "@/lib/formations";
import { Stage, Swatch, useChoices, usePile } from "./Pile";

const FULL = 8;

export function Mixer() {
  const engine = usePile();
  const { setMix } = useChoices();
  const [bag, setBag] = useState<Colour[]>(["slate", "cream", "yellow"]);
  const [pressed, setPressed] = useState(false);
  const [touched, setTouched] = useState(false);
  const tray = useRef<HTMLDivElement>(null);
  const plate = useRef<HTMLButtonElement>(null);
  const drag = useRef({ y: 0, at: 0, on: false, moved: false });

  const form = useMemo(() => {
    const c = bag.length ? bag.map(idx) : [0, 1, 2, 3, 4];
    return pressed
      ? block(c, {
          flat: true,
          scale: 1.2,
          // squashed to the 2:1 proportions of a real panel
          draw: (ctx, w, h) => {
            const t = Math.min(h - 16, (w - 16) / 2);
            ctx.fillRect(8, h - t - 8, w - 16, t);
          },
        })
      : block(c, {
          scale: 1.25,
          draw: (ctx, w, h) => {
            // a loose heap that rises with every handful
            const top = h * (0.86 - (bag.length / FULL) * 0.62);
            ctx.beginPath();
            ctx.moveTo(0, h);
            for (let i = 0; i <= 40; i++) {
              const u = i / 40;
              ctx.lineTo(u * w, top + h * 0.1 * Math.cos(u * 6.28) + h * 0.03 * Math.sin(u * 23));
            }
            ctx.lineTo(w, h);
            ctx.fill();
          },
        });
  }, [bag, pressed]);

  const parts = COLOURS.map((c) => [c, bag.filter((b) => b === c).length] as const).filter(([, n]) => n);
  const recipe = parts.map(([c, n]) => `${n} ${n > 1 ? "handfuls" : "handful"} ${COLOUR_NAME[c]}`).join(", ");
  useEffect(() => {
    if (touched) setMix(pressed ? recipe : "");
  }, [touched, pressed, recipe, setMix]);

  const place = (v: number, ease = false) => {
    if (!plate.current) return;
    plate.current.style.transition = ease ? "transform .5s cubic-bezier(.3,1.3,.5,1)" : "none";
    plate.current.style.transform = `translateY(${v}px)`;
  };
  const travel = () => (tray.current?.clientHeight ?? 300) - 8;
  const slam = () => {
    if (!bag.length) return;
    setTouched(true);
    setPressed(true);
    const b = tray.current!.getBoundingClientRect();
    plate.current!.style.transition = "transform .22s cubic-bezier(.7,0,1,.6)";
    plate.current!.style.transform = `translateY(${travel()}px)`;
    setTimeout(() => {
      engine?.burst(b.left, b.top + b.height / 2, 0.25);
      engine?.burst(b.right, b.top + b.height / 2, 0.25);
    }, 200);
    setTimeout(() => place(0, true), 620);
  };
  const down = (e: PointerEvent<HTMLButtonElement>) => {
    drag.current = { y: e.clientY, at: 0, on: true, moved: false };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const move = (e: PointerEvent<HTMLButtonElement>) => {
    const d = drag.current;
    if (!d.on) return;
    d.at = Math.max(0, Math.min(travel(), e.clientY - d.y));
    if (d.at > 5) d.moved = true;
    if (bag.length) place(d.at);
    if (d.at > travel() * 0.7) {
      d.on = false;
      slam();
    }
  };
  const release = () => {
    const d = drag.current;
    if (d.on && d.moved) place(0, true);
    d.on = false;
  };

  const add = (c: Colour) => {
    setTouched(true);
    setBag((b) => (pressed ? [c] : b.length < FULL ? [...b, c] : b));
    setPressed(false);
  };

  return (
    <section className="pinked bg-marigold py-24 text-ink md:py-32">
      <div className="wrap grid items-start gap-x-14 gap-y-10 lg:grid-cols-[1.35fr_1fr] lg:grid-rows-[auto_1fr]">
        <div className="over lg:col-start-2">
          <h2 className="h2">Then let them make up a panel</h2>
          <p className="body mt-5">
            This is the optional part. Visitors throw scraps in the tray and pull the press down on them. If they like what
            comes out, they send it to you and ask for a sample.
          </p>
        </div>
        <div className="relative mx-[10px] pt-[86px] lg:col-start-1 lg:row-span-2 lg:row-start-1">
          <button
            ref={plate}
            onPointerDown={down}
            onPointerMove={move}
            onPointerUp={release}
            onPointerCancel={release}
            onClick={() => !drag.current.moved && slam()}
            disabled={!bag.length}
            className="absolute inset-x-0 top-0 z-[3] h-[78px] cursor-grab touch-none bg-ink text-[19px] font-bold text-cotton active:cursor-grabbing disabled:opacity-60"
          >
            {bag.length ? (pressed ? "Press it again" : "Pull me down to press ↓") : "Add some scraps first"}
          </button>
          <div ref={tray} className="outline-[10px] outline-ink">
            <Stage form={form} className="h-[300px] w-full bg-[#0e1322] md:h-[640px]" />
          </div>
          {/* the pile sits above section backgrounds, so the tray edge is redrawn over it */}
          <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 top-[86px] outline-[10px] outline-ink" />
        </div>

        <div className="over lg:col-start-2">
          <p className="mb-3 font-bold">{pressed ? "Start a new tray" : `Throw in a handful (${bag.length} of ${FULL})`}</p>
          <div className="grid gap-2">
            {COLOURS.map((c) => {
              const n = bag.filter((b) => b === c).length;
              return (
                <button
                  key={c}
                  onClick={() => add(c)}
                  disabled={!pressed && bag.length >= FULL}
                  className="group flex h-14 items-center gap-4 overflow-hidden bg-white pr-5 text-left font-bold disabled:opacity-70"
                >
                  <span className="h-full w-20 overflow-hidden transition-[width] duration-300 group-hover:w-32">
                    <Swatch colour={c} at={idx(c) + 2} className="h-14 w-32" />
                  </span>
                  <span className="first-letter:uppercase inline-block">{COLOUR_NAME[c]}</span>
                  <span className="ml-auto">{n || ""}</span>
                </button>
              );
            })}
          </div>
          <button
            className="link mt-4 font-semibold"
            onClick={() => {
              setTouched(true);
              setBag([]);
              setPressed(false);
            }}
          >
            Empty the tray
          </button>
          <p aria-live="polite" className="mt-6 bg-[#d8f5c4] px-5 py-4 text-[17px] leading-snug">
            {!bag.length
              ? "The tray is empty."
              : pressed
                ? `Hi ReFab, I pressed a panel on your site: ${recipe}. Could you make this one?`
                : `In the tray: ${recipe}.`}
          </p>
        </div>
      </div>
      <p className="over wrap mt-10 text-[15px]">
        This is an illustration. Real panels vary with each batch, and the finished tool would use photos of your own scraps.
      </p>
    </section>
  );
}
