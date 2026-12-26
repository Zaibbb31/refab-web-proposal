"use client";

import { useMemo, useState } from "react";
import { sign, type Sign } from "@/lib/formations";
import { Stage } from "./Pile";

const STOPS: { id: Sign; name: string; text: string }[] = [
  { id: "home", name: "Front door", text: "The question from your brochure cover, next to a finished wall. This is where visitors say who they are." },
  { id: "material", name: "The material", text: "Real prototypes up close, the spec sheet, and how waste becomes a panel." },
  { id: "wall", name: "Build a wall", text: "The tool you just used, with your confirmed panel sizes and colours." },
  { id: "rooms", name: "Where it goes", text: "Homes, offices, lobbies and sales galleries. Marked as visualisations until the real ones exist." },
  { id: "pilot", name: "The pilot", text: "Wall size, lead time, how long it stays up, and what you ask for in return." },
  { id: "company", name: "The company", text: "The patent filing, the testing plan and your three supporters, in the order an investor asks about them." },
  { id: "contact", name: "Say hello", text: "A ready-written WhatsApp message for each kind of visitor, so you know who’s talking." },
];

export function Stops() {
  const [on, setOn] = useState<Sign>("home");
  const form = useMemo(() => sign(on), [on]);
  return (
    <section className="pinked bg-cotton py-24 text-ink md:py-32">
      <div className="wrap grid gap-x-16 gap-y-8 lg:grid-cols-[1.25fr_1fr]">
        <div className="over order-2 lg:order-1">
          <h2 className="h2 mb-10">What’s on the page</h2>
          <ul>
            {STOPS.map((s) => (
              <li key={s.id}>
                <button
                  data-on={on === s.id}
                  aria-expanded={on === s.id}
                  onPointerEnter={(e) => e.pointerType === "mouse" && setOn(s.id)}
                  onFocus={() => setOn(s.id)}
                  onClick={() => setOn(s.id)}
                  className="stop block w-full text-left"
                >
                  {s.name}
                </button>
                <div className="fold lg:hidden" data-on={on === s.id}>
                  <p className="body overflow-hidden">{s.text}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
        <div className="order-1 lg:order-2">
          <Stage form={form} className="mx-auto aspect-square w-full max-w-[220px] lg:max-w-[440px]" />
          <p className="over body mx-auto mt-8 hidden min-h-[5em] max-w-[440px] lg:block" aria-hidden>
            {STOPS.find((s) => s.id === on)!.text}
          </p>
        </div>
      </div>
    </section>
  );
}
