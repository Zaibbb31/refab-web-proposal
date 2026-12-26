"use client";

import { useState } from "react";
import type { Colour } from "@/lib/formations";
import { garment, patch, type Cut } from "@/lib/garments";
import { Peg, useHang } from "./Pile";

type Item = { cut: Cut; colour: Colour; words: string[]; problem: string; fix: string; tall: number };
const ITEMS: Item[] = [
  { cut: "towel", colour: "cream", words: ["No web", "address"], problem: "You have Instagram, a phone number and a Gmail.", fix: "A site on your own domain, set up so search engines can read it.", tall: 0.94 },
  { cut: "vest", colour: "yellow", words: ["Travels", "by hand"], problem: "People only see the PDF if you send it to them.", fix: "One link that opens on any phone and gets forwarded by people you’ve never met.", tall: 0.88 },
  { cut: "trousers", colour: "slate", words: ["Can’t", "try it on"], problem: "Layouts are on one page and colours on another.", fix: "A wall that visitors lay themselves and send to you when they like it.", tall: 1 },
  { cut: "skirt", colour: "brown", words: ["Investors", "must dig"], problem: "The stage, the patent filing and the testing plan are scattered.", fix: "All three on one page, in the order an investor asks about them.", tall: 0.8 },
];

function Hung({ item }: { item: Item }) {
  const [down, setDown] = useState(false);
  const [pegs, setPegs] = useState<{ x: number; y: number }[]>([]);
  const { el, id, engine } = useHang((W, H, font) => ({
    mode: "pull",
    x: W * 0.03, y: 0, w: W * 0.94, h: H * item.tall,
    cell: Math.max(8, W / 24),
    pins: item.cut === "vest" ? [0.24, 0.74] : item.cut === "skirt" ? [0.26, 0.74] : item.cut === "trousers" ? [0.17, 0.5, 0.83] : [0.08, 0.5, 0.92],
    onPins: setPegs,
    onChange: () => setDown(true),
    paint(c, w, h) {
      garment(c, item.cut, item.colour, w, h, w / 320);
      patch(c, item.words, w / 2, h * (item.cut === "trousers" ? 0.24 : 0.58), w * 0.118, font);
    },
  }));
  return (
    <li>
      <div className="relative h-[clamp(270px,76vw,340px)] sm:h-[400px] lg:h-[clamp(360px,32vw,500px)]">
        <div className="fix over flex h-full flex-col justify-center pr-2 pt-12" data-on={down} aria-live="polite">
          {down && <p className="loud md">{item.fix}</p>}
        </div>
        <div
          ref={el}
          role="button"
          tabIndex={down ? -1 : 0}
          aria-label={`${item.words.join(" ")}. Pull it down to see the fix.`}
          className={"tug absolute inset-0 z-[3] select-none " + (down ? "pointer-events-none" : "")}
          onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); engine?.release(id); } }}
          onClick={() => engine?.release(id)}
        >
          {pegs.map((p, k) => <Peg key={k} {...p} gone={down} />)}
        </div>
      </div>
      <p className="over small mt-5 max-w-[19em] sm:text-[18px]">{item.problem}</p>
    </li>
  );
}

export function Line() {
  return (
    <section className="overflow-x-clip bg-sky pb-28 pt-24 md:pt-36">
      <div className="over wrap grid items-end gap-x-16 gap-y-6 md:grid-cols-[1.25fr_1fr]">
        <h2 className="loud lg">We read your brochure and hung up what’s wrong</h2>
        <p className="body">
          India throws away about 70.7 lakh tonnes of textiles a year. You turn some of it into walls, and hardly anyone can
          find out. Pull these down.
        </p>
      </div>
      <div className="relative mt-20">
        <div className="rope" style={{ top: 0 }} />
        <ul className="wrap grid grid-cols-2 gap-x-5 gap-y-16 lg:grid-cols-4 lg:gap-x-10">
          {ITEMS.map((t) => <Hung key={t.cut} item={t} />)}
        </ul>
      </div>
    </section>
  );
}
