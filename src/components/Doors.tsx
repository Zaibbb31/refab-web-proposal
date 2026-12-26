"use client";

import Image from "next/image";
import { useMemo, useState } from "react";
import { frame, type Colour } from "@/lib/formations";
import { Stage } from "./Pile";

const SIDES = {
  architect: {
    tab: "Architect",
    title: "What if textile waste became a wall?",
    facts: ["200 × 100 × 15 mm panels, for interiors", "Five colours, laid any way you like", "Pilot walls from 50 to 100 sq ft"],
    button: "Discuss a pilot wall",
    palette: ["green", "green", "green", "yellow"] as Colour[],
  },
  investor: {
    tab: "Investor",
    title: "A wall material that starts in the bin.",
    facts: ["Prototype panels made, binder patent pending", "Next up: pilot walls and accredited lab tests", "Supported by iTNT, MaDeIT and IIM Kozhikode LIVE"],
    button: "Ask for the deck",
    palette: ["slate", "slate", "slate", "cream"] as Colour[],
  },
};
type Side = keyof typeof SIDES;

export function Doors() {
  const [side, setSide] = useState<Side>("architect");
  const s = SIDES[side];
  const form = useMemo(() => frame(34, SIDES[side].palette), [side]);

  return (
    <section className="pinked bg-cotton py-24 text-ink md:py-32">
      <div className="over wrap flex flex-col items-center text-center">
        <h2 className="h2">Two people have to say yes</h2>
        <p className="body mt-6">
          An architect wants to know the panel size. An investor wants to know about the patent. The site asks who’s
          visiting and opens on the right page.
        </p>
      </div>

      <Stage form={form} className="mx-auto mt-14 w-[96%] max-w-[1240px] p-[30px]">
        <div data-solid className="over bg-white">
          <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-4 md:px-9">
            <Image src="/refab/logo.webp" alt="" width={630} height={191} className="h-8 w-auto" />
            <div role="group" aria-label="Show the site to" className="flex text-[16px] font-bold">
              {(Object.keys(SIDES) as Side[]).map((k) => (
                <button
                  key={k}
                  aria-pressed={side === k}
                  onClick={() => setSide(k)}
                  className="border-2 border-ink px-5 py-2.5 first:border-r-0 aria-pressed:bg-ink aria-pressed:text-white"
                >
                  {SIDES[k].tab}
                </button>
              ))}
            </div>
          </div>
          <div className="grid md:grid-cols-[1.15fr_1fr]">
            <div className="flex flex-col items-start justify-center px-5 py-8 md:min-h-[430px] md:px-9" aria-live="polite">
              <p className="max-w-[11em] text-[clamp(1.9rem,3.6vw,3.2rem)] font-extrabold leading-[1.02] tracking-[-0.025em]">
                {s.title}
              </p>
              <ul className="mt-6 space-y-2 text-[17px]">
                {s.facts.map((f) => (
                  <li key={f}>{f}</li>
                ))}
              </ul>
              <span className="mt-7 bg-ink px-5 py-3 font-bold text-white">{s.button}</span>
            </div>
            <div className="relative min-h-[260px] overflow-hidden">
              <Image
                src="/refab/room.webp"
                alt="Visualisation of a bedroom with a green and cream ReFab wall"
                fill
                sizes="(min-width: 768px) 560px, 90vw"
                className="object-cover"
              />
              <div
                className="absolute inset-0 grid grid-cols-2 gap-[3px] bg-white transition-[clip-path] duration-700 ease-[cubic-bezier(.7,0,.2,1)]"
                style={{ clipPath: side === "investor" ? "inset(0)" : "inset(0 0 100% 0)" }}
                aria-hidden
              >
                {(["slate", "yellow", "green", "cream", "brown", "slate", "yellow", "green"] as Colour[]).map((c, i) => (
                  <span key={i} className="bg-cover" style={{ backgroundImage: `url(/refab/${c}.webp)` }} />
                ))}
              </div>
            </div>
          </div>
        </div>
      </Stage>
      <p className="over wrap mt-6 text-[15px]">A sketch of the two openings. Final words and photos come from you.</p>
    </section>
  );
}
