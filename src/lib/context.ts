/**
 * Phones drop WebGL contexts when memory runs short or the browser goes to the background.
 * Rebuild when the context comes back, and give up on WebGL if it stays away.
 */
export function guard(canvas: HTMLCanvasElement, signal: AbortSignal, rebuild: () => void, giveUp: () => void) {
  let timer = 0;
  const wait = () => {
    timer = window.setTimeout(() => (document.hidden ? wait() : giveUp()), 2500);
  };
  canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); clearTimeout(timer); wait(); }, { signal });
  canvas.addEventListener("webglcontextrestored", () => {
    clearTimeout(timer);
    try { rebuild(); } catch { giveUp(); }
  }, { signal });
  signal.addEventListener("abort", () => clearTimeout(timer));
}
