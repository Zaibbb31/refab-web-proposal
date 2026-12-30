"use client";

import Image from "next/image";
import { DATE } from "@/content";
import { bricks } from "@/lib/formations";
import { Stage } from "./Pile";

const WALL = bricks(["green", "cream", "slate"]);

export function Hero() {
  return (
    <header className="relative bg-gold">
      <div className="wrap flex min-h-svh flex-col pb-10 pt-5 md:pt-6">
        <div className="over flex gap-x-3 gap-y-1 font-semibold max-md:flex-col max-md:items-start md:items-center">
          <Image src="/refab/logo.webp" alt="ReFab Materials" width={630} height={191} className="h-9 w-auto rounded-md bg-white p-1.5" priority />
          <span className="small">Website proposal</span>
        </div>
        <div className="grid flex-1 items-center gap-x-16 gap-y-10 pt-10 md:grid-cols-[1fr_1.1fr]">
          <div className="over">
            <h1 className="loud xl">Waste fabric wants to be a wall</h1>
            <p className="body mt-5 max-w-[25em]">
              ReFab presses waste fabric into wall panels. This is our proposal for its website, {DATE}. Go on, knock the wall
              about. It puts itself back.
            </p>
          </div>
          <Stage form={WALL} className="h-[38svh] min-h-[260px] w-full md:h-[66svh]" />
        </div>
      </div>
    </header>
  );
}
