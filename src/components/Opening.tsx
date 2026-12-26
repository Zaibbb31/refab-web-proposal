"use client";

import Image from "next/image";
import { useMemo, useState } from "react";
import { word } from "@/lib/formations";
import { DATE, STUDIO } from "@/content";
import { Stage } from "./Pile";

export function Opening() {
  const [text, setText] = useState("REFAB");
  const shown = text.trim().toUpperCase() || "REFAB";
  const form = useMemo(() => word(shown, ["green", "slate", "brown", "yellow", "green"]), [shown]);

  return (
    <header className="flex min-h-svh flex-col bg-cotton text-ink">
      <div className="over wrap flex flex-col items-start gap-x-4 gap-y-1 pt-5 sm:flex-row sm:items-center sm:pt-6 text-[15px] font-semibold">
        <Image src="/refab/logo.webp" alt="ReFab Materials" width={630} height={191} className="h-9 w-auto" priority />
        <span>
          by <a className="link" href={STUDIO.site}>{STUDIO.name}</a>
        </span>
      </div>

      <Stage form={form} className="mx-auto my-6 min-h-[330px] w-[94%] md:min-h-[230px] max-w-[1700px] flex-1 grabbable" />

      <div className="over wrap grid items-end gap-x-16 gap-y-8 pb-10 md:grid-cols-[1.5fr_1fr] md:pb-14">
        <div>
          <h1 className="h2 max-w-[13em]">A website for walls made of waste fabric.</h1>
          <p className="body mt-5">
            A proposal for ReFab Materials, {DATE}. The letters are fabric scraps, dyed from photos of your
            own panels. <span className="pointer-coarse:hidden">Hold the mouse down to grab a fistful, then throw it.</span>
            <span className="hidden pointer-coarse:inline">Tap them.</span>
          </p>
        </div>
        <label className="block">
          <span className="text-[15px] font-semibold">Or make it spell something else</span>
          <input
            value={text}
            onChange={(e) => setText(e.target.value.slice(0, 9))}
            onFocus={(e) => e.target.select()}
            maxLength={9}
            spellCheck={false}
            autoComplete="off"
            className="stitch-b mt-1 w-full bg-transparent py-2 text-3xl font-extrabold uppercase outline-none"
          />
        </label>
      </div>
    </header>
  );
}
