import { findCase, oriented, type Task } from "./catalog";
import { Calibration } from "./calibration";
import {
  faces,
  fromSensor,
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
  serial: number;
  cubeMs: number | null;
  recovered: boolean;
};
export type Attempt = {
  id: string;
  date: number;
  source: Source;
  ms: number;
  penalty: "ok" | "+2" | "DNF";
  scramble: string[];
  caseId?: string;
  initial: string;
  moves: Move[];
  status: "ok" | "strict" | "lost" | "disconnect" | "cancel";
  assisted?: boolean;
  preparation?: Move[];
  preparedFrom?: string;
  reaction?: number;
  clock: "reception" | "manual";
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
  for (const step of expected) {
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
  sensorFaces?: string;
  calibration?: Calibration;
  route: string[];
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
    this.plan = undefined;
  }
  startAt(state: string, now: number) {
    this.sensorState = state;
    this.state = fromSensor(state, this.sensorFaces);
    this.repeat(now);
  }
  private guide(event: Move) {
    this.preparation.push(event);
    const expected = this.route[0];
    const m = event.move;
    const correct =
      expected === m || (expected?.endsWith("2") && m[0] === expected[0]);
    // Keep a short exact correction for a single slip, including a half-turn in either direction.
    if (!this.plan) this.route = simplify([...inverse([m]), ...this.route]);
    if (this.state === this.task.target) {
      this.readyAt = event.at;
      this.route = [];
      this.feedback = undefined;
      this.plan = undefined;
      return;
    }
    if (this.plan) {
      this.replan(1500);
      return;
    }
    this.feedback = correct
      ? undefined
      : expected?.[0] === m[0]
        ? "direction"
        : "face";
    this.mistakes = correct ? 0 : this.mistakes + 1;
    if (this.mistakes >= 2) this.replan(1500);
  }
  startCalibration() {
    if (
      !this.synced ||
      this.state !== solved ||
      this.sensorFaces ||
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
      if (this.movedWhilePaused) this.repeat(now);
      else if (this.readyAt !== undefined) this.readyAt = now;
    }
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
    if (this.calibration) {
      const expected = this.calibration.next;
      this.sensorState = turn(this.sensorState, event.move);
      if (!this.calibration.accept(event.move)) return;
      this.state = turn(this.state, expected);
      if (this.calibration.complete) {
        this.sensorFaces = this.calibration.frame;
        this.calibration = undefined;
        this.repeat(event.at);
      }
      return;
    }
    this.sensorState = turn(this.sensorState, event.move);
    if (this.sensorFaces) {
      const logical = faces[this.sensorFaces.indexOf(event.move[0])];
      event = { ...event, move: logical + event.move.slice(1) };
    }
    this.state = turn(this.state, event.move);
    if (this.paused) {
      this.movedWhilePaused = true;
      return;
    }
    if (this.result) return;
    if (this.readyAt === undefined) {
      this.guide(event);
      return;
    }
    this.moves.push(event);
    const auf = this.auf && this.task.family === "PLL";
    if (
      this.task.family === "OLL"
        ? oriented(this.state)
        : this.state === solved || (auf && aufStates.includes(this.state))
    ) {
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
  interrupt(reason: "lost" | "disconnect" | "cancel") {
    this.synced = false;
    if (this.calibration || this.paused) return;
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
    this.result = result;
    return result;
  }
  repeat(now: number, task: Task = this.task) {
    this.movedWhilePaused = false;
    this.task = task;
    this.mistakes = 0;
    this.feedback = undefined;
    this.plan = undefined;
    this.result = undefined;
    this.moves = [];
    this.assisted = false;
    this.preparation = [];
    this.preparedFrom = this.state;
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
