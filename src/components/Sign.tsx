"use client";

import { useMemo, useRef, useState, type PointerEvent } from "react";
import { strokes, word, type Stroke } from "@/lib/formations";
import { NEEDS, PRICE, rupees, STUDIO } from "@/content";
import { Stage, useChoices, useCopy } from "./Pile";

export function Sign() {
  const { wall, ready } = useChoices();
  const { copied, copy } = useCopy();
  const [failed, setFailed] = useState(false);
  const [lines, setLines] = useState<Stroke[]>([]);
  const [name, setName] = useState("");
  const pad = useRef<HTMLDivElement>(null);
  const trace = useRef<SVGPathElement>(null);
  const pen = useRef<Stroke | null>(null);
  const typed = name.trim();
  const form = useMemo(() => {
    if (lines.length) return strokes(lines, ["yellow", "cream", "green", "brown"]);
    return word(typed || "Yes?", ["yellow", "cream", "green", "brown"]);
  }, [lines, typed]);

  const spot = (e: PointerEvent): [number, number] => {
    const b = pad.current!.getBoundingClientRect();
    return [(e.clientX - b.left) / b.width, (e.clientY - b.top) / b.width];
  };
  const ink = () => {
    const w = pad.current!.clientWidth;
    trace.current?.setAttribute("d", (pen.current ?? []).map(([x, y], i) => `${i ? "L" : "M"}${x * w} ${y * w}`).join(""));
  };
  const lift = () => {
    const s = pen.current;
    pen.current = null;
    ink();
    if (s && s.length > 2) setLines((l) => [...l, s]);
  };
  const left = NEEDS.length - ready.length;

  const reply = [
    `Hi, we’ve been through the ReFab proposal.`,
    `Let’s go with the website, ${rupees(PRICE.base)}.`,
    wall && `The wall we’d put up first: ${wall}.`,
    left ? `We still have ${left} ${left === 1 ? "thing" : "things"} to gather from your list.` : "Everything on your list is ready.",
    "When can we talk?",
    typed && `\n${typed}`,
  ].filter(Boolean).join("\n");

  return (
    <section id="reply" className="overflow-x-clip bg-navy pt-24 text-gold md:pt-32">
      <div className="over wrap grid gap-x-16 gap-y-10 md:grid-cols-[1.2fr_1fr]">
        <div>
          <h2 className="loud lg">Sew your name on it</h2>
          <p className="body mt-5">
            Write it in the big space below with the mouse or a finger. It isn’t the contract. We filled in the reply from
            what you did on this page, so check it and send it over.
          </p>
        </div>
        <div>
          <p className="whitespace-pre-line rounded-3xl rounded-br-none bg-white px-7 py-5 text-[14.25px] leading-relaxed text-navy select-text">{reply}</p>
          <div className="mt-4 flex flex-wrap gap-3">
            <button className="btn bg-gold text-navy" onClick={async () => setFailed(!(await copy(reply)))}>
              {copied ? "Copied" : "Copy the reply"}
            </button>
            {STUDIO.whatsapp && (
              <a className="btn bg-white text-navy" target="_blank" rel="noopener noreferrer" href={`https://wa.me/${STUDIO.whatsapp}?text=${encodeURIComponent(reply)}`}>
                Send on WhatsApp
              </a>
            )}
            <a className="btn border-3 border-gold" target="_blank" rel="noopener noreferrer" href={STUDIO.contact}>
              Send it to us
            </a>
          </div>
          <p role="status" className="mt-3 text-[12px]">
            {failed ? "Your browser blocked copying. Select the text above instead." : copied ? "Now paste it to us." : ""}
          </p>
        </div>
      </div>

      <div className="relative mx-auto mt-14 w-[92%] max-w-[1500px]">
        <Stage form={form} className="h-[clamp(230px,38vw,560px)] w-full" />
        <div
          ref={pad}
          data-solid
          data-pad
          className="over !absolute inset-0 cursor-crosshair touch-none select-none"
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            pen.current = [spot(e)];
          }}
          onPointerMove={(e) => {
            if (!pen.current) return;
            pen.current.push(spot(e));
            ink();
          }}
          onPointerUp={lift}
          onPointerCancel={lift}
        >
          <svg aria-hidden className="h-full w-full overflow-visible">
            <path ref={trace} fill="none" stroke="#E3BC78" strokeWidth="5" strokeDasharray="13 8" strokeLinejoin="round" />
          </svg>
        </div>
      </div>
      <div className="over wrap mt-5 flex flex-wrap items-end gap-x-8 gap-y-4">
        <label className="flex flex-wrap items-baseline gap-x-3 font-semibold">
          Or type it
          <input
            value={name}
            maxLength={12}
            autoComplete="off"
            onChange={(e) => {
              setName(e.target.value);
              setLines([]);
            }}
            className="loud w-56 border-b-3 border-gold bg-transparent py-1 text-[1.125rem] outline-none"
          />
        </label>
        {lines.length > 0 && (
          <button className="link py-1 font-semibold" onClick={() => setLines([])}>
            Unpick it
          </button>
        )}
      </div>

      <footer className="over wrap pb-10 pt-12 text-[12px] leading-relaxed text-gold/90">
        <p className="max-w-[60em]">
          Textile waste figure: Mapping of Textile Waste Value Chain in India, Ministry of Textiles, March 2026. Panel
          details come from ReFab’s brochure. The room picture is a visualisation. ReFab is at prototype stage and its
          testing isn’t finished.
        </p>
      </footer>
    </section>
  );
}
