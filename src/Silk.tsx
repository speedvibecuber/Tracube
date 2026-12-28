import { memo, useLayoutEffect, useRef } from "react";
import { useParallax, followPointer } from "./parallax";

import { silk, type SilkFrame } from "./silkRenderer";

const { min, sqrt } = Math;
// The compositor follows the mouse on every frame. Repaint the slow
// changes in the fabric separately and bound the work on large screens.
export const Silk = memo(function Silk({ paused }: { paused: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const pointer = useParallax(paused);
  const elapsed = useRef(0);
  const paint = useRef<(() => void) | undefined>(undefined);
  const frozen = useRef(paused);
  useLayoutEffect(() => {
    const canvas = ref.current!;
    const ctx = canvas.getContext("2d", { alpha: false });
    if (!ctx) return;
    // Only one frame in flight. Transfer the pixels back and forth without
    // copying. Holding the timer also discards any pending frame.
    let worker: Worker | undefined;
    let available: ImageData | undefined;
    function resize() {
      const width = canvas.clientWidth,
        height = canvas.clientHeight;
      if (!width || !height) return;
      const scale = min(
        window.devicePixelRatio || 1,
        1.35,
        sqrt(510000 / (width * height)),
      );
      canvas.width = Math.round(width * scale);
      canvas.height = Math.round(height * scale);
      available = ctx!.createImageData(canvas.width, canvas.height);
      const request = (): SilkFrame => ({
        img: available!,
        t: elapsed.current,
        px: pointer.current.x * 0.28,
        py: pointer.current.y * 0.28,
      });
      // Display a static frame immediately, even when motion is disabled.
      silk(canvas.width, canvas.height)(request());
      ctx!.putImageData(available, 0, 0);
      worker?.terminate();
      worker = undefined;
      paint.current = () => {
        if (!available) return;
        if (!worker) {
          worker = new Worker(new URL("./silk.worker.ts", import.meta.url), {
            type: "module",
          });
          worker.onmessage = ({ data }: MessageEvent<ImageData>) => {
            available = data;
            if (!frozen.current && !document.hidden)
              ctx!.putImageData(data, 0, 0);
          };
        }
        worker.postMessage(request(), [available.data.buffer]);
        available = undefined;
      };
    }
    resize();
    window.addEventListener("resize", resize);
    return () => {
      worker?.terminate();
      window.removeEventListener("resize", resize);
    };
  }, [pointer]);
  useLayoutEffect(() => {
    frozen.current = paused;
    if (paused) return;
    const canvas = ref.current!,
      p = pointer.current;
    let frame = 0,
      last = 0,
      painted = 0;
    function tick(now: number) {
      const dt = last ? min(80, now - last) : 16.67;
      last = now;
      elapsed.current += dt * 0.00072;
      followPointer(p, dt);
      canvas.style.transform = `translate3d(${p.x * 2.35}%,${p.y * 2.55}%,0)`;
      if (now - painted >= 1000 / 30 - 1) {
        paint.current?.();
        painted = now;
      }
      frame = requestAnimationFrame(tick);
    }
    function sync() {
      cancelAnimationFrame(frame);
      last = 0;
      if (!document.hidden) frame = requestAnimationFrame(tick);
    }
    sync();
    document.addEventListener("visibilitychange", sync);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("visibilitychange", sync);
    };
  }, [paused, pointer]);
  return (
    <div className="silk" aria-hidden>
      <canvas ref={ref} />
    </div>
  );
});
