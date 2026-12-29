import { memo, useLayoutEffect, useRef } from "react";
import { useParallax, followPointer } from "./parallax";

// Fog travels independently on the compositor. The pointer only changes
// the framing of each ridge by a few CSS pixels, even on an ultrawide.
export const Mist = memo(function Mist({ paused }: { paused: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const pointer = useParallax(paused);
  useLayoutEffect(() => {
    if (paused) return;
    const scene = ref.current!,
      p = pointer.current;
    const layers = scene.querySelectorAll<HTMLElement>(".ridge");
    let frame = 0,
      last = 0;
    function draw(now: number) {
      frame = 0;
      followPointer(p, last ? Math.min(now - last, 60) : 16);
      last = now;
      const moving =
        Math.abs(p.x - p.targetX) + Math.abs(p.y - p.targetY) > 0.002;
      if (!moving) {
        p.x = p.targetX;
        p.y = p.targetY;
        last = 0;
      }
      layers.forEach((layer, i) => {
        const shift = [1, 2.4, 4][i];
        layer.style.transform = `translate3d(${(p.x * shift).toFixed(2)}px,${(p.y * shift * 0.5).toFixed(2)}px,0)`;
      });
      if (moving) wake();
    }
    function wake() {
      if (!frame && !document.hidden) frame = requestAnimationFrame(draw);
    }
    wake();
    window.addEventListener("pointermove", wake, { passive: true });
    window.addEventListener("blur", wake);
    document.documentElement.addEventListener("pointerleave", wake);
    document.addEventListener("visibilitychange", wake);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", wake);
      window.removeEventListener("blur", wake);
      document.documentElement.removeEventListener("pointerleave", wake);
      document.removeEventListener("visibilitychange", wake);
    };
  }, [pointer, paused]);
  return (
    <div ref={ref} className="mist" aria-hidden data-paused={paused}>
      <div className="ridge valley" />
      <div className="fog far" />
      <div className="ridge woods" />
      <div className="fog near" />
      <div className="ridge pines" />
    </div>
  );
});
