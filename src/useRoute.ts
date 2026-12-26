import { useEffect, useRef } from "react";
import type { Drill } from "./training";

// One worker retains the two-phase tables across cases. Only the current
// position may install a route, even when notifications arrive during search.
export function useRoute(drill: Drill | null, refresh: () => void) {
  const worker = useRef<Worker | null>(null);
  const requestId = useRef(0);
  const plan = drill?.synced && !drill.paused ? drill.plan : undefined;
  useEffect(
    () => () => {
      worker.current?.terminate();
      worker.current = null;
    },
    [],
  );
  useEffect(() => {
    if (!drill || !plan || plan.status === "failed") return;
    const id = ++requestId.current;
    const active = () =>
      drill.synced &&
      !drill.paused &&
      drill.plan === plan &&
      requestId.current === id;
    const finish = (moves: string[] | null) => {
      if (!active()) return;
      drill.installRoute(plan, moves);
      refresh();
    };
    const timer = setTimeout(() => {
      if (!active()) return;
      plan.status = "calculating";
      refresh();
      try {
        const w = (worker.current ??= new Worker(
          new URL("./route.worker.ts", import.meta.url),
          { type: "module" },
        ));
        w.onmessage = ({ data }) => {
          if (data.id === id) finish(data.moves);
        };
        w.onerror = () => {
          w.terminate();
          worker.current = null;
          finish(null);
        };
        w.postMessage({ id, from: plan.from, to: plan.to });
      } catch {
        finish(null);
      }
    }, plan.delay);
    return () => {
      clearTimeout(timer);
      requestId.current++;
    };
  }, [drill, plan, refresh]);
}
