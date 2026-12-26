"use client";

import { useEffect, useMemo, useRef, type ReactNode } from "react";
import { DATE, NEEDS, PRICE, rupees } from "@/content";
import { word } from "@/lib/formations";
import { Stage, useChoices } from "./Pile";

function Term({ name, children }: { name: string; children: ReactNode }) {
  return (
    <div className="border-t-3 border-plum py-4 sm:grid sm:grid-cols-[9.5em_1fr] sm:gap-6">
      <dt className="text-[19px] font-bold leading-snug">{name}</dt>
      <dd>{children}</dd>
    </div>
  );
}

const KEY = "refab-ready";

export function Price() {
  const { mixer, setMixer, ready, setReady } = useChoices();
  const total = PRICE.base + (mixer ? PRICE.mixer : 0);
  const label = useRef<HTMLDivElement>(null);
  const digits = total.toLocaleString("en-IN");
  const form = useMemo(() => word(digits, ["green", "yellow", "brown", "slate", "cream"]), [digits]);

  useEffect(() => {
    try {
      const v = JSON.parse(localStorage.getItem(KEY) ?? "[]");
      if (Array.isArray(v)) setReady(v.filter((n) => Number.isInteger(n) && n >= 0 && n < NEEDS.length));
    } catch {}
  }, [setReady]);
  const tick = (i: number) => {
    const v = ready.includes(i) ? ready.filter((n) => n !== i) : [...ready, i];
    setReady(v);
    try { localStorage.setItem(KEY, JSON.stringify(v)); } catch {}
  };

  return (
    <section id="price" className="overflow-x-clip bg-white py-24 md:py-32">
      <div className="over wrap">
        <h2 className="loud lg max-w-[14em]" aria-live="polite">
          {mixer ? "The whole laundry" : "Everything but the shredder"} costs {rupees(total)}
        </h2>
      </div>
      <Stage form={form} className="mx-auto my-10 h-[clamp(120px,24vw,400px)] w-[94%] max-w-[1500px]" />
      <div className="over wrap">
        <label className="mx-auto flex w-fit cursor-pointer items-center gap-4 rounded-full bg-tomato py-3 pl-5 pr-8 text-[20px] font-bold">
          <input type="checkbox" className="tick" checked={mixer} onChange={(e) => setMixer(e.target.checked)} />
          <span>Add the shredder for {rupees(PRICE.mixer)} and a fifth week</span>
        </label>
      </div>

      <div className="over wrap mt-24 grid items-start gap-x-20 gap-y-16 lg:grid-cols-[1.25fr_1fr]">
        <div
          ref={label}
          data-solid
          className="care px-6 pb-4 pt-8 md:px-10"
          onPointerMove={(e) => {
            if (e.pointerType === "mouse" && label.current) label.current.style.transform = `rotate(${Math.max(-2.5, Math.min(2.5, -e.movementX * 0.25))}deg)`;
          }}
          onPointerLeave={() => label.current && (label.current.style.transform = "")}
        >
          <h3 className="loud md">Read the label</h3>
          <dl className="mt-6">
            <Term name="Made of">
              The site for phone and laptop, all the writing, the curtain and the wall tool. Also your WhatsApp greeting, away
              message and saved replies.{mixer && <b> Plus the shredder.</b>}
            </Term>
            <Term name="Search and numbers">Search engine setup, Google Analytics, and a count of who taps WhatsApp and where on the page they did it.</Term>
            <Term name="Paying">Half to start and half before it goes live. The price is fixed. GST is added if it applies.</Term>
            <Term name="Bought separately">The domain, the hosting and any mailboxes such as hello@. You pay the provider and everything stays in ReFab’s name. We’ll help you choose.</Term>
            <Term name="Not included">Photography, video, a new logo or an online shop. We quote anything extra before we start on it.</Term>
            <Term name="Best before">{PRICE.validDays} days from {DATE}.</Term>
          </dl>
        </div>
        <div>
          <h3 className="loud md">Check your pockets</h3>
          <p className="body mt-3" role="status">
            {ready.length === NEEDS.length ? "That’s everything. We can start." : `We need these to begin. You’ve found ${ready.length} of ${NEEDS.length}, and this browser remembers your ticks.`}
          </p>
          <ul className="mt-5">
            {NEEDS.map((n, i) => (
              <li key={n}>
                <label className="flex cursor-pointer items-center gap-4 py-2 text-[20px] font-medium leading-snug">
                  <input type="checkbox" className="tick" checked={ready.includes(i)} onChange={() => tick(i)} />
                  <span className="sewn" data-on={ready.includes(i)}>{n}</span>
                </label>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
