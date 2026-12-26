"use client";

import { useMemo, useRef, type PointerEvent, type ReactNode } from "react";
import { heap } from "@/lib/formations";
import { Stage } from "./Pile";

function Label({ className, tilt, title, children }: { className: string; tilt: number; title: string; children: ReactNode }) {
  const pos = useRef({ x: 0, y: 0, px: 0, py: 0, on: false });
  const paint = (el: HTMLElement, lift: number) => {
    const p = pos.current;
    el.style.transform = `translate(${p.x}px, ${p.y}px) rotate(${tilt + lift}deg)`;
  };
  const down = (e: PointerEvent<HTMLElement>) => {
    if (e.pointerType === "touch") return;
    const p = pos.current;
    Object.assign(p, { px: e.clientX, py: e.clientY, on: true });
    e.currentTarget.setPointerCapture(e.pointerId);
    e.currentTarget.style.zIndex = String(Date.now() % 1e8);
  };
  const move = (e: PointerEvent<HTMLElement>) => {
    const p = pos.current;
    if (!p.on) return;
    p.x += e.clientX - p.px;
    p.y += e.clientY - p.py;
    paint(e.currentTarget, Math.max(-9, Math.min(9, (e.clientX - p.px) * 0.7)));
    p.px = e.clientX;
    p.py = e.clientY;
  };
  const up = (e: PointerEvent<HTMLElement>) => {
    pos.current.on = false;
    paint(e.currentTarget, 0);
  };
  return (
    <li
      data-solid
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={up}
      style={{ transform: `rotate(${tilt}deg)` }}
      className={"woven select-none md:absolute md:w-[300px] md:cursor-grab md:active:cursor-grabbing " + className}
    >
      <h3 className="text-[21px] font-extrabold leading-tight">{title}</h3>
      <p className="mt-1.5 text-[16px] leading-snug">{children}</p>
    </li>
  );
}

export function Heap() {
  const form = useMemo(() => heap(), []);
  return (
    <section className="pinked overflow-x-clip bg-forest text-cotton">
      <div className="over wrap pt-28 md:pt-40">
        <h2 className="huge">Architects can only find you if they already know you</h2>
        <div className="body mt-8 space-y-4 md:ml-auto md:mt-12 md:w-[46%]">
          <p>
            India generates about 70.7 lakh tonnes of textile waste a year, and ReFab puts some of it on walls. To read
            about that, someone has to be sent your brochure.
          </p>
          <p>We read it, all five pages. These are the four problems we’d fix.<span className="pointer-coarse:hidden"> You can move them about.</span></p>
        </div>
      </div>
      <Stage form={form} className="grabbable relative mt-10 h-[1000px] w-full md:h-[720px]">
        <ul className="over wrap relative grid gap-5 md:block md:h-full">
          <Label className="md:left-[4%] md:top-[6%]" tilt={-4} title="No web address">
            Instagram, a phone number and a Gmail. Nowhere to look you up.
          </Label>
          <Label className="md:left-[33%] md:top-[30%]" tilt={3} title="It only travels by hand">
            Someone searching for wall finishes will never bump into a PDF in your outbox.
          </Label>
          <Label className="md:left-[60%] md:top-[2%]" tilt={-2} title="No way to try it on">
            Layouts on one page, colours on another. Nobody can put the two together.
          </Label>
          <Label className="md:left-[71%] md:top-[44%]" tilt={5} title="Investors have to dig">
            The stage, the patent filing and the testing plan are scattered around.
          </Label>
        </ul>
      </Stage>
    </section>
  );
}
