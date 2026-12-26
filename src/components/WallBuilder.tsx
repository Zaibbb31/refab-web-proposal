"use client";

import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { block, COLOURS, COLOUR_NAME, idx, type Colour } from "@/lib/formations";
import { PANEL } from "@/content";
import { Stage, Swatch, useChoices, usePile } from "./Pile";

const COLS = 12;
const ROWS = 11;
type Pattern = "Checker" | "Bands" | "Diagonal" | "Plain";
const PATTERNS: Pattern[] = ["Checker", "Bands", "Diagonal", "Plain"];

function lay(p: Pattern, a: Colour, b: Colour): Colour[] {
  return Array.from({ length: COLS * ROWS }, (_, i) => {
    const r = Math.floor(i / COLS);
    const c = i % COLS;
    if (p === "Checker") return (r + c) % 2 ? b : a;
    if (p === "Bands") return Math.floor(r / 2) % 2 ? b : a;
    if (p === "Diagonal") return (r + c) % 4 < 2 ? a : b;
    return a;
  });
}

export function WallBuilder() {
  const engine = usePile();
  const { setWall } = useChoices();
  const [cells, setCells] = useState<Colour[]>(() => lay("Diagonal", "green", "cream"));
  const [brush, setBrush] = useState<Colour>("yellow");
  const [area, setArea] = useState(100);
  const [offset, setOffset] = useState(false);
  const [up, setUp] = useState(false);
  const [cursor, setCursor] = useState(0);
  const grid = useRef<HTMLDivElement>(null);
  const painting = useRef(false);

  // The pile lands as the wall it was dealt, then hands over to real panels.
  const form = useMemo(() => block([0, 0, 0, 1, 1, 1], { flat: true, fade: true }), []);
  useEffect(() => {
    const el = grid.current;
    if (!el) return;
    let t = 0;
    const io = new IntersectionObserver(
      ([e]) => {
        clearTimeout(t);
        if (e.isIntersecting) t = window.setTimeout(() => setUp(true), engine ? 850 : 0);
      },
      { rootMargin: "-38% 0px -38% 0px" },
    );
    // stays up until the whole wall has left the screen
    const gone = new IntersectionObserver(([e]) => !e.isIntersecting && setUp(false));
    io.observe(el);
    gone.observe(el);
    return () => {
      io.disconnect();
      gone.disconnect();
      clearTimeout(t);
    };
  }, [engine]);

  const paint = (i: number) => {
    if (i < 0 || i >= cells.length) return;
    setCells((c) => (c[i] === brush ? c : c.map((v, k) => (k === i ? brush : v))));
  };
  const under = (e: PointerEvent) => {
    const el = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>("[data-cell]");
    if (el) paint(Number(el.dataset.cell));
  };
  const keys = (e: KeyboardEvent) => {
    const step = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: COLS, ArrowUp: -COLS }[e.key];
    if (step) {
      e.preventDefault();
      setCursor((c) => Math.max(0, Math.min(cells.length - 1, c + step)));
    } else if (e.key === " " || e.key === "Enter") {
      e.preventDefault();
      paint(cursor);
    }
  };

  const mix = COLOURS.map((c) => ({ c, share: cells.filter((v) => v === c).length / cells.length }))
    .filter((m) => m.share > 0)
    .sort((a, b) => b.share - a.share);
  const words = mix.map((m) => `${Math.max(1, Math.round(m.share * 100))}% ${COLOUR_NAME[m.c]}`).join(", ");
  const panels = Math.ceil((area * 0.092903) / PANEL.area);
  const message = `Hi ReFab, I laid a wall on your site: ${words}${offset ? ", staggered joints" : ""}, about ${area} sq ft. Can we talk about it?`;
  const [touched, setTouched] = useState(false);
  useEffect(() => {
    if (touched) setWall(`${words}, about ${area} sq ft`);
  }, [touched, words, area, setWall]);

  const second = mix.find((m) => m.c !== brush)?.c ?? "cream";

  return (
    <section className="pinked bg-ink py-24 text-cotton md:py-32">
      <div className="over wrap">
        <h2 className="h2 max-w-[14em]">Let them lay the wall themselves</h2>
        <p className="body mt-5">
          You don’t have finished rooms to photograph yet, so visitors can make their own. This one works. Pick a panel
          and drag it across the wall.
        </p>
      </div>

      <div className="over mt-12">
        <div className="mx-auto w-[94%] max-w-[1500px]">
          <Stage form={form} className="relative">
            <div
              ref={grid}
              data-solid
              role="application"
              tabIndex={0}
              aria-label={`Wall of ${cells.length} panels: ${words}. Arrow keys move, space lays a ${COLOUR_NAME[brush]} panel.`}
              onKeyDown={keys}
              onPointerDown={(e) => {
                painting.current = true;
                setTouched(true);
                under(e);
              }}
              onPointerMove={(e) => painting.current && under(e)}
              onPointerUp={() => (painting.current = false)}
              onPointerCancel={() => (painting.current = false)}
              onPointerLeave={() => (painting.current = false)}
              className={"group relative touch-pan-y select-none overflow-hidden transition-opacity duration-500 " + (up ? "opacity-100" : "opacity-0")}
            >
              {Array.from({ length: ROWS }, (_, r) => (
                <div
                  key={r}
                  className="grid gap-[2px] pb-[2px] transition-transform duration-500"
                  style={{
                    gridTemplateColumns: `repeat(${COLS}, 1fr)`,
                    transform: offset && r % 2 ? `translateX(${50 / COLS}%)` : "none",
                  }}
                >
                  {cells.slice(r * COLS, r * COLS + COLS).map((c, k) => {
                    const i = r * COLS + k;
                    return (
                      <span
                        key={i}
                        data-cell={i}
                        className={"relative block aspect-[2/1] cursor-crosshair " + (i === cursor ? "group-focus-visible:z-10 group-focus-visible:outline-3 group-focus-visible:outline-white" : "")}
                      >
                        <span key={c} className="lay absolute inset-0">
                          <Swatch colour={c} at={i + 3} className="h-full w-full" />
                        </span>
                        {offset && r % 2 === 1 && k === 0 && (
                          <span className="absolute inset-y-0 right-full mr-[2px] w-full">
                            <Swatch colour={c} at={i + 9} className="h-full w-full" />
                          </span>
                        )}
                      </span>
                    );
                  })}
                </div>
              ))}
            </div>
          </Stage>
          <p className="mt-3 text-[15px]">Drawn to scale: 2.4 metres wide, 1.1 metres high.</p>
        </div>

        <div className="wrap mt-10 grid items-start gap-x-14 gap-y-8 md:grid-cols-3">
          <fieldset>
            <legend className="mb-2 font-bold">Panel in your hand</legend>
            <div className="flex gap-2">
              {COLOURS.map((c) => (
                <button
                  key={c}
                  aria-label={COLOUR_NAME[c]}
                  aria-pressed={brush === c}
                  onClick={() => setBrush(c)}
                  className="h-[72px] flex-1 origin-bottom overflow-hidden transition-transform duration-300 aria-pressed:-translate-y-3 aria-pressed:outline-3 aria-pressed:outline-cotton"
                >
                  <Swatch colour={c} at={idx(c)} className="h-full w-full" />
                </button>
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend className="mb-2 font-bold">Start from a pattern</legend>
            <div className="grid grid-cols-2 gap-2">
              {PATTERNS.map((p) => (
                <button
                  key={p}
                  className="border-2 border-cotton/45 py-2.5 font-semibold hover:border-cotton hover:bg-cotton hover:text-ink"
                  onClick={() => {
                    setTouched(true);
                    setCells(lay(p, brush, second));
                  }}
                >
                  {p}
                </button>
              ))}
            </div>
            <label className="mt-4 flex cursor-pointer items-center gap-3">
              <input type="checkbox" className="tick" checked={offset} onChange={(e) => setOffset(e.target.checked)} />
              Stagger the joints
            </label>
          </fieldset>
          <div>
            <label htmlFor="area" className="flex justify-between font-bold">
              Wall size <span>{area} sq ft</span>
            </label>
            <input
              id="area" type="range" min={50} max={1000} step={10} value={area}
              onChange={(e) => {
                setTouched(true);
                setArea(Number(e.target.value));
              }}
              className="thread mt-3 w-full"
            />
          </div>
        </div>
      </div>

      <div className="over wrap mt-12 grid items-start gap-10 md:grid-cols-[auto_auto_1fr] md:gap-16">
        <p>
          <span className="figure">{panels.toLocaleString("en-IN")}</span>panels
        </p>
        <p>
          <span className="figure">{Math.round(panels * PANEL.waste).toLocaleString("en-IN")} kg</span>of waste fabric used
        </p>
        <div className="md:max-w-[480px] md:justify-self-end">
          <p className="mb-2 text-[15px]">Your team gets this on WhatsApp:</p>
          <p aria-live="polite" className="bg-[#d8f5c4] px-5 py-4 text-[17px] leading-snug text-ink">{message}</p>
        </div>
      </div>
      <p className="over wrap mt-8 text-[15px] text-cotton/80">
        Estimates from your standard panel figures, before joints and cutting waste.
      </p>
    </section>
  );
}
