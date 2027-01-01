import { eventOf, eventNames } from "./events";
import { measureGan } from "./timing";
export { compareClocks } from "./timing";
import type { Attempt } from "./training";
export function time(a: Attempt) {
  return a.penalty === "DNF"
    ? Infinity
    : a.ms + (a.penalty === "+2" ? 2000 : 0);
}
export function timingIssue(a: Attempt) {
  if (a.source !== "gan" || a.manualStop || a.mobile) return;
  const clock = measureGan(a.moves).clock;
  if (clock === "estimated") return "estimated";
  if (a.ms > 0 && clock !== "unavailable") return;
  const first = a.moves[0],
    last = a.moves.at(-1);
  if (first?.recovered && last?.recovered) return "both";
  if (first?.recovered) return "start";
  if (last?.recovered) return "end";
  return "boundary";
}
export function eligible(a: Attempt) {
  return (
    !a.flow &&
    a.source !== "sim" &&
    a.status === "ok" &&
    !a.assisted &&
    !timingIssue(a)
  );
}
// Newest first, within one discipline. Mo3 keeps every attempt. Trim 5% per tail for larger windows.
export function average(attempts: Attempt[], n: 3 | 5 | 12 | 50 | 100 | 1000) {
  const trim = n === 3 ? 0 : Math.ceil(n * 0.05);
  const results = attempts
    .filter(eligible)
    .slice(0, n)
    .map(time)
    .sort((a, b) => a - b);
  if (results.length < n) return undefined;
  return (
    Math.round(
      results
        .slice(trim, n - trim)
        .reduce((s, t) => s + Math.floor(t / 10), 0) /
        (n - 2 * trim),
    ) * 10
  );
}

// Keep all attempts in CSV for auditing, separating verified results from
// estimates. Never treat a free-form name as a spreadsheet formula.
export function csv(rows: Attempt[]) {
  const quote = (value: string | number) => {
    let text = String(value);
    if (/^[\s\uFEFF]*[=+@-]/.test(text)) text = "'" + text;
    return '"' + text.replaceAll('"', '""') + '"';
  };
  const records = rows.map((a) =>
    [
      new Date(a.date).toISOString(),
      a.source,
      a.flow
        ? "Infinite F2L " + a.flow.slots.join("+")
        : (a.section?.name ??
          a.custom?.name ??
          a.caseId ??
          eventNames[eventOf(a)]),
      a.personal?.name ?? a.variant ?? "",
      a.status,
      a.clock,
      a.ms,
      a.penalty,
      a.penalty === "DNF" ? "DNF" : a.clock === "unavailable" ? "" : time(a),
      Number(eligible(a)),
      Number(!!a.assisted),
      a.multi?.map((s) => s.join(" ")).join(" | ") ??
        a.mobile?.raw ??
        a.scramble.join(" "),
      a.moves.map((m) => m.move).join(" "),
      eventOf(a),
      a.score ?? "",
      a.multi?.length ?? "",
    ]
      .map(quote)
      .join(","),
  );
  return (
    "\uFEFFdate_utc,source,case,variant,status,clock,raw_ms,penalty,result_ms,eligible,assisted,scramble,moves,event,score,cubes\r\n" +
    records.join("\r\n") +
    "\r\n"
  );
}

const day = 86400000;
export function schedule(rows: Attempt[]) {
  let streak = 0,
    passed = 0,
    total = 0,
    due = 0;
  const times: number[] = [];
  for (const a of rows.slice().reverse()) {
    if (
      a.source !== "gan" ||
      a.assisted ||
      !["ok", "strict"].includes(a.status) ||
      timingIssue(a)
    )
      continue;
    total++;
    if (a.status === "ok" && a.penalty !== "DNF") {
      passed++;
      streak++;
      times.push(time(a));
    } else streak = 0;
    due = a.date + [0, 1, 3, 7, 14, 30][Math.min(5, streak)] * day;
  }
  return { passed, total, streak, due, times };
}
