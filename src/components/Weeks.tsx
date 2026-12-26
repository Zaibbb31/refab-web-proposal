"use client";

import { useMemo, useState } from "react";
import { word } from "@/lib/formations";
import { Stage, useChoices } from "./Pile";

const COPY = { name: "Words and design", text: "We write the page and design it for phone and laptop. You get two rounds of changes here. Be picky this week, because it’s the cheapest time to change things." };
const BUILD = { name: "Build", text: "The design becomes a real site you can open on your own phone." };
const WALL = { name: "The wall tool", text: "We load in your confirmed panel sizes and connect your WhatsApp number, then hand it to people who’ve never seen it and watch." };
const MIX = { name: "The press", text: "We build the tray and the press around photos of your real scraps and finished panels." };
const LIVE = { name: "Check and launch", text: "One last round of changes, tests on real phones, then it goes live on your domain. Files and logins are handed over with the final payment." };

export function Weeks() {
  const { mixer } = useChoices();
  const weeks = mixer ? [COPY, BUILD, WALL, MIX, LIVE] : [COPY, BUILD, WALL, LIVE];
  const [at, setAt] = useState(1);
  const week = Math.min(at, weeks.length);
  const form = useMemo(() => word(String(week), [(["green", "slate", "brown", "cream", "yellow"] as const)[week - 1]]), [week]);
  const w = weeks[week - 1];
  return (
    <section className="pinked bg-sand py-24 text-ink md:py-32">
      <div className="wrap grid items-center gap-x-16 gap-y-10 md:grid-cols-[1fr_1.3fr]">
        <Stage form={form} className="h-[300px] w-full md:h-[520px]" />
        <div className="over">
          <h2 className="h2">{mixer ? "Five" : "Four"} weeks to go live</h2>
          <input
            type="range" min={1} max={weeks.length} step={1} value={week}
            aria-label="Week" aria-valuetext={`Week ${week}: ${w.name}`}
            onChange={(e) => setAt(Number(e.target.value))}
            className="thread mt-12 w-full"
          />
          <div className="mt-2 flex justify-between font-bold" aria-hidden>
            {weeks.map((_, i) => (
              <span key={i} className="w-8 text-center">{i + 1}</span>
            ))}
          </div>
          <div aria-live="polite" className="mt-8 min-h-[170px]">
            <h3 className="text-[28px] font-extrabold leading-tight">Week {week}: {w.name.toLowerCase()}</h3>
            <p className="body mt-2">{w.text}</p>
          </div>
          <p className="mt-5 text-[16px]">
            The clock starts when we have your list and the first payment. To hold the dates, we need one person on your
            side who can sign off each week within two working days.
          </p>
        </div>
      </div>
    </section>
  );
}
