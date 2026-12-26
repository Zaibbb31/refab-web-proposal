"use client";

import { useEffect, useRef, useState } from "react";
import type { Colour } from "@/lib/formations";
import { swatch } from "@/lib/garments";

const PAGE: { name: string; text: string; colour: Colour; inset: number }[] = [
  { name: "Front door", text: "The question from your brochure cover, next to a finished wall. Visitors say who they are here.", colour: "yellow", inset: 7 },
  { name: "The material", text: "Real prototypes up close, the spec sheet, and how waste becomes a panel.", colour: "slate", inset: 2 },
  { name: "Build a wall", text: "The tool you just used, with your confirmed panel sizes and colours.", colour: "green", inset: 5 },
  { name: "Where it goes", text: "Homes, offices, lobbies and sales galleries. Marked as visualisations until the real ones exist.", colour: "cream", inset: 0 },
  { name: "The pilot", text: "Wall size, lead time, how long it stays up, and what you ask for in return.", colour: "brown", inset: 4 },
  { name: "The company", text: "The patent filing, the testing plan and your three supporters.", colour: "slate", inset: 1 },
  { name: "Say hello", text: "A ready-written WhatsApp message for each kind of visitor, so you know who’s talking.", colour: "yellow", inset: 3 },
];

export function Folded() {
  const [on, setOn] = useState(0);
  const [cloth, setCloth] = useState<Partial<Record<Colour, string>>>({});
  const box = useRef<HTMLElement>(null);
  useEffect(() => {
    const urls: string[] = [];
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      for (const colour of new Set(PAGE.map((p) => p.colour))) {
        const c = document.createElement("canvas");
        c.width = 1400; c.height = 300;
        swatch(c.getContext("2d")!, colour, 1400, 300, 1.5);
        c.toBlob((b) => {
          if (!b) return;
          const u = URL.createObjectURL(b);
          urls.push(u);
          setCloth((k) => ({ ...k, [colour]: `url(${u})` }));
        });
      }
    }, { rootMargin: "1200px" });
    io.observe(box.current!);
    return () => { io.disconnect(); urls.forEach((u) => URL.revokeObjectURL(u)); };
  }, []);
  return (
    <section ref={box} className="overflow-x-clip bg-sky pb-0 pt-16 md:pt-24">
      <div className="over wrap grid gap-x-16 gap-y-10 lg:grid-cols-[1fr_1.5fr]">
        <div>
          <h2 className="loud lg">One page, folded seven times</h2>
          <p className="body mt-5">Everything sits on a single page, so a link always opens the whole story. Open a fold to see what’s in it.</p>
        </div>
        <ul>
          {PAGE.map((p, i) => (
            <li key={p.name} style={{ marginLeft: `${p.inset}%`, marginRight: `${7 - p.inset}%` }}>
              <button
                aria-expanded={on === i}
                onClick={() => setOn(on === i ? -1 : i)}
                className="folded mb-[3px] px-7 py-3 md:py-4"
                style={{ backgroundImage: cloth[p.colour], backgroundColor: "#fff", backgroundSize: "930px auto" }}
              >
                <span className="inline-block rounded-md bg-white px-4 pb-1 pt-2">
                  <span className="loud block text-[clamp(1.4rem,2.1vw,2rem)]">{p.name}</span>
                </span>
                <span className="fold" data-on={on === i}>
                  <span><span className="mt-2 block w-fit rounded-md bg-white px-4 py-2.5 text-[18px] font-medium leading-snug">{p.text}</span></span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      </div>
      <div className="mt-0 h-3 bg-plum" />
    </section>
  );
}
