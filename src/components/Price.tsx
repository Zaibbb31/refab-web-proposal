"use client";

import { useEffect, useMemo, useRef, type ReactNode } from "react";
import { word } from "@/lib/formations";
import { DATE, NEEDS, PRICE, rupees } from "@/content";
import { Stage, useChoices } from "./Pile";

function Term({ name, children }: { name: string; children: ReactNode }) {
  return (
    <div className="mt-6">
      <dt className="text-[20px] font-extrabold leading-tight">{name}</dt>
      <dd className="mt-1 text-[17px] leading-normal">{children}</dd>
    </div>
  );
}

const KEY = "refab-ready";

export function Price() {
  const { mixer, setMixer, ready, setReady } = useChoices();
  const total = PRICE.base + (mixer ? PRICE.mixer : 0);
  const tag = useRef<HTMLDivElement>(null);
  const digits = total.toLocaleString("en-IN");
  const form = useMemo(() => word(digits, ["cream", "slate", "cream", "brown"]), [digits]);

  useEffect(() => {
    try {
      const v = JSON.parse(localStorage.getItem(KEY) ?? "[]");
      if (Array.isArray(v)) setReady(v.filter((n) => Number.isInteger(n) && n >= 0 && n < NEEDS.length));
    } catch {}
  }, [setReady]);
  const tick = (i: number) => {
    const v = ready.includes(i) ? ready.filter((n) => n !== i) : [...ready, i];
    setReady(v);
    try {
      localStorage.setItem(KEY, JSON.stringify(v));
    } catch {}
  };

  return (
    <section id="price" className="pinked bg-leaf py-24 text-ink md:py-32">
      <div className="over wrap grid items-end gap-x-16 gap-y-8 md:grid-cols-[1.5fr_1fr]">
        <h2 className="h2" aria-live="polite">
          {rupees(total)} for {mixer ? "everything you just tried" : "everything except the press"}
        </h2>
        <label className="flex cursor-pointer items-center gap-4 bg-ink px-5 py-4 text-[18px] font-bold text-cotton">
          <input type="checkbox" className="tick" checked={mixer} onChange={(e) => setMixer(e.target.checked)} />
          <span>
            Add the press for {rupees(PRICE.mixer)}
            <span className="block text-[16px] font-normal">Takes a fifth week</span>
          </span>
        </label>
      </div>

      <Stage form={form} className="mx-auto my-10 h-[clamp(130px,25vw,400px)] w-[94%] max-w-[1500px]" />

      <div className="over wrap grid items-start gap-x-20 gap-y-16 md:grid-cols-[minmax(0,520px)_1fr]">
        <div
          ref={tag}
          data-solid
          className="tag woven"
          onPointerMove={(e) => {
            if (e.pointerType === "mouse" && tag.current)
              tag.current.style.transform = `rotate(${Math.max(-3.5, Math.min(3.5, -e.movementX * 0.35))}deg)`;
          }}
          onPointerLeave={() => tag.current && (tag.current.style.transform = "")}
        >
          <p className="text-[34px] font-extrabold leading-none tracking-[-0.03em]">Size: one page</p>
          <p className="mt-2 text-[17px]">Made to measure by DesignnCode in {mixer ? "five" : "four"} weeks</p>
          <dl>
            <Term name="Contents">
              The site for phone and laptop, all the writing, the two openings and the wall tool. Also your WhatsApp
              greeting, away message and saved replies.
              <span className="fold" data-on={mixer}>
                <span className="block overflow-hidden font-bold">Plus the press.</span>
              </span>
            </Term>
            <Term name="Search and numbers">
              Search engine setup, Google Analytics, and a count of who taps WhatsApp and where on the page they did it.
            </Term>
            <Term name="Paying">
              Half to start and half before it goes live. The price is fixed. GST is added if it applies.
            </Term>
            <Term name="Bought separately">
              The domain, the hosting and any mailboxes such as hello@. You pay the provider and everything stays in
              ReFab’s name. We’ll help you choose.
            </Term>
            <Term name="Not included">
              Photography, video, a new logo or an online shop. We quote anything extra before we start on it.
            </Term>
            <Term name="Best before">{PRICE.validDays} days from {DATE}.</Term>
          </dl>
        </div>

        <div className="md:pt-10">
          <h3 className="text-[clamp(1.8rem,3vw,2.6rem)] font-extrabold leading-[1.05] tracking-[-0.02em]">What we need from you</h3>
          <p className="body mt-3" role="status">
            {ready.length === NEEDS.length
              ? "That’s everything. We can start."
              : `${ready.length} of ${NEEDS.length} found so far. Your ticks are saved in this browser.`}
          </p>
          <ul className="mt-6">
          {NEEDS.map((n, i) => (
            <li key={n}>
              <label className="flex cursor-pointer items-center gap-4 py-2.5 text-[19px] font-semibold">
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
