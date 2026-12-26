"use client";

import { useEffect, useState } from "react";

/** Shortcuts for whoever only wants the number. Steps aside while reading down. */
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
  return (
    <nav
      aria-label="Jump to"
      className={
        "fixed right-4 top-4 z-20 flex bg-ink text-[16px] font-bold text-cotton outline-2 outline-cotton transition-transform duration-300 focus-within:translate-y-0 md:right-8 " +
        (away ? "-translate-y-20" : "")
      }
    >
      <a className="px-4 py-2.5 hover:text-marigold" href="#price">Price</a>
      <a className="px-4 py-2.5 hover:text-marigold" href="#reply">Reply</a>
    </nav>
  );
}
