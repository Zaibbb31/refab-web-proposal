"use client";

import { useMemo, useRef, useState, type PointerEvent } from "react";
import { word } from "@/lib/formations";
import { Stage, useChoices, usePile } from "./Pile";

const COPY = { name: "Words and design", text: "We write the page and design it for phone and laptop. You get two rounds of changes. Be picky this week, because it’s the cheapest time to change things." };
const BUILD = { name: "Build", text: "The design becomes a real site you can open on your own phone." };
const WALL = { name: "The wall tool", text: "We load your confirmed panel sizes and connect your WhatsApp number. Then we hand it to people who’ve never seen it and watch." };
const MIX = { name: "The shredder", text: "We build the shredder and the press around photos of your real scraps and finished panels." };
const LIVE = { name: "Check and launch", text: "One last round of changes and tests on real phones, then it goes live on your domain. You get the files and logins with the final payment." };

export function Washer() {
  const { mixer } = useChoices();
  const pile = usePile();
  const weeks = mixer ? [COPY, BUILD, WALL, MIX, LIVE] : [COPY, BUILD, WALL, LIVE];
  const [at, setAt] = useState(1);
  const week = Math.min(at, weeks.length);
  const drum = useRef<HTMLDivElement>(null);
  const turning = useRef(false);
  const form = useMemo(() => word(String(week), [(["green", "slate", "brown", "yellow", "cream"] as const)[week - 1]]), [week]);
  const span = 240, angle = -span / 2 + ((week - 1) / (weeks.length - 1)) * span;

  const turn = (n: number) => {
    const v = Math.max(1, Math.min(weeks.length, n));
    if (v === week) return;
    setAt(v);
    const b = drum.current?.getBoundingClientRect();
    if (b) for (const [x, y] of [[0.3, 0.6], [0.7, 0.4], [0.5, 0.75]]) pile?.burst(b.left + b.width * x, b.top + b.height * y, 0.75);
  };
  const aim = (e: PointerEvent<HTMLElement>) => {
    const b = e.currentTarget.getBoundingClientRect();
    const a = (Math.atan2(e.clientX - b.left - b.width / 2, -(e.clientY - b.top - b.height / 2)) * 180) / Math.PI;
    turn(Math.round(((Math.max(-span / 2, Math.min(span / 2, a)) + span / 2) / span) * (weeks.length - 1)) + 1);
  };

  return (
    <section className="overflow-x-clip bg-pink py-24 md:py-32">
      <div className="wrap grid items-center gap-x-20 gap-y-14 lg:grid-cols-[1.05fr_1fr]">
        <div className="mx-auto w-full max-w-[620px] rounded-[36px] border-[5px] border-plum bg-white">
          <div className="over flex items-center justify-between gap-6 border-b-[5px] border-plum px-6 py-5 md:px-10">
            <p className="loud md leading-none" aria-hidden>Week {week}<span className="small block font-sans font-semibold">of {weeks.length}</span></p>
            <div
              className="knob relative grid size-[150px] shrink-0 cursor-grab touch-none select-none place-items-center rounded-full active:cursor-grabbing"
              onPointerDown={(e) => { turning.current = true; e.currentTarget.setPointerCapture(e.pointerId); aim(e); }}
              onPointerMove={(e) => turning.current && aim(e)}
              onPointerUp={() => (turning.current = false)} onPointerCancel={() => (turning.current = false)}
            >
              {weeks.map((_, i) => {
                const a = ((-span / 2 + (i / (weeks.length - 1)) * span) * Math.PI) / 180;
                return <span key={i} aria-hidden className={"absolute font-bold " + (i + 1 === week ? "text-plum" : "text-plum/60")} style={{ left: `calc(50% + ${Math.sin(a) * 64}px - 5px)`, top: `calc(50% - ${Math.cos(a) * 64}px - 13px)` }}>{i + 1}</span>;
              })}
              <span aria-hidden className="relative block size-[92px] rounded-full border-[5px] border-plum bg-tomato transition-transform duration-300" style={{ transform: `rotate(${angle}deg)` }}>
                <span className="absolute left-1/2 top-1 h-8 w-[7px] -translate-x-1/2 rounded-full bg-plum" />
              </span>
              <input
                type="range" min={1} max={weeks.length} value={week} aria-label="Week" aria-valuetext={`Week ${week}: ${weeks[week - 1].name}`}
                onChange={(e) => turn(Number(e.target.value))}
                className="pointer-events-none absolute inset-0 opacity-0"
              />
            </div>
          </div>
          <div className="px-[13%] py-[11%]">
            <div ref={drum} className="drum relative aspect-square rounded-full bg-sky p-[17%]">
              <Stage form={form} className="h-full w-full" />
              <svg viewBox="0 0 100 100" aria-hidden className="top pointer-events-none !absolute inset-0"><path d="M14 40A38 38 0 0 1 38 14" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" opacity=".85" /></svg>
            </div>
          </div>
        </div>
        <div className="over">
          <h2 className="loud lg">A {mixer ? "five" : "four"} week cycle</h2>
          <p className="body mt-5">Turn the dial.</p>
          <div aria-live="polite" className="mt-10 min-h-[210px]">
            <h3 className="loud md">{weeks[week - 1].name}</h3>
            <p className="body mt-3">{weeks[week - 1].text}</p>
          </div>
          <p className="small mt-4 max-w-[34em]">
            The clock starts when we have your list and the first payment. To hold the dates, we need one person on your side who
            can sign off each week within two working days.
          </p>
        </div>
      </div>
    </section>
  );
}
