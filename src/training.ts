import { Calibration } from "./calibration";
import {
  faces,
  inverse,
  pll,
  setup,
  simplify,
  solved,
  target,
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
const quarters = (seq: string[]) =>
  seq.flatMap((m) => (m.endsWith("2") ? [m[0], m[0]] : [m]));
const expected = quarters(pll);
function matches(seq: string[], auf: boolean) {
  const actual = quarters(seq);
  const doubled = pll.indexOf("R2");
  if (actual[doubled] === "R'" && actual[doubled + 1] === "R'")
    actual.splice(doubled, 2, "R", "R");
  return (
    actual.slice(0, expected.length).join() === expected.join() &&
    (actual.length === expected.length ||
      (auf && actual.slice(expected.length).every((m) => m[0] === "U")))
  );
}
// A correction undoes the deviation and follows the original route. The target never moves.
export class Drill {
  state = solved;
  // FACELETS snapshots use the original sensor frame, even after calibration.
  sensorState = solved;
  sensorFaces?: string;
  calibration?: Calibration;
  route = setup.slice();
  moves: Move[] = [];
  preparation: Move[] = [];
  preparedFrom = solved;
  assisted = false;
  serial?: number;
  readyAt?: number;
  result?: Attempt;
  synced = true;
  constructor(
    public source: "gan" | "sim",
    public strict = false,
    public auf = false,
  ) {}
  startCalibration() {
    if (
      this.state !== solved ||
      this.preparation.length ||
      this.result ||
      this.moves.length
    )
      return;
    this.calibration = new Calibration();
  }
  skipCalibration() {
    if (this.calibration?.step === 0) this.calibration = undefined;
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
      if (event.recovered || !this.calibration.accept(event.move))
        return this.interrupt("lost");
      this.sensorState = turn(this.sensorState, event.move);
      this.state = turn(this.state, expected);
      if (this.calibration.complete) {
        this.sensorFaces = this.calibration.frame;
        this.calibration = undefined;
      }
      return;
    }
    this.sensorState = turn(this.sensorState, event.move);
    if (this.sensorFaces) {
      const logical = faces[this.sensorFaces.indexOf(event.move[0])];
      event = { ...event, move: logical + event.move.slice(1) };
    }
    this.state = turn(this.state, event.move);
    this.route = simplify([...inverse([event.move]), ...this.route]);
    if (this.state === solved) this.route = setup.slice();
    if (this.result) return;
    if (this.readyAt === undefined) {
      this.preparation.push(event);
      if (this.state === target) {
        this.readyAt = event.at;
        this.route = [];
      }
      return;
    }
    this.moves.push(event);
    if (this.state === solved || (this.auf && aufStates.includes(this.state))) {
      return this.finish(
        this.strict &&
          !matches(
            this.moves.map((m) => m.move),
            this.auf,
          )
          ? "strict"
          : "ok",
      );
    }
  }
  interrupt(reason: "lost" | "disconnect" | "cancel") {
    this.synced = false;
    if (this.calibration) return;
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
      scramble: setup,
      initial: target,
      moves: this.moves.slice(),
      ms: first === undefined || last === undefined ? 0 : last - first,
      reaction: first === undefined ? undefined : first - this.readyAt!,
      clock: "reception",
      sensorFaces: this.sensorFaces,
      penalty: "ok",
      status,
      strict: this.strict,
      auf: this.auf,
      assisted: this.assisted,
      preparation: this.preparation.slice(),
      preparedFrom: this.preparedFrom,
    };
    this.result = result;
    return result;
  }
  repeat(now: number) {
    this.result = undefined;
    this.moves = [];
    this.assisted = false;
    this.preparation = [];
    this.preparedFrom = this.state;
    this.readyAt = this.state === target ? now : undefined;
    if (this.readyAt !== undefined) this.route = [];
  }
}
