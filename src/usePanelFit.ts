import { useLayoutEffect } from "react";
import type { Widget } from "./layout";

// Allow another row when the rail has space. Leave genuinely long lists
// scrollable and keep the layout stable at fractional browser zoom.
export function usePanelFit(items: Widget[], count: number, compact?: boolean) {
  useLayoutEffect(() => {
    if (compact) return;
    const rails = Array.from(
      document.querySelectorAll<HTMLElement>(".desk aside[data-zone]"),
    );
    let frame = 0;
    function measure() {
      for (const rail of rails) {
        if (!rail.clientHeight) continue;
        const list = rail.querySelector<HTMLElement>(
          ".widget:not([data-fixed=true]) .timeList",
        );
        rail.removeAttribute("data-compact");
        list?.style.removeProperty("--listFit");
        const over = rail.scrollHeight - rail.clientHeight;
        if (over > 0 && over <= 55) rail.dataset.compact = "true";
        if (
          list &&
          list.scrollHeight - list.clientHeight <= 42 &&
          list.scrollHeight > list.clientHeight
        ) {
          const bottom =
            rail.lastElementChild?.getBoundingClientRect().bottom ?? 0;
          if (
            rail.getBoundingClientRect().bottom - bottom >=
            list.scrollHeight - list.clientHeight
          )
            list.style.setProperty("--listFit", list.scrollHeight + 1 + "px");
        }
      }
    }
    const observer = new ResizeObserver(() => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(measure);
    });
    rails.forEach((rail) => observer.observe(rail));
    measure();
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [items, count, compact]);
}
