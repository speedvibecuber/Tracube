import { useRef, useState, useEffect } from "react";
import { Timer, inspectionPenalty } from "./timer";

export function useTimer(
  disabled: boolean,
  delay: number,
  key: string,
  finish: (ms: number, penalty: ReturnType<typeof inspectionPenalty>) => void,
  inspection = false,
) {
  const timer = useRef(new Timer()).current;
  const [phase, set] = useState<"idle" | "hold" | "ready" | "run">("idle");
  const [inspecting, inspect] = useState<number>();
  const penalty = useRef<ReturnType<typeof inspectionPenalty>>("ok");
  const timeout = useRef<number>(0);
  function reset() {
    clearTimeout(timeout.current);
    timer.held = timer.start = undefined;
    inspect(undefined);
    set("idle");
  }
  function press() {
    if (disabled || timer.held !== undefined) return;
    const elapsed = timer.press(performance.now());
    if (elapsed !== undefined) {
      reset();
      finish(elapsed, penalty.current);
      return;
    }
    if (inspection && inspecting === undefined) return;
    set("hold");
    timeout.current = window.setTimeout(() => set("ready"), delay);
  }
  function release() {
    if (timer.held === undefined) return;
    clearTimeout(timeout.current);
    const now = performance.now();
    if (inspection && inspecting === undefined) {
      timer.held = undefined;
      inspect(now);
      return;
    }
    timer.release(now, delay);
    if (timer.start !== undefined) {
      penalty.current = inspectionPenalty(
        inspecting === undefined ? 0 : now - inspecting,
      );
      inspect(undefined);
    }
    set(timer.start !== undefined ? "run" : "idle");
  }
  useEffect(() => {
    function down(e: KeyboardEvent) {
      if (disabled || e.ctrlKey || e.altKey || e.metaKey || e.shiftKey) return;
      if (e.code === "Escape") {
        reset();
        return;
      }
      if (e.code !== key) return;
      if (
        phase === "idle" &&
        e.target instanceof Element &&
        e.target.closest(
          "input,textarea,select,button:focus-visible,a:focus-visible,[contenteditable]",
        )
      )
        return;
      e.preventDefault();
      if (!e.repeat) press();
    }
    function up(e: KeyboardEvent) {
      if (e.code === key) release();
    }
    function blur() {
      if (timer.held !== undefined) reset();
    }
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", blur);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", blur);
    };
  });
  useEffect(() => {
    if (disabled) reset();
  }, [disabled]);
  return { phase, inspecting, start: timer.start, press, release, reset };
}
