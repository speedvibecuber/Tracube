import { useLayoutEffect, useRef, useState } from "react";
import type { Attempt } from "./training";

const batch = 100;
const normalize = (s: string) =>
  s
    .toLowerCase()
    .trim()
    .replace(/(\d),(?=\d)/g, "$1.")
    .replace(/[’′]/g, "'")
    .replace(/\s+/g, " ");

// Preserve a long list's position while the user checks a solve on its own page.
// Search the whole session, including rows which haven't been drawn yet.
export function useSolveHistory(
  view: string | null,
  list: Attempt[],
  describe: (a: Attempt) => string,
) {
  const [text, setText] = useState("");
  const [limit, setLimit] = useState(batch);
  const tools = useRef<HTMLDivElement>(null);
  const top = useRef(0);

  useLayoutEffect(() => {
    if (view !== "history" && view !== "detail") {
      setLimit(batch);
      setText("");
      top.current = 0;
    }
    const pane = tools.current?.parentElement;
    if (!pane) return;
    pane.scrollTop = top.current;
  }, [view]);

  function remember() {
    // When the click itself scrolled the row into view, its scroll event
    // can still be queued when React removes the list.
    top.current = tools.current?.parentElement?.scrollTop ?? 0;
  }
  function search(s: string) {
    setText(s);
    setLimit(batch);
    tools.current?.parentElement?.scrollTo(0, 0);
    top.current = 0;
  }
  const query = normalize(text);
  const indices = query ? new Map<string, number>() : undefined;
  const matches =
    view === "history" && indices
      ? list.filter((a, i) => {
          const found = normalize(
            [
              describe(a),
              a.penalty,
              a.caseId,
              a.section?.name,
              a.custom?.name,
              a.mobile?.raw ?? a.scramble.join(" "),
            ].join(" "),
          ).includes(query);
          if (found) indices.set(a.id, list.length - i);
          return found;
        })
      : list;
  return {
    tools,
    text,
    search,
    indices,
    query,
    count: matches.length,
    shown: view === "history" ? matches.slice(0, limit) : [],
    remember,
    more: () => setLimit((n) => n + batch),
  };
}
