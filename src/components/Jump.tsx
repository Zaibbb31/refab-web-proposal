"use client";

import { useEffect, useState } from "react";

/** For whoever only wants the number. On phones it steps aside while reading down. */
export function Jump() {
  const [away, setAway] = useState(false);
  useEffect(() => {
    let last = scrollY;
    const on = () => {
      if (Math.abs(scrollY - last) < 6) return;
      setAway(scrollY > last && scrollY > 80);
      last = scrollY;
    };
    addEventListener("scroll", on, { passive: true });
    return () => removeEventListener("scroll", on);
  }, []);
  const item = "rounded-full px-4 pb-1 pt-1.5 hover:bg-gold hover:text-navy";
  return (
    <nav
      aria-label="Jump to"
      className={
        "fixed right-4 top-4 z-20 flex gap-1 rounded-full bg-navy p-1 text-[12.75px] font-bold text-white outline-2 outline-gold transition-transform duration-300 focus-within:translate-y-0 md:right-8 md:top-6 " +
        (away ? "max-md:-translate-y-24" : "")
      }
    >
      <a className={item} href="#price">Price</a>
      <a className={item} href="#reply">Say yes</a>
    </nav>
  );
}
