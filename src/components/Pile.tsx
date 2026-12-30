"use client";

import {
  createContext, useCallback, useContext, useEffect, useId, useMemo, useRef, useState,
  type ReactNode,
} from "react";
import { ScrapEngine } from "@/lib/scrap-engine";
import { ClothEngine, type Spec } from "@/lib/cloth";
import { atlas } from "@/lib/prints";
import { setFamily, type Formation } from "@/lib/formations";

type Choices = {
  wall: string;
  setWall: (v: string) => void;
  ready: number[];
  setReady: (v: number[]) => void;
};

const Engine = createContext<ScrapEngine | null>(null);
const ClothContext = createContext<{ engine: ClothEngine; font: string } | null>(null);
const ChoicesContext = createContext<Choices | null>(null);

export const usePile = () => useContext(Engine);
export const useCloth = () => useContext(ClothContext);
export const useChoices = () => useContext(ChoicesContext)!;

export function PileProvider({ children }: { children: ReactNode }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [engine, setEngine] = useState<ScrapEngine | null>(null);
  const [wall, setWall] = useState("");
  const [ready, setReady] = useState<number[]>([]);
  const sheet = useRef<HTMLCanvasElement>(null);
  const [cloth, setCloth] = useState<{ engine: ClothEngine; font: string } | null>(null);
  /** No WebGL2 on this phone, or it was taken away: start again on plain 2D canvases. */
  const [plain, setPlain] = useState(false);

  useEffect(() => {
    let dead = false;
    let made: ScrapEngine | null = null;
    let cloths: ClothEngine | null = null;
    const css = getComputedStyle(document.documentElement);
    const fam = css.getPropertyValue("--font-inter");
    const giveUp = () => { if (!dead) setPlain(true); };
    // a slow or missing font shouldn't keep the page empty
    const font = document.fonts.load(`600 100px ${fam}`).catch(() => {});
    Promise.race([font, new Promise((r) => setTimeout(r, 3000))])
      .then(() => {
        if (dead || !canvas.current) return;
        setFamily(fam);
        cloths = new ClothEngine(sheet.current!, plain, giveUp);
        setCloth({ engine: cloths, font: fam });
        try {
          made = new ScrapEngine(canvas.current, atlas(), plain, giveUp);
          setEngine(made);
        } catch (e) {
          console.warn("Scraps without WebGL:", e);
          giveUp();
        }
      })
      .catch((e) => { console.warn("Cloth without WebGL:", e); giveUp(); });
    return () => {
      dead = true;
      made?.destroy();
      cloths?.destroy();
    };
  }, [plain]);

  const choices = useMemo(
    () => ({ wall, setWall, ready, setReady }),
    [wall, ready],
  );

  return (
    <Engine value={engine}>
      <ClothContext value={cloth}>
      <ChoicesContext value={choices}>
        <canvas key={`scraps-${plain}`} ref={canvas} aria-hidden className="pointer-events-none fixed inset-0 z-[1] h-full w-full" />
        <canvas key={`cloth-${plain}`} ref={sheet} aria-hidden className="pointer-events-none fixed inset-0 z-[3] h-full w-full" />
        {children}
      </ChoicesContext>
      </ClothContext>
    </Engine>
  );
}

/** A place on the page where the pile can settle. */
export function Stage({
  form, className = "", children,
}: { form: Formation; className?: string; children?: ReactNode }) {
  const id = useId();
  const el = useRef<HTMLDivElement>(null);
  const engine = usePile();
  useEffect(() => {
    if (engine && el.current) engine.set(id, el.current, form);
  }, [engine, form, id]);
  useEffect(() => () => engine?.drop(id), [engine, id]);
  return (
    <div ref={el} className={className}>
      {children}
    </div>
  );
}

/** Hang a cloth over an element. It is cut again whenever the element changes size. */
export function useHang(make: (w: number, h: number, font: string) => Spec, key: unknown = 0) {
  const id = useId();
  const el = useRef<HTMLDivElement>(null);
  const cloth = useCloth();
  const latest = useRef(make);
  useEffect(() => { latest.current = make; });
  useEffect(() => {
    const box = el.current;
    if (!cloth || !box) return;
    let was = "";
    const hang = () => {
      // phones change height as the address bar hides, which isn't a reason to start again
      const size = box.clientWidth + "x" + Math.round(box.clientHeight / 90);
      if (size === was || !box.clientWidth) return;
      was = size;
      cloth.engine.set(id, box, latest.current(box.clientWidth, box.clientHeight, cloth.font));
    };
    const ro = new ResizeObserver(hang);
    ro.observe(box);
    return () => { ro.disconnect(); cloth.engine.drop(id); };
  }, [cloth, id, key]);
  return { el, id, engine: cloth?.engine ?? null };
}

export function useCopy() {
  const [copied, setCopied] = useState(false);
  const copy = useCallback(async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 4000);
      return true;
    } catch {
      return false;
    }
  }, []);
  return { copied, copy };
}
