import { keyFor } from "./account";
export const metrics = [
  "best",
  "tps",
  "ao5",
  "ao12",
  "ao50",
  "ao100",
  "aox",
  "mean",
  "count",
] as const;
export type Metric = (typeof metrics)[number];
export type Card = {
  fields: Metric[];
  n: number;
  name?: string;
  edited?: number;
};
export const cardKey = keyFor("tracube.card");
export function parseCard(input: unknown): Card | undefined {
  const v = input as Card;
  if (
    !Array.isArray(v?.fields) ||
    !v.fields.length ||
    v.fields.length > 4 ||
    new Set(v.fields).size !== v.fields.length ||
    !v.fields.every((k) => metrics.includes(k)) ||
    !Number.isInteger(v.n) ||
    v.n < 5 ||
    v.n > 1000
  )
    return;
  return {
    fields: v.fields,
    n: v.n,
    name: typeof v.name === "string" ? v.name.slice(0, 24) : undefined,
    edited: typeof v.edited === "number" ? v.edited : 0,
  };
}
export function loadCard(): Card {
  try {
    const c = parseCard(JSON.parse(localStorage.getItem(cardKey) || "null"));
    if (c) return c;
  } catch {
    /* local preferences unavailable */
  }
  return { fields: ["best", "ao5", "ao12", "tps"], n: 25 };
}
export function saveCard(card: Card, edited = Date.now()) {
  const next = { ...card, edited };
  localStorage.setItem(cardKey, JSON.stringify(next));
  return next;
}
export function receiveCard(value: unknown, edited: number) {
  const card = parseCard(value);
  if (card && edited > (loadCard().edited || 0)) {
    saveCard(card, edited);
    window.dispatchEvent(new Event("tracube-card"));
  }
}
export function toggleStat(current: Metric[], k: Metric): Metric[] {
  if (current.includes(k))
    return current.length === 1 ? current : current.filter((v) => v !== k);
  return [...current.slice(0, 3), k];
}
export function metricName(k: Metric, n: number, fr = true) {
  switch (k) {
    case "best":
      return fr ? "Record" : "Best";
    case "mean":
      return fr ? "Moyenne" : "Mean";
    case "count":
      return fr ? "Résolutions" : "Solves";
    case "tps":
      return "TPS";
    case "aox":
      return "Ao" + n;
    default:
      return "Ao" + k.slice(2);
  }
}
// Most recent first. A DNF counts in a rolling window, but not in the mean.
// Use the same centisecond rounding for both platforms.
export function cardStats(
  records: { time: number; tps?: number }[],
  format: (time: number) => string,
) {
  const times = records.map((a) => a.time).filter(Number.isFinite);
  const measured = records.flatMap((a) =>
    a.tps && Number.isFinite(a.time) ? [a.tps] : [],
  );
  const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
  function value(k: Metric, n: number) {
    switch (k) {
      case "count":
        return String(records.length);
      case "best":
        return times.length
          ? format(times.reduce((a, b) => Math.min(a, b)))
          : "—";
      case "mean":
        return times.length ? format(mean(times)) : "—";
      case "tps":
        return measured.length ? mean(measured).toFixed(2) : "—";
    }
    const length = k === "aox" ? n : Number(k.slice(2));
    if (records.length < length) return "—";
    const trim = Math.ceil(length * 0.05);
    const range = records
      .slice(0, length)
      .map((a) => Math.floor(a.time / 10))
      .sort((a, b) => a - b)
      .slice(trim, -trim);
    return format(10 * Math.round(mean(range)));
  }
  return value;
}
