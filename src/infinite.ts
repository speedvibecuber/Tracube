import { apply, inverse, simplify, solved, turn, validMove } from "./cube";
import { corners, edges } from "./cubies";
import { pairPieces, rings, slots, exercises } from "./cfop";
import type { Task } from "./catalog";
import type { Move, Attempt } from "./training";
import { timedAttempt } from "./timing";

export const infiniteId = "Infinite F2L";
export type InfiniteOptions = {
  mode: "all" | "three" | "ru";
  delayed: boolean;
  timed: boolean;
  limit: number;
};
export const standard: InfiniteOptions = {
  mode: "all",
  delayed: false,
  timed: true,
  limit: 0,
};
export type PairResult = InfiniteOptions & {
  slots: string[];
  session: string;
  held: string[];
};
export type Seed = { initial: string; held: string[]; moves: string[] };
export function infiniteTask(
  { mode, delayed, timed, limit }: InfiniteOptions = standard,
  replay?: Attempt,
): Task {
  const seed = replay?.flow
    ? {
        initial: replay.initial,
        held: replay.flow.held,
        moves: replay.moves.map((m) => m.move),
      }
    : undefined;
  return {
    family: "F2L",
    id: infiniteId,
    flow: { mode, delayed, timed, limit },
    seed,
    target: seed?.initial ?? solved,
    solution: [],
    scramble: [],
  };
}
const ring = rings.find((r) => r.base === "D")!;
const pair = (slot: string) => ring.pairs.find((p) => p.slot === slot)!;
const activeSlots = (mode: InfiniteOptions["mode"]) =>
  mode === "ru"
    ? ["FR", "BR"]
    : mode === "three"
      ? slots.filter((s) => s !== "BL")
      : slots;
// Position keys only inspect the two cubies of interest. Other pairs may
// already be in progress, and the last layer can have any permutation.
const pieces = new Map(slots.map((s) => [s, pairPieces("D", s)]));
function position(state: string, slot: string) {
  return pieces
    .get(slot)!
    .map((target, i) => {
      const colors = target.map((j) => solved[j]);
      const set = i ? corners : edges;
      const index = set.findIndex((piece) =>
        piece.every((j) => colors.includes(state[j])),
      );
      return index + "." + set[index].findIndex((j) => state[j] === colors[0]);
    })
    .join("/");
}
const cases = new Map<string, { name: string; seq: string[] }>();
function lookup(state: string, slot: string) {
  if (!cases.size)
    for (const task of exercises) {
      if (task.family !== "F2L") continue;
      const label = task.focus!.slot!;
      for (const u of [[], ["U"], ["U2"], ["U'"]]) {
        const key = label + position(apply(u, task.target), label);
        cases.set(key, {
          name: task.id.slice(4),
          seq: [...inverse(u), ...task.solution],
        });
      }
    }
  return cases.get(slot + position(state, slot));
}
export function caseLabel(a: Attempt) {
  return a.flow?.slots
    .map((slot) => lookup(a.initial, slot)?.name ?? slot)
    .join(" + ");
}
const pick = <T>(values: T[]) =>
  values[Math.floor(Math.random() * values.length)];
const ups = ["U", "U2", "U'"];
// A solved slot leaves at least one last-layer edge and corner in U.
// Swapping both maintains parity. Opposite twists keep orientation sums
// unchanged. Neither the cross nor any other pair is moved, even on U.
function replacePair(state: string, slot: string) {
  const next = [...state];
  const onTop = (set: number[][]) =>
    pick(set.slice(0, 4).filter((p) => p.some((i) => state[i] === "U")));
  const [edge, corner] = pieces.get(slot)!;
  const free = [onTop(edges), onTop(corners)];
  const swap = Math.random() < 0.88;
  const offsets = swap
    ? [pick([0, 1]), pick([0, 1, 2])]
    : pick([
        [1, 0],
        [1, 1],
        [1, 2],
        [0, 1],
        [0, 2],
      ]);
  for (const [i, target] of [edge, corner].entries()) {
    const upper = free[i];
    const n = target.length;
    for (let j = 0; j < n; j++) {
      next[target[(j + offsets[i]) % n]] = state[(swap ? upper : target)[j]];
      next[upper[(j + n - offsets[i]) % n]] = state[(swap ? target : upper)[j]];
    }
  }
  return next.join("");
}
function inserted(
  state: string,
  mode: InfiniteOptions["mode"],
  held: string[],
) {
  const active = activeSlots(mode);
  if (
    !ring.cross(state) ||
    slots.some(
      (s) => (!active.includes(s) || held.includes(s)) && !pair(s).done(state),
    )
  )
    return [];
  return active.filter((s) => !held.includes(s) && pair(s).done(state));
}
// Only the virtual model is regenerated. The GAN's physical facelets and
// serial counter remain authoritative for recovery and calibration.
export class Infinite {
  readonly session = crypto.randomUUID();
  readonly active: string[];
  state = solved;
  initial = solved;
  held: string[] = [];
  moves: Move[] = [];
  count = 0;
  assisted = false;
  last?: Attempt;
  started?: number;
  private suggestion: string[] = [];
  private pausedAt?: number;
  private skipped = 0;
  elapsed(now: number) {
    return this.moves.length
      ? Math.max(0, this.now(now) - this.moves[0].at - this.skipped)
      : 0;
  }

  now(now: number) {
    return this.pausedAt ?? now;
  }
  pause(value: boolean, now: number) {
    if (value) this.pausedAt ??= now;
    else if (this.pausedAt !== undefined) {
      if (this.started !== undefined) this.started += now - this.pausedAt;
      if (this.moves.length) {
        this.assisted = true;
        this.skipped += now - this.pausedAt;
      }
      this.pausedAt = undefined;
    }
  }
  constructor(
    public options: InfiniteOptions,
    seed?: Seed,
  ) {
    this.active = activeSlots(options.mode);
    if (seed) {
      this.initial = this.state = seed.initial;
      this.held = seed.held;
      this.suggestion = seed.moves;
    } else this.regenerate(this.active);
  }
  private regenerate(labels: string[]) {
    for (const slot of labels) {
      if (this.options.mode === "ru") {
        const side = slot === "FR" ? "R" : "R'";
        const solution = [pick(ups), side, pick(ups), ...inverse([side])];
        this.state = apply(inverse(solution), this.state);
        this.suggestion = solution;
      } else {
        this.state = replacePair(this.state, slot);
        this.suggestion = lookup(this.state, slot)!.seq;
      }
    }
    this.initial = this.state;
    this.moves = [];
    this.assisted = false;
  }
  get hint() {
    if (!this.suggestion.length) {
      for (const slot of this.active.filter((s) => !this.held.includes(s))) {
        if (this.options.mode === "ru") {
          const side = slot === "FR" ? "R" : "R'";
          for (const u of [[], ...ups.map((s) => [s])])
            for (const move of ups) {
              const alg = [...u, side, move, ...inverse([side])];
              if (pair(slot).done(apply(alg, this.initial)))
                this.suggestion = alg;
            }
        } else this.suggestion = lookup(this.initial, slot)?.seq ?? [];
        if (this.suggestion.length) break;
      }
    }
    return simplify([
      ...inverse(this.moves.map((m) => m.move)),
      ...this.suggestion,
    ]);
  }
  get outsideRU() {
    return (
      this.options.mode === "ru" &&
      this.moves.some((m) => !"RU".includes(m.move[0]))
    );
  }
  get cross() {
    return ring.cross(this.state);
  }
  get blocked() {
    return (
      this.cross &&
      slots.some(
        (s) =>
          (this.held.includes(s) || !this.active.includes(s)) &&
          !pair(s).done(this.state),
      )
    );
  }
  remaining(now: number) {
    return this.options.limit
      ? Math.max(
          0,
          this.options.limit * 1000 -
            (this.started === undefined ? 0 : this.now(now) - this.started),
        )
      : Infinity;
  }
  completes(move: string) {
    return (
      inserted(turn(this.state, move), this.options.mode, this.held).length > 0
    );
  }
  feed(event: Move, source: "gan" | "sim", sensorFaces?: string) {
    if (this.pausedAt !== undefined || this.remaining(event.at) <= 0) return;
    this.started ??= event.at;
    this.moves.push(event);
    this.state = turn(this.state, event.move);
    if (this.options.mode === "ru" && !"RU".includes(event.move[0]))
      this.assisted = true;
    const won = inserted(this.state, this.options.mode, this.held);
    if (!won.length) return;
    const timed = this.options.timed && !this.skipped;
    const row = timedAttempt({
      id: crypto.randomUUID(),
      date: Date.now(),
      source,
      caseId: infiniteId,
      initial: this.initial,
      moves: this.moves,
      scramble: [],
      status: "ok",
      penalty: "ok",
      sensorFaces,
      assisted: this.assisted,
      ms: timed ? event.at - this.moves[0].at : 0,
      clock: timed ? "reception" : "unavailable",
      flow: {
        ...this.options,
        timed,
        session: this.session,
        slots: won,
        held: this.held,
      },
    });
    this.skipped = 0;
    this.count += won.length;
    this.last = row;
    const delayed = this.options.delayed && won.length < this.active.length;
    // Leave one pair inserted for lookahead. When all slots close together
    // there must always be at least one new target.
    const replace = [...this.held, ...(delayed ? won.slice(0, -1) : won)];
    this.held = delayed ? [won.at(-1)!] : [];
    if (replace.length) this.regenerate(replace);
    else {
      // The first deferred insertion does not need a replacement yet.
      this.initial = this.state;
      this.suggestion = [];
      this.moves = [];
      this.assisted = false;
    }
    return row;
  }
}
export function validFlow(a: Attempt) {
  const f = a.flow;
  if (
    !f ||
    a.caseId !== infiniteId ||
    !["gan", "sim"].includes(a.source) ||
    a.status !== "ok" ||
    a.variant ||
    a.section ||
    a.personal ||
    a.custom ||
    a.scramble.length ||
    typeof f.session !== "string" ||
    !["ru", "all", "three"].includes(f.mode) ||
    ![0, 60, 180, 300].includes(f.limit) ||
    typeof f.timed !== "boolean" ||
    typeof f.delayed !== "boolean" ||
    !Array.isArray(f.slots) ||
    !Array.isArray(f.held) ||
    f.held.length > 1 ||
    f.held.some((s) => !f.delayed || !activeSlots(f.mode).includes(s)) ||
    !Array.isArray(a.moves) ||
    !a.moves.length ||
    !a.moves.every((m) => typeof m?.move === "string" && validMove(m.move))
  )
    return false;
  const end = inserted(
    apply(
      a.moves.map((m) => m.move),
      a.initial,
    ),
    f.mode,
    f.held,
  );
  return (
    end.length > 0 &&
    end.join(" ") === f.slots.join(" ") &&
    inserted(a.initial, f.mode, f.held).length === 0
  );
}
