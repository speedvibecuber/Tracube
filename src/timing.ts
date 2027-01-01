import type { Attempt, Move } from "./training";

export type MeasuredClock =
  "cube" | "driver" | "reception" | "estimated" | "unavailable";
const valid = (t: unknown): t is number =>
  typeof t === "number" && Number.isFinite(t) && t >= 0;
const counter = 2 ** 32;
const arrival = (m: Move) => m.receivedAt ?? m.at;

export function receptionMs(moves: Move[]) {
  return moves.length < 2 ? 0 : arrival(moves.at(-1)!) - arrival(moves[0]);
}

// Only differences within one clock are meaningful. A history packet can lack
// a local timestamp, a hardware timestamp, or both. Its position in the
// sequence is still known. No fitted or interpolated time is used as an edge.
function cubeRange(moves: Move[], offsets?: number[]) {
  const first = moves[0],
    last = moves.at(-1);
  if (
    !first ||
    !last ||
    moves.length < 2 ||
    first.cubeMs == null ||
    last.cubeMs == null
  )
    return {
      kind: first?.recovered || last?.recovered ? "recovered" : "missing",
    } as const;
  let previous = first.cubeMs;
  let elapsed = 0,
    maxOffset = 0;
  for (let i = 0; i < moves.length; i++) {
    const m = moves[i],
      stamp = m.cubeMs;
    if (stamp == null) continue;
    if (!valid(stamp)) return { kind: "invalid" } as const;
    if (i) {
      let delta = stamp - previous;
      // The GAN i4 driver reads a 32-bit millisecond clock, separate from the
      // 8-bit move counter. Only accept a wrap near the actual counter edge.
      if (previous >= counter - 60000 && previous < counter && stamp < 60000)
        delta += counter;
      if (delta <= 0) return { kind: "invalid" } as const;
      elapsed += delta;
    }
    previous = stamp;
    if (offsets) offsets[i] = elapsed;
    maxOffset = Math.max(
      maxOffset,
      Math.abs(elapsed - (arrival(m) - arrival(first))),
    );
  }
  // Reject discontinuities on a reset or corrupt stamp. Allow entire fast
  // algorithms to arrive in one Bluetooth batch (zero browser interval).
  if (elapsed > Math.max(0, receptionMs(moves)) * 1.1 + 5000)
    return { kind: "invalid" } as const;
  return { kind: "comparable", cubeMs: elapsed, maxOffset } as const;
}
export function compareClocks(moves: Move[]) {
  return cubeRange(moves);
}

export function measureGan(moves: Move[]): {
  clock: MeasuredClock;
  ms: number;
} {
  const first = moves[0],
    last = moves.at(-1);
  const unavailable = { clock: "unavailable", ms: 0 } as const;
  if (!first || !last || moves.length < 2) return unavailable;
  for (let i = 1; i < moves.length; i++) {
    if (moves[i].serial !== (moves[i - 1].serial + 1) % 256) return unavailable;
  }
  const hw = cubeRange(moves);
  if (hw.kind === "comparable") return { clock: "cube", ms: hw.cubeMs };
  // History may prove the last turn without providing a timestamp.
  // Use only the measured prefix and the recent cadence, never the wait
  // for a FACELETS reply. This preview cannot qualify for a record.
  if (last.recovered && last.cubeMs == null && moves.length >= 5) {
    const prefix = moves.slice(0, -1);
    const offsets: number[] = [];
    const range = cubeRange(prefix, offsets);
    if (range.kind === "comparable") {
      const gaps: number[] = [];
      for (let i = prefix.length - 1; i > 0 && gaps.length < 5; i--) {
        const gap = offsets[i] - offsets[i - 1];
        if (valid(gap) && gap > 0) gaps.push(gap);
      }
      if (gaps.length >= 3) {
        gaps.sort((a, b) => a - b);
        const mid = Math.floor(gaps.length / 2);
        const interval =
          gaps.length % 2 ? gaps[mid] : (gaps[mid - 1] + gaps[mid]) / 2;
        if (interval <= 500)
          return { clock: "estimated", ms: range.cubeMs + interval };
      }
    }
  }
  if (first.recovered || last.recovered) return unavailable;

  // Direct driver receipts predate delivery of the queued MOVE callbacks.
  // Never combine a driver edge with an app receipt from another clock.
  const start = first.driverMs,
    end = last.driverMs;
  if (
    valid(start) &&
    valid(end) &&
    end > start &&
    moves.every(
      (m) =>
        m.recovered ||
        m.driverMs == null ||
        (valid(m.driverMs) && m.driverMs >= start && m.driverMs <= end),
    )
  )
    return { clock: "driver", ms: end - start };
  // If both original driver receipts exist but are out of order or
  // simultaneous, the callback delay is not an independent time source.
  if (valid(start) && valid(end)) return unavailable;
  const ms = receptionMs(moves);
  if (
    first.receivedAt !== undefined ||
    moves[1].receivedAt !== undefined ||
    last.receivedAt !== undefined ||
    ms <= 0 ||
    !valid(ms)
  )
    return unavailable;
  return { clock: "reception", ms };
}

// Also project older GAN history on read, without rewriting the stored
// attempt, its raw events or its penalties.
export function timedAttempt(a: Attempt): Attempt {
  if (
    a.mobile ||
    a.manualStop ||
    a.source !== "gan" ||
    a.flow?.timed === false ||
    !a.moves.length
  )
    return a;
  const measured = measureGan(a.moves);
  return measured.clock === a.clock && measured.ms === a.ms
    ? a
    : { ...a, ...measured };
}

// Fill only the visual playback timeline between measured anchors. Hardware
// timestamps on the moves themselves remain null where they were missing.
export function replayTimes(a: Attempt) {
  const moves = a.moves;
  if (a.mobile) return moves.map((m) => m.at);
  const times: number[] = [];
  if (a.clock === "estimated") {
    cubeRange(moves.slice(0, -1), times);
    times[moves.length - 1] = a.ms;
  } else if (a.clock === "driver") {
    const start = moves[0].driverMs!;
    let previous = 0;
    for (let i = 0; i < moves.length; i++) {
      const t = moves[i].driverMs;
      if (valid(t) && t - start >= previous && t - start <= a.ms)
        times[i] = previous = t - start;
    }
  } else if (
    a.clock !== "cube" ||
    cubeRange(moves, times).kind !== "comparable"
  ) {
    return moves.map((m) => m.at - moves[0].at);
  }
  let anchor = 0;
  for (let i = 1; i < times.length; i++) {
    if (times[i] === undefined) continue;
    for (let j = anchor + 1; j < i; j++)
      times[j] =
        times[anchor] +
        ((times[i] - times[anchor]) * (j - anchor)) / (i - anchor);
    anchor = i;
  }
  return times;
}
