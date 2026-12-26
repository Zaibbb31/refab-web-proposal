"use client";

import {
  createContext, useCallback, useContext, useEffect, useId, useMemo, useRef, useState,
  type ReactNode,
} from "react";
import { ScrapEngine } from "@/lib/scrap-engine";
import { setFamily, type Colour, type Formation } from "@/lib/formations";

type Choices = {
  mixer: boolean;
  setMixer: (v: boolean) => void;
  wall: string;
  setWall: (v: string) => void;
  mix: string;
  setMix: (v: string) => void;
  ready: number[];
  setReady: (v: number[]) => void;
};

const Engine = createContext<ScrapEngine | null>(null);
const ChoicesContext = createContext<Choices | null>(null);

export const usePile = () => useContext(Engine);
export const useChoices = () => useContext(ChoicesContext)!;

export function PileProvider({ children }: { children: ReactNode }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [engine, setEngine] = useState<ScrapEngine | null>(null);
  const [mixer, setMixer] = useState(false);
  const [wall, setWall] = useState("");
  const [mix, setMix] = useState("");
  const [ready, setReady] = useState<number[]>([]);

  useEffect(() => {
    let dead = false;
    let made: ScrapEngine | null = null;
    const img = new Image();
    img.src = "/refab/atlas.webp";
    const fam = getComputedStyle(document.body).fontFamily;
    Promise.all([img.decode(), document.fonts.load(`900 100px ${fam}`)])
      .then(() => {
        if (dead || !canvas.current) return;
        setFamily(fam);
        made = new ScrapEngine(canvas.current, img);
        setEngine(made);
      })
      .catch((e) => console.warn("Scraps are off:", e));
    return () => {
      dead = true;
      made?.destroy();
    };
  }, []);

  const choices = useMemo(
    () => ({ mixer, setMixer, wall, setWall, mix, setMix, ready, setReady }),
    [mixer, wall, mix, ready],
  );

  return (
    <Engine value={engine}>
      <ChoicesContext value={choices}>
        <canvas ref={canvas} aria-hidden className="pointer-events-none fixed inset-0 z-[1] h-full w-full" />
        {children}
      </ChoicesContext>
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

export function Swatch({
  colour, className = "", at = 0,
}: { colour: Colour; className?: string; at?: number }) {
  return (
    <span
      aria-hidden
      className={"block bg-cover " + className}
      style={{
        backgroundImage: `url(/refab/${colour}.webp)`,
        backgroundSize: "230%",
        backgroundPosition: `${(at * 37) % 100}% ${(at * 61) % 100}%`,
      }}
    />
  );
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
