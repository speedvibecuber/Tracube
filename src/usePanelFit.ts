import { useLayoutEffect } from "react";
import type { Widget, Panel } from "./layout";

// Allow another row when the rail has space. Leave genuinely long lists
// scrollable and keep the layout stable at fractional browser zoom.
export function usePanelFit(
  items: Widget[],
  count: number,
  compact?: boolean,
  tuning?: Panel,
) {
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
        if (!list || !list.clientHeight) continue;
        // A half-row at the bottom reads as clipped text. Grow the list
        // by complete attempts only, leaving room for the other widgets.
        const row = list.querySelector("button");
        if (!row) continue;
        const height = row.getBoundingClientRect().height;
        if (!height) continue;
        const last = rail.lastElementChild as HTMLElement;
        // Offsets ignore the widgets' in-flight drag and settings transforms.
        const space =
          list.clientHeight +
          rail.clientHeight -
          last.offsetTop -
          last.offsetHeight;
        const capacity = Math.max(3, Math.floor((space - 1) / height));
        list.style.setProperty(
          "--listFit",
          Math.ceil(height * capacity) + "px",
        );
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
  }, [items, count, compact, tuning]);
}
