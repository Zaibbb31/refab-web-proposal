"use client";

import Image from "next/image";
import { useState } from "react";
import { DATE, STUDIO } from "@/content";
import { garment, patch } from "@/lib/garments";
import { Peg, useChoices, useHang } from "./Pile";

export function Shirt() {
  const { pieces, setPieces } = useChoices();
  const [round, setRound] = useState(0);
  const [pegs, setPegs] = useState<{ x: number; y: number }[]>([]);
  const { el, id, engine } = useHang((W, H, font) => {
    const phone = W < 760;
    const h = Math.min(H * (phone ? 0.4 : 0.8), phone ? 430 : Math.min(780, W * 0.56));
    const w = Math.min(h * 1.04, W * (phone ? 0.94 : 0.52));
    return {
      mode: "cut",
      w, h,
      x: phone ? (W - w) / 2 : W * 0.95 - w,
      y: phone ? 100 : 74,
      cell: Math.max(9, w / 52),
      pins: [0.27, 0.73],
      floor: H - 26,
      onPins: setPegs,
      onChange: setPieces,
      paint(c, a, b) {
        garment(c, "shirt", "green", a, b);
        patch(c, ["Cut", "me up"], a * 0.5, b * 0.56, a * 0.125, font);
        // a line to follow, like a coupon
        c.strokeStyle = "#fff"; c.lineWidth = a * 0.007; c.setLineDash([a * 0.022, a * 0.016]);
        c.beginPath(); c.moveTo(a * 0.24, b * 0.8); c.lineTo(a * 0.77, b * 0.76); c.stroke();
        c.setLineDash([]);
      },
    };
  }, round);

  return (
    <header className="relative bg-sky">
      <div ref={el} className="snip relative h-svh min-h-[640px] select-none">
        <div className="rope" style={{ top: pegs[0]?.y ?? 100 }} />
        {pegs.map((p, i) => <Peg key={i} {...p} />)}
        <div className="wrap pointer-events-none absolute inset-0 z-[2] flex flex-col justify-between pb-10 pt-5 md:pt-6">
          <div className="flex gap-x-3 gap-y-1 font-semibold max-md:flex-col max-md:items-start md:items-center">
            <Image src="/refab/logo.webp" alt="ReFab Materials" width={630} height={191} className="h-9 w-auto rounded-md bg-white p-1.5" priority />
            <span className="small">
              Proposal by <a className="link pointer-events-auto" href={STUDIO.site}>{STUDIO.name}</a>
            </span>
          </div>
          <div className="md:max-w-[46%]">
            <h1 className="loud xl">This shirt wants to be a wall</h1>
            <p className="body mt-5 max-w-[25em]">
              ReFab presses waste fabric into wall panels. This is our proposal for its website, {DATE}. Start by cutting up
              the shirt.
            </p>
            <p className="pointer-events-auto top mt-6 flex min-h-[54px] w-fit flex-wrap items-center gap-x-5 gap-y-2" aria-live="polite">
              {pieces > 1 ? (
                <>
                  <span className="loud md">{pieces} pieces</span>
                  <button className="btn bg-plum text-white" onClick={() => { setPieces(1); setRound((r) => r + 1); }}>
                    Hang up a new one
                  </button>
                </>
              ) : (
                <button
                  className="btn bg-plum text-white"
                  onClick={() => {
                    engine?.slice(id, [-0.1, 0.45], [1.1, 0.62]);
                    engine?.slice(id, [0.36, 0.5], [0.42, 1.1]);
                    engine?.slice(id, [0.7, 0.5], [0.62, 1.1]);
                  }}
                >
                  Cut it for me
                </button>
              )}
            </p>
          </div>
        </div>
      </div>
    </header>
  );
}
