import { useLayoutEffect, useRef } from "react";

// Keep mouse events out of React and sample them in the decor's existing loop.
export function useParallax(paused: boolean) {
  const pointer = useRef({ x: 0, y: 0, targetX: 0, targetY: 0 });
  useLayoutEffect(() => {
    if (paused) return;
    const p = pointer.current;
    function move(e: PointerEvent) {
      if (e.pointerType !== "mouse") return;
      p.targetX = Math.max(-1, Math.min(1, (2 * e.clientX) / innerWidth - 1));
      p.targetY = Math.max(-1, Math.min(1, (2 * e.clientY) / innerHeight - 1));
    }
    function center() {
      p.targetX = p.targetY = 0;
    }
    window.addEventListener("pointermove", move, { passive: true });
    document.documentElement.addEventListener("pointerleave", center);
    window.addEventListener("blur", center);
    return () => {
      window.removeEventListener("pointermove", move);
      document.documentElement.removeEventListener("pointerleave", center);
      window.removeEventListener("blur", center);
      center();
    };
  }, [paused]);
  return pointer;
}

export type Parallax = ReturnType<typeof useParallax>["current"];

export function followPointer(p: Parallax, dt: number) {
  // Time-based easing gives the same response at 30, 60 and 120 Hz.
  const amount = 1 - Math.exp(-dt / 195);
  p.x += (p.targetX - p.x) * amount;
  p.y += (p.targetY - p.y) * amount;
}
