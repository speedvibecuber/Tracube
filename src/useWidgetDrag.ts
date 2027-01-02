import {
  useEffect,
  useRef,
  useState,
  useLayoutEffect,
  type PointerEvent,
} from "react";
import { canPlace, move, type Lane, type Panel, type Widget } from "./layout";

type Target = {
  lane: Lane;
  before?: Panel;
  position: number;
  top: number;
  left: number;
  width: number;
  height: number;
};
type Drag = { id: Panel; target?: Target };

// Measure the actual panels, including minimized ones. The marker is fixed
// outside the flow, so it never shifts the hit areas under the pointer.
function locate(
  root: HTMLElement,
  items: Widget[],
  id: Panel,
  x: number,
  y: number,
): Target | undefined {
  // The top and bottom targets are nested inside the central workspace.
  const zones = [...root.querySelectorAll<HTMLElement>("[data-zone]")];
  for (const zone of zones.sort(
    (a, b) =>
      Number(a.dataset.zone === "center") - Number(b.dataset.zone === "center"),
  )) {
    const lane = zone.dataset.zone as Lane;
    if (!canPlace(id, lane, items)) continue;
    const rect = zone.getBoundingClientRect();
    if (x < rect.left || x > rect.right || y < rect.top || y > rect.bottom)
      continue;
    if (lane === "bottom" || lane === "top")
      return {
        lane,
        position: 1,
        top: rect.top,
        left: rect.left,
        width: rect.width,
        height: rect.height,
      };
    if (lane === "center") {
      if (id === "scramble") {
        const height =
          zone.querySelector<HTMLElement>('[data-widget="scramble"]')
            ?.offsetHeight || 76;
        const top =
          zone.querySelector(".deskNorth")?.getBoundingClientRect().bottom ??
          rect.top + height;
        return {
          lane,
          position: 1,
          top: Math.max(rect.top, top - height - 12),
          left: rect.left,
          width: rect.width,
          height,
        };
      }
      const slot = zone
        .querySelector(id === "means" ? ".below" : ".above")!
        .getBoundingClientRect();
      const width = Math.min(rect.width - 8, Math.max(230, slot.width));
      const height = Math.max(42, slot.height);
      return {
        lane,
        position: 1,
        top: slot.top || rect.top,
        left: rect.left + (rect.width - width) / 2,
        width,
        height,
      };
    }
    const panels = [
      ...zone.querySelectorAll<HTMLElement>("[data-widget]"),
    ].filter((el) => el.dataset.widget !== id);
    const next = panels.find((el) => {
      const box = el.getBoundingClientRect();
      return y < box.top + box.height / 2;
    });
    const position = next ? panels.indexOf(next) : panels.length;
    const prev = panels[position - 1];
    const end = prev?.getBoundingClientRect().bottom;
    const start = next?.getBoundingClientRect().top;
    const top =
      start !== undefined
        ? end !== undefined
          ? (end + start) / 2
          : start - 12
        : end !== undefined
          ? end + 16
          : rect.top + 16;
    return {
      lane,
      before: next?.dataset.widget as Panel | undefined,
      position: position + 1,
      top: Math.max(rect.top + 5, Math.min(top, rect.bottom - 5)),
      left: rect.left + 15,
      width: rect.width - 30,
      height: 2,
    };
  }
}

export function useWidgetDrag(
  items: Widget[],
  update: (next: Widget[]) => void,
  running: boolean,
  tuning?: Panel,
) {
  const [drag, setDrag] = useState<Drag>();
  const root = useRef<HTMLElement | null>(null);
  const old = useRef(new Map<string, DOMRect>());
  function remember(el: HTMLElement) {
    const parent = el.closest<HTMLElement>(".desk,.compactWidgets")!;
    root.current = parent;
    if (document.documentElement.dataset.motion === "true") {
      for (const w of parent.querySelectorAll<HTMLElement>("[data-widget]"))
        old.current.set(w.dataset.widget!, w.getBoundingClientRect());
    }
  }
  function commit(el: HTMLElement, next: Widget[]) {
    remember(el);
    update(next);
  }
  useLayoutEffect(() => {
    if (!old.current.size) return;
    for (const el of root.current!.querySelectorAll<HTMLElement>(
      "[data-widget]",
    )) {
      if (el.dataset.widget === "timer") continue;
      const from = old.current.get(el.dataset.widget!);
      if (!from) continue;
      const to = el.getBoundingClientRect();
      const x = from.left - to.left,
        y = from.top - to.top;
      if (x || y)
        el.animate(
          [
            {
              transform: `translate(${Math.abs(x) > 100 ? 0 : x}px,${Math.abs(x) > 100 ? 6 : y}px)`,
              opacity: Math.abs(x) > 100 ? 0.2 : 0.8,
            },
            { transform: "translate(0,0)", opacity: 1 },
          ],
          { duration: 280, easing: "cubic-bezier(.2,.8,.2,1)" },
        );
    }
    old.current.clear();
  }, [items, tuning]);
  useEffect(() => {
    if (!drag) return;
    const stop = () => setDrag(undefined);
    function escape(e: KeyboardEvent) {
      if (e.key === "Escape") stop();
    }
    if (running) stop();
    window.addEventListener("keydown", escape);
    window.addEventListener("blur", stop);
    window.addEventListener("resize", stop);
    return () => {
      window.removeEventListener("keydown", escape);
      window.removeEventListener("blur", stop);
      window.removeEventListener("resize", stop);
    };
  }, [!!drag, running]);

  function handle(id: Panel) {
    return {
      onPointerDown(e: PointerEvent<HTMLElement>) {
        if (!e.isPrimary || e.button !== 0 || running) return;
        e.preventDefault();
        root.current = e.currentTarget.closest<HTMLElement>(".desk");
        e.currentTarget.setPointerCapture(e.pointerId);
        setDrag({ id });
      },
      onPointerMove(e: PointerEvent<HTMLElement>) {
        if (!drag || !e.currentTarget.hasPointerCapture(e.pointerId)) return;
        const target = locate(root.current!, items, id, e.clientX, e.clientY);
        if (
          drag.target?.lane !== target?.lane ||
          drag.target?.before !== target?.before ||
          drag.target?.top !== target?.top
        )
          setDrag({ id, target });
      },
      onPointerUp(e: PointerEvent<HTMLElement>) {
        if (!drag || !e.currentTarget.hasPointerCapture(e.pointerId)) return;
        const target = locate(root.current!, items, id, e.clientX, e.clientY);
        if (target && drag.target)
          commit(e.currentTarget, move(items, id, target.lane, target.before));
        setDrag(undefined);
      },
      onLostPointerCapture: () => setDrag(undefined),
    };
  }
  return { drag, handle, commit, remember };
}
