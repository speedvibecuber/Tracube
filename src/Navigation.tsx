import { useEffect, useRef, useState, type ReactNode } from "react";
import { ArrowLeft, ChevronRight } from "lucide-react";
import type { Translate } from "./Replay";

export const routes = ["timer", "training", "library", "progress", "settings"];
const editorPages = ["new-case", "new-group", "case", "group"] as const;
export type EditorPage = (typeof editorPages)[number];
export function isEditor(view?: string | null): view is EditorPage {
  return editorPages.some((name) => name === view);
}
const pages = [
  ...editorPages,
  "widgets",
  "panels",
  "profile",
  "history",
  "detail",
  "triggers",
  "vision",
  "help",
] as const;
type Page = (typeof pages)[number];
type Popup =
  "eye" | "flow" | "connect" | "sessions" | "battle" | "entry" | "mode";
type Panel = Page | Popup;
function isPage(panel?: string | null): panel is Page {
  return pages.some((name) => name === panel);
}

function read() {
  const [section, panel, key] = location.hash.slice(1).split("/");
  const page = Math.max(0, routes.indexOf(section));
  const view =
    section === "history"
      ? "history"
      : isPage(panel) && (!isEditor(panel) || section === "library")
        ? panel
        : null;
  let id = "";
  if ((view === "detail" || isEditor(view)) && key) {
    try {
      id = decodeURIComponent(key);
    } catch {
      /* Invalid bookmarks leave the record unavailable. */
    }
  }
  return { page, view, id };
}

// Keep the parent route in the fragment so reload and Back also work on
// static hosts. Only local IDs are included, never moves or times.
export function useNavigation(inLobby: boolean) {
  const [place, setPlace] = useState(read);
  const [popup, setPopup] = useState<Popup | null>(null);
  const { page, view, id } = place;

  function visit(hash: string, replace = false, parent?: string) {
    if (location.hash !== hash)
      window.history[replace ? "replaceState" : "pushState"](
        parent ? { parent } : null,
        "",
        hash,
      );
    setPlace(read());
    setPopup(null);
  }
  useEffect(() => {
    function follow() {
      const next = read();
      if (inLobby && next.page !== 0) {
        visit("#timer", true);
        setPopup("battle");
        return;
      }
      setPlace(next);
      setPopup(null);
    }
    window.addEventListener("hashchange", follow);
    return () => window.removeEventListener("hashchange", follow);
  }, [inLobby]);

  function open(panel: Panel | null, key?: string) {
    const base = "#" + routes[page];
    if (isPage(panel)) {
      visit(
        base + "/" + panel + (key ? "/" + encodeURIComponent(key) : ""),
        false,
        location.hash || "#timer",
      );
    } else {
      if (!panel && view && !popup) visit(base, true);
      setPopup(panel);
    }
  }

  function back() {
    if (window.history.state?.parent && window.history.length > 1)
      window.history.back();
    else visit("#" + routes[page], true);
  }
  const ancestor =
    window.history.state?.parent === "#history"
      ? "history"
      : window.history.state?.parent?.split("/")[1];
  return {
    page,
    view,
    id,
    popup,
    parentView: isPage(ancestor) ? ancestor : null,
    modal: popup ?? view,
    open,
    back,
    setPopup,
    navigate: (n: number) => visit("#" + routes[n]),
  };
}

export function Screen({
  title,
  parent,
  view,
  back,
  t,
  children,
}: {
  title: string;
  parent: string;
  view: Page;
  back: () => void;
  t: Translate;
  children: ReactNode;
}) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
  }, [view]);
  return (
    <main className="screen" data-screen={view} aria-label={title}>
      <div className="pathbar">
        <button
          onClick={back}
          aria-label={t("Retour", "Back")}
          title={t("Retour · Échap", "Back · Esc")}
        >
          <ArrowLeft />
          <span>{parent}</span>
        </button>
        <ChevronRight />
        <h1 tabIndex={-1} ref={heading}>
          {title}
        </h1>
      </div>
      <div className="screenBody">{children}</div>
    </main>
  );
}
