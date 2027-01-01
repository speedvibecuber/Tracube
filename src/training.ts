import { Infinite, type PairResult } from "./infinite";
import { atFocus } from "./cfop";
import { timedAttempt, compareClocks, type MeasuredClock } from "./timing";
import { findCase, oriented, type Task } from "./catalog";
import { Calibration } from "./calibration";
import {
  faces,
  fromSensor,
  flipFrame,
  inverse,
  apply,
  simplify,
  solved,
  turn,
  validMove,
} from "./cube";
export type Source = "keyboard" | "entry" | "sim" | "gan";
export type Move = {
  move: string;
  at: number;
  receivedAt?: number;
  driverMs?: number | null;
  serial: number;
  cubeMs: number | null;
  recovered: boolean;
};
export type Attempt = {
  edited?: number;
  mobile?: {
    syncId: string;
    raw: string;
    caseId?: string;
    verified?: true;
    turnCount?: number;
  };
  sessionId?: string;
  manualStop?: boolean;
  event?: import("./events").EventID;
  multi?: string[][];
  score?: number;
  id: string;
  date: number;
  source: Source;
  ms: number;
  penalty: "ok" | "+2" | "DNF";
  scramble: string[];
  caseId?: string;
  variant?: Task["variant"];
  phoneIndex?: number;
  personal?: Task["personal"];
  custom?: Task["custom"];
  flow?: PairResult;
  section?: Task["section"];
  initial: string;
  moves: Move[];
  status: "ok" | "strict" | "lost" | "disconnect" | "cancel";
  assisted?: boolean;
  preparation?: Move[];
  preparedFrom?: string;
  reaction?: number;
  clock: MeasuredClock | "manual";
  sensorFaces?: string;
  strict?: boolean;
  auf?: boolean;
};
export type Result = Attempt["status"];
export const aufStates = ["U", "U2", "U'"].map((u) => turn(solved, u));
function matches(
  seq: string[],
  expected: string[],
  auf: boolean,
  partial = false,
) {
  let index = 0;
  for (const [i, step] of expected.entries()) {
    if (auf && step[0] === "U" && expected.slice(i).every((m) => m[0] === "U"))
      break;
    if (index === seq.length) return partial;
    const m = seq[index++];
    if (m === step) continue;
    if (!step.endsWith("2") || m[0] !== step[0]) return false;
    if (index === seq.length) return partial;
    if (seq[index++] !== m) return false;
  }
  return (
    index === seq.length || (auf && seq.slice(index).every((m) => m[0] === "U"))
  );
}

export type RoutePlan = {
  from: string;
  to: string;
  delay: number;
  status: "waiting" | "calculating" | "failed";
};
export class Drill {
  state = solved;
  // FACELETS snapshots use the original sensor frame, even after calibration.
  sensorState = solved;
  // A local zero is separate from the BLE snapshot used for gap recovery.
  private relative = solved;
  declareSolved(now: number) {
    if (
      (this.moves.length && !this.result) ||
      this.flow ||
      this.calibration ||
      !this.synced
    )
      return;
    this.relative = this.state = solved;
    this.repeat(now);
  }
  sensorFaces?: string;
  calibration?: Calibration;
  calibrated = false;
  // The driver sends absolute face names. Keep the raw snapshot intact when
  // switching between the WCA frame and a yellow-up algorithm.
  private yellow?: boolean;
  alignSensor(previous?: Drill) {
    if (previous) {
      this.sensorState = previous.sensorState;
      this.relative = previous.relative;
      this.sensorFaces = previous.sensorFaces;
      this.calibrated = previous.calibrated;
      this.yellow = previous.yellow;
    }
    const yellow = this.task.family !== "3×3" && !this.task.section;
    if (yellow !== !!this.yellow) {
      this.sensorFaces = flipFrame(this.sensorFaces);
      if (!this.calibrated && !yellow) this.sensorFaces = undefined;
      this.state = fromSensor(this.relative, this.sensorFaces);
    }
    this.yellow = yellow;
  }
  route: string[];
  guidePath?: string[];
  flow?: Infinite;
  plan?: RoutePlan;
  feedback?: "face" | "direction";
  private mistakes = 0;
  moves: Move[] = [];
  preparation: Move[] = [];
  preparedFrom = solved;
  assisted = false;
  serial?: number;
  readyAt?: number;
  result?: Attempt;
  synced = true;
  paused = false;
  private movedWhilePaused = false;
  constructor(
    public source: "gan" | "sim",
    public strict = false,
    public auf = false,
    public task: Task = findCase(),
  ) {
    this.route = task.scramble.slice();
    if (task.flow) this.flow = new Infinite(task.flow, task.seed);
  }

  get offSequence() {
    return (
      this.strict &&
      this.task.family !== "3×3" &&
      !matches(
        this.moves.map((m) => m.move),
        this.task.solution,
        this.auf && this.task.family === "PLL",
        true,
      )
    );
  }
  replan(delay = 0) {
    this.feedback = undefined;
    this.mistakes = 0;
    this.plan = {
      from: this.state,
      to: this.task.target,
      delay,
      status: delay ? "waiting" : "calculating",
    };
  }
  installRoute(plan: RoutePlan, moves: string[] | null) {
    if (
      !this.synced ||
      this.plan !== plan ||
      this.state !== plan.from ||
      this.task.target !== plan.to
    )
      return;
    if (
      !moves?.length ||
      !moves.every(validMove) ||
      apply(moves, this.state) !== this.task.target
    ) {
      plan.status = "failed";
      return;
    }
    this.route = moves;
    this.guidePath = moves;
    this.plan = undefined;
  }
  startAt(state: string, now: number) {
    if (state !== this.sensorState) this.relative = state;
    this.sensorState = state;
    this.state = fromSensor(this.relative, this.sensorFaces);
    this.repeat(now);
  }
  // Recognise the actual facelets after a detour, undo or a half turn in
  // either direction. A route can start on an already scrambled cube.
  private resumePath() {
    const path = this.guidePath ?? this.task.scramble;
    let position = this.task.target;
    for (let i = path.length - 1; i >= 0; i--) {
      const m = path[i];
      position = turn(position, inverse([m])[0]);
      if (position === this.state) return path.slice(i);
      if (m.endsWith("2")) {
        for (const q of [m[0], m[0] + "'"])
          if (turn(position, q) === this.state)
            return [q, ...path.slice(i + 1)];
      }
    }
  }
  private guide(event: Move) {
    this.preparation.push(event);
    const expected = this.route[0];
    const m = event.move;
    const correct =
      expected === m || (expected?.endsWith("2") && m[0] === expected[0]);
    // Keep a short exact correction for a single slip, including a half-turn in either direction.
    this.route = simplify([...inverse([m]), ...this.route]);
    if (this.state === this.task.target) {
      this.readyAt = event.at;
      this.route = [];
      this.feedback = undefined;
      this.plan = undefined;
      return;
    }
    if (this.plan || !correct || this.feedback) {
      const route = this.resumePath();
      if (route) {
        this.plan = undefined;
        this.feedback = undefined;
        this.mistakes = 0;
        this.route = route;
        return;
      }
    }
    const mobileGuide = this.source === "gan" || this.task.family === "3×3";
    if (this.plan) {
      this.replan(mobileGuide ? 700 : 1500);
      return;
    }
    this.feedback = correct
      ? undefined
      : expected?.[0] === m[0]
        ? "direction"
        : "face";
    this.mistakes = correct ? 0 : this.mistakes + 1;
    if (this.mistakes >= (mobileGuide ? 1 : 2)) {
      const feedback = this.feedback;
      this.replan(mobileGuide ? 700 : 1500);
      this.feedback = feedback;
    }
  }
  startCalibration() {
    if (
      !this.synced ||
      this.state !== solved ||
      this.calibrated ||
      this.result ||
      this.moves.length
    )
      return;
    this.plan = undefined;
    this.feedback = undefined;
    this.calibration = new Calibration();
  }
  skipCalibration(now: number) {
    if (!this.calibration) return;
    this.calibration = undefined;
    this.startAt(this.sensorState, now);
  }
  // An intentional restart ends only the timed attempt, never the BLE stream.
  restart(now: number, task = this.task) {
    const cancelled =
      this.moves.length && !this.result ? this.finish("cancel") : undefined;
    this.skipCalibration(now);
    this.repeat(now, task);
    return cancelled;
  }
  setPaused(paused: boolean, now: number) {
    if (this.paused === paused) return;
    this.paused = paused;
    if (paused) {
      this.movedWhilePaused = false;
      this.skipCalibration(now);
      if (this.moves.length && !this.result) return this.restart(now);
    } else if (!this.result) {
      if (this.movedWhilePaused && !this.flow) this.repeat(now);
      else if (this.readyAt !== undefined) this.readyAt = now;
    }
  }
  private logicalMove(move: string) {
    if (!this.sensorFaces) return move;
    return faces[this.sensorFaces.indexOf(move[0])] + move.slice(1);
  }
  // Keep the last half-counter of completed turns on this connection only.
  // Enter, a case change or the first turn of the next scramble must not
  // discard a real timestamp for a turn already supplied by GAN history.
  private pendingTimes: Attempt[] = [];
  acceptLateStamp(event: Move) {
    if (
      !this.synced ||
      this.serial === undefined ||
      event.recovered ||
      event.cubeMs == null ||
      !Number.isFinite(event.cubeMs) ||
      event.cubeMs < 0
    )
      return;
    const age = (this.serial - event.serial + 256) % 256;
    if (age > 127) return;
    const repair = (moves: Move[], frame?: string) => {
      const index =
        moves.length - 1 - ((moves.at(-1)!.serial - event.serial + 256) % 256);
      const old = moves[index];
      const face = frame ? faces[frame.indexOf(event.move[0])] : event.move[0];
      if (
        !old?.recovered ||
        old.cubeMs != null ||
        old.serial !== event.serial ||
        old.move !== face + event.move.slice(1)
      )
        return;
      const updated = moves.slice();
      updated[index] = { ...old, cubeMs: event.cubeMs };
      const known = updated.filter((m) => m.cubeMs != null);
      if (known.length > 1 && compareClocks(known).kind === "invalid") return;
      return updated;
    };
    if (!this.result && this.moves.length > age) {
      this.moves = repair(this.moves, this.sensorFaces) ?? this.moves;
      return;
    }
    for (const [i, row] of this.pendingTimes.entries()) {
      const elapsed = (this.serial - row.moves.at(-1)!.serial + 256) % 256;
      if (age < elapsed || age >= elapsed + row.moves.length) continue;
      const moves = repair(row.moves, row.sensorFaces);
      if (!moves) return;
      const fixed = timedAttempt({ ...row, moves });
      if (moves.some((m) => m.recovered && m.cubeMs == null))
        this.pendingTimes[i] = fixed;
      else this.pendingTimes.splice(i, 1);
      if (this.result?.id === row.id) {
        this.moves = moves;
        this.result = fixed;
      }
      return fixed;
    }
  }
  atGoal(state: string) {
    if (this.task.finish) return state === this.task.finish;
    if (this.task.focus) return atFocus(this.task, state);
    return this.task.family === "OLL"
      ? oriented(state)
      : state === solved ||
          (this.auf && this.task.family === "PLL" && aufStates.includes(state));
  }
  feed(event: Move) {
    if (!this.synced) return;
    if (this.serial === event.serial) return;
    if (
      (this.serial !== undefined && (this.serial + 1) % 256 !== event.serial) ||
      !validMove(event.move)
    ) {
      return this.interrupt("lost");
    }
    this.serial = event.serial;
    if (this.pendingTimes.length)
      this.pendingTimes = this.pendingTimes.filter(
        (row) => (event.serial - row.moves.at(-1)!.serial + 256) % 256 < 128,
      );
    this.relative = turn(this.relative, event.move);
    if (this.calibration) {
      const expected = this.calibration.next;
      this.sensorState = turn(this.sensorState, event.move);
      if (!this.calibration.accept(event.move)) return;
      this.state = turn(this.state, expected);
      if (this.calibration.complete) {
        this.calibrated = true;
        this.sensorFaces = this.calibration.frame;
        this.calibration = undefined;
        this.repeat(event.at);
      }
      return;
    }
    this.sensorState = turn(this.sensorState, event.move);
    if (this.sensorFaces) {
      event = { ...event, move: this.logicalMove(event.move) };
    }
    this.state = turn(this.state, event.move);
    if (this.paused) {
      this.movedWhilePaused = true;
      return;
    }
    if (this.flow) {
      const result = this.flow.feed(event, this.source, this.sensorFaces);
      if (
        result?.flow?.timed &&
        this.source === "gan" &&
        result.moves.some((m) => m.recovered && m.cubeMs == null)
      )
        this.pendingTimes.push(result);
      return result;
    }
    if (this.result) return;
    if (this.readyAt === undefined) {
      this.guide(event);
      return;
    }
    this.moves.push(event);
    const auf = this.auf && this.task.family === "PLL";
    if (this.atGoal(this.state)) {
      return this.finish(
        this.task.family !== "3×3" &&
          this.strict &&
          !matches(
            this.moves.map((m) => m.move),
            this.task.solution,
            auf,
          )
          ? "strict"
          : "ok",
      );
    }
  }
  stop(now: number) {
    if (
      !this.synced ||
      this.result ||
      !this.moves.length ||
      this.paused ||
      this.flow ||
      this.calibration
    )
      return;
    const row = this.finish("ok");
    // A user stop before the solved state is a DNF, never an inferred hardware record.
    this.pendingTimes = this.pendingTimes.filter((a) => a.id !== row.id);
    return (this.result = {
      ...row,
      manualStop: true,
      ms: Math.max(0, now - this.moves[0].at),
      clock: "manual",
      penalty: "DNF",
    });
  }
  interrupt(reason: "lost" | "disconnect" | "cancel") {
    this.synced = false;
    if (this.flow || this.calibration || this.paused) return;
    if (!this.result && (this.readyAt !== undefined || this.state !== solved))
      return this.finish(reason);
  }
  private finish(status: Result) {
    const first = this.moves[0]?.at,
      last = this.moves.at(-1)?.at;
    const result: Attempt = {
      id: crypto.randomUUID(),
      date: Date.now(),
      source: this.source,
      caseId: this.task.id,
      variant: this.task.variant,
      phoneIndex: this.task.phoneIndex,
      personal: this.task.personal,
      custom: this.task.custom,
      section: this.task.section,
      scramble: this.task.scramble,
      initial: this.task.target,
      moves: this.moves.slice(),
      ms: first === undefined || last === undefined ? 0 : last - first,
      reaction: first === undefined ? undefined : first - this.readyAt!,
      clock: "reception",
      sensorFaces: this.sensorFaces,
      penalty: "ok",
      status,
      strict: this.task.family !== "3×3" && this.strict,
      auf: this.task.family === "PLL" && this.auf,
      assisted: this.assisted,
      preparation: this.preparation.slice(),
      preparedFrom: this.preparedFrom,
    };
    this.result = timedAttempt(result);
    if (
      this.source === "gan" &&
      this.moves.some((m) => m.recovered && m.cubeMs == null)
    )
      this.pendingTimes.push(this.result);
    return this.result;
  }
  repeat(now: number, task: Task = this.task) {
    this.movedWhilePaused = false;
    this.task = task;
    if (this.yellow !== undefined) this.alignSensor();
    this.mistakes = 0;
    this.feedback = undefined;
    this.plan = undefined;
    this.result = undefined;
    this.moves = [];
    this.assisted = false;
    this.preparation = [];
    this.guidePath = undefined;
    this.preparedFrom = this.state;
    this.flow = task.flow ? new Infinite(task.flow, task.seed) : undefined;
    if (this.flow) {
      this.readyAt = undefined;
      this.route = [];
      return;
    }
    this.readyAt = this.state === task.target ? now : undefined;
    this.route = this.readyAt === undefined ? task.scramble.slice() : [];
    if (this.readyAt === undefined && this.state !== solved) {
      const offset = aufStates.indexOf(this.state);
      if (offset !== -1)
        this.route = simplify([["U'", "U2", "U"][offset], ...this.route]);
      else this.replan();
    }
  }
}
