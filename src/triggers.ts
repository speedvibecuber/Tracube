export type Trigger = { name: string; moves: string[]; enabled: boolean };
export function normalize(text: string) {
  return text.trim().replace(/[’‘′]/g, "'").split(/\s+/);
}
export const initialTriggers: Trigger[] = [
  ["Sexy move", "R U R' U'"],
  ["Inverse sexy", "U R U' R'"],
  ["Sledgehammer", "R' F R F'"],
  ["Hedge-slammer", "F R' F' R"],
  ["Sune", "R U R' U R U2 R'"],
  ["Anti-Sune", "R U2 R' U' R U' R'"],
].map(([name, text]) => ({ name, moves: normalize(text), enabled: true }));
export function validTriggers(items: Trigger[]) {
  return (
    Array.isArray(items) &&
    items.length <= 256 &&
    items.every(
      (r, i) =>
        r &&
        typeof r.name === "string" &&
        r.name.trim() &&
        r.name.length <= 40 &&
        typeof r.enabled === "boolean" &&
        Array.isArray(r.moves) &&
        r.moves.length >= 2 &&
        r.moves.length <= 64 &&
        r.moves.every(
          (m) =>
            typeof m === "string" &&
            /^(?:[23]?[URFDLB]w|[URFDLBurfdlbMESxyz])['2]?$/.test(m),
        ) &&
        items.findIndex(
          (o) =>
            o.name.toLowerCase() === r.name.toLowerCase() ||
            o.moves.join(" ") === r.moves.join(" "),
        ) === i,
    )
  );
}
// Reserve spans globally in user order before emitting tokens in scramble order.
export function ranges(moves: string[], items: Trigger[]) {
  const used = new Set<number>();
  const names = new Map<number, Trigger>();
  for (const rule of items) {
    if (!rule.enabled) continue;
    for (let i = 0; i <= moves.length - rule.moves.length; i++) {
      if (!rule.moves.every((m, j) => moves[i + j] === m && !used.has(i + j)))
        continue;
      names.set(i, rule);
      rule.moves.forEach((_, j) => used.add(i + j));
    }
  }
  const result: { start: number; end: number; name?: string }[] = [];
  for (let i = 0; i < moves.length;) {
    const rule = names.get(i);
    const end = i + (rule?.moves.length ?? 1);
    result.push({ start: i, end, name: rule?.name });
    i = end;
  }
  return result;
}
