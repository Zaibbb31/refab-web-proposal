"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { sign, type Sign } from "@/lib/formations";
import { Stage } from "./Pile";

const PARTS: { sign: Sign; name: string; text: string }[] = [
  { sign: "home", name: "Home", text: "The question on your cover, and a finished wall beside it." },
  { sign: "material", name: "The material", text: "Real prototypes, the specification and how waste becomes a panel." },
  { sign: "wall", name: "Design a wall", text: "Visitors build their own wall and send it to you." },
  { sign: "rooms", name: "Where it goes", text: "Homes, offices, lobbies and sales galleries." },
  { sign: "pilot", name: "The pilot", text: "Wall size, lead time, hosting period and what you ask in return." },
  { sign: "company", name: "Company and investors", text: "What is done, what comes next and who supports you." },
  { sign: "contact", name: "Contact", text: "A ready message for each type of visitor, so your team knows who is writing." },
];

/** The scraps draw a picture of whichever part is being read or pointed at. */
export function Plan() {
  const [on, setOn] = useState(0);
  const list = useRef<HTMLOListElement>(null);
  const form = useMemo(() => sign(PARTS[on].sign), [on]);

  useEffect(() => {
    // whichever row crosses the middle of the screen
    const io = new IntersectionObserver((seen) => {
      for (const e of seen) if (e.isIntersecting) setOn(Number((e.target as HTMLElement).dataset.i));
    }, { rootMargin: "-50% 0px -49% 0px" });
    for (const row of list.current!.children) io.observe(row);
    return () => io.disconnect();
  }, []);

  return (
    <section className="overflow-x-clip bg-navy py-24 text-white md:py-32">
      <div className="over wrap grid items-end gap-x-16 gap-y-6 md:grid-cols-[1.25fr_1fr]">
        <h2 className="loud lg text-gold"><span className="block">One page.</span> <span className="block">One action: message us.</span></h2>
        <p className="body">Architects, design studios and developers scroll once, then start a WhatsApp chat about a wall.</p>
      </div>
      <div className="wrap mt-16 grid grid-cols-[1fr_104px] items-start gap-x-6 md:grid-cols-[1.25fr_1fr] md:gap-x-16">
        <ol ref={list} className="over">
          {PARTS.map((p, i) => (
            <li
              key={p.sign} data-i={i} onPointerEnter={() => setOn(i)}
              className={"grid gap-x-8 border-t-3 py-6 transition-colors md:grid-cols-[3.5rem_1fr] " + (on === i ? "border-gold text-gold" : "border-white/25")}
            >
              <span className="loud md tabular-nums">{String(i).padStart(2, "0")}</span>
              <div>
                <h3 className="loud md">{p.name}</h3>
                <p className="mt-2 max-w-[34em] text-white">{p.text}</p>
              </div>
            </li>
          ))}
        </ol>
        <div className="sticky top-[calc(50svh-52px)] md:top-[calc(50svh-190px)]" aria-hidden>
          <Stage form={form} className="h-[104px] w-full md:h-[380px]" />
        </div>
      </div>
    </section>
  );
}
