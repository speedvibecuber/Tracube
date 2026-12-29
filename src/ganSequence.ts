import type { SensorEvent } from "./adapters";
import { apply, faces, inverse, turn, validMove } from "./cube";
import type { Attempt, Drill, Move } from "./training";

type Packet = Extract<SensorEvent, { kind: "turn" | "state" }>;
type Slot = { move?: Move; state?: string; at: number };
export type Loss = "gap" | "mismatch" | "calibration";
const quarterTurns = [...faces].flatMap((f) => [f, f + "'"]);

function uniqueTurn(before: string, after: string) {
  const matches = quarterTurns.filter((move) => turn(before, move) === after);
  return matches.length === 1 ? matches[0] : undefined;
}

// The driver handles GAN history. Match its moves and asynchronous snapshots
// on the 8-bit counter before passing them to the strict drill state machine.
export class GanSequence {
  private slots = new Map<number, Slot>();
  private idle?: ReturnType<typeof setTimeout>;
  private grace?: ReturnType<typeof setTimeout>;
  private canInfer = false;
  private probe?: ReturnType<typeof setTimeout>;
  private timeout?: ReturnType<typeof setTimeout>;
  private lastAt = 0;
  private closed = false;

  constructor(
    private drill: Drill,
    private save: (a: Attempt) => void,
    private lost: (reason: Loss) => void,
    private requestState: () => void,
    private refresh: () => void,
    private correctTiming?: (attempt: Attempt) => void,
  ) {}

  close() {
    this.closed = true;
    this.clearTimers();
    this.slots.clear();
  }

  private clearTimers() {
    clearTimeout(this.idle);
    clearTimeout(this.grace);
    this.canInfer = false;
    clearTimeout(this.probe);
    clearTimeout(this.timeout);
    this.probe = this.timeout = undefined;
  }

  private fail(reason: Loss) {
    this.close();
    if (this.drill.synced) {
      const row = this.drill.interrupt("lost");
      if (row) this.save(row);
    }
    this.lost(reason);
  }

  receive(packet: Packet) {
    const d = this.drill;
    if (this.closed || !d.synced) return;
    const serial = packet.kind === "turn" ? packet.event.serial : packet.serial;
    // Manual confirmation has no counter until the first notification.
    if (d.serial === undefined) {
      d.serial = packet.kind === "turn" ? (serial + 255) % 256 : serial;
    }
    const distance = (serial - d.serial + 256) % 256;
    if (packet.kind === "turn" && (distance === 0 || distance > 127)) {
      const corrected = d.acceptLateStamp(packet.event);
      if (corrected) this.correctTiming?.(corrected);
      return;
    }
    if (distance > 127) return;
    if (distance === 0) {
      if (packet.kind === "state" && packet.state !== d.sensorState)
        this.fail("mismatch");
      return;
    }
    const slot = this.slots.get(serial) ?? { at: performance.now() };
    if (packet.kind === "state") {
      slot.state = packet.state;
    } else if (!slot.move || slot.move.recovered) {
      slot.move = packet.event;
    }
    this.slots.set(serial, slot);
    this.drain();
  }

  // A dropped last MOVE produces no serial gap until the next FACELETS.
  // Read once near the finish, never poll continuously during a pause.
  private checkFinish() {
    const d = this.drill;
    if (d.paused || d.result || d.calibration) return;
    if (d.flow) {
      const flow = d.flow;
      if (flow.moves.length)
        this.idle = setTimeout(() => {
          if (
            !d.paused &&
            d.flow === flow &&
            !this.slots.size &&
            quarterTurns.some((m) => flow.completes(m))
          )
            this.requestState();
        }, 120);
      return;
    }
    if (!d.moves.length) {
      // The final setup turn can go missing, too. Never arm on a guess.
      if (
        d.readyAt === undefined &&
        !d.plan &&
        d.route.length === 1 &&
        !d.route[0].endsWith("2")
      ) {
        const task = d.task;
        this.idle = setTimeout(() => {
          if (
            !d.paused &&
            !d.calibration &&
            d.task === task &&
            d.readyAt === undefined &&
            !this.slots.size
          )
            this.requestState();
        }, 120);
      }
      return;
    }
    this.idle = setTimeout(() => {
      if (d.paused || d.result || !d.moves.length || this.slots.size) return;
      if (quarterTurns.some((m) => d.atGoal(turn(d.state, m)))) {
        this.requestState();
      } else if (
        d.moves.length >= 3 &&
        d.moves.at(-1)!.at - d.moves.at(-3)!.at <= 220
      ) {
        // A missing MOVE can also block the entire FIFO inside the driver,
        // before any later serial reaches us. Trigger its >500 ms check once.
        this.idle = setTimeout(() => {
          if (!d.paused && !d.result && d.moves.length && !this.slots.size)
            this.requestState();
        }, 420);
      }
    }, 120);
  }

  private drain() {
    const d = this.drill;
    while (this.slots.size) {
      const serial = (d.serial! + 1) % 256;
      const slot = this.slots.get(serial);
      // A late snapshot of position 255 may already carry counter 0.
      if (serial === 0 && slot?.state === d.sensorState) {
        delete slot.state;
        if (!slot.move) {
          this.slots.delete(serial);
          if (!this.slots.size) return this.clearTimers();
        }
      }
      if (!slot?.move) {
        if (this.timeout === undefined) {
          clearTimeout(this.idle);
          // Prefer the actual timestamp for a briefly reordered MOVE. After
          // this grace period, use proof from a snapshot as soon as it exists.
          this.grace = setTimeout(() => {
            this.canInfer = true;
            this.infer(serial);
          }, 45);
          this.probe = setTimeout(this.requestState, 90);
          // The driver's history check only runs after 500 ms of inactivity.
          this.timeout = setTimeout(() => {
            this.timeout = setTimeout(
              () => this.fail(d.calibration ? "calibration" : "gap"),
              950,
            );
            this.requestState();
          }, 550);
        } else if (this.canInfer) this.infer(serial);
        return;
      }
      this.clearTimers();
      this.slots.delete(serial);
      const event = slot.move;
      if (
        !validMove(event.move) ||
        (slot.state !== undefined &&
          turn(d.sensorState, event.move) !== slot.state)
      )
        return this.fail("mismatch");
      // Preserve the actual reception time when delivery had to be reordered.
      const ordered =
        event.at < this.lastAt
          ? { ...event, receivedAt: event.at, at: this.lastAt }
          : event;
      this.lastAt = ordered.at;
      const row = d.feed(ordered);
      if (row) this.save(row);
      if (!d.synced) return this.fail(d.calibration ? "calibration" : "gap");
    }
    this.checkFinish();
  }

  private infer(serial: number) {
    if (this.drill.calibration) return;
    // A snapshot can cover later moves too. Undo only the known suffix.
    // Stop at a second hole: several missing turns cannot be reconstructed safely.
    const suffix: string[] = [];
    let at = performance.now();
    for (let offset = 0; offset < 127; offset++) {
      const slot = this.slots.get((serial + offset) % 256);
      if (offset > 0) {
        if (!slot?.move || !validMove(slot.move.move)) break;
        suffix.push(slot.move.move);
      }
      if (slot) at = Math.min(at, slot.at);
      if (!slot?.state) continue;
      const after = apply(inverse(suffix), slot.state);
      const move = uniqueTurn(this.drill.sensorState, after);
      if (!move) break;
      this.slots.set(serial, {
        at,
        state: after,
        move: {
          move,
          serial,
          at: Math.max(this.lastAt, at),
          cubeMs: null,
          recovered: true,
        },
      });
      this.drain();
      this.refresh();
      return;
    }
  }
}
