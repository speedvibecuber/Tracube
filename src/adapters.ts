import type { GanCubeEvent } from "gan-web-bluetooth";
import type { Move } from "./training";

export type SensorEvent =
  | { kind: "turn"; event: Move }
  | { kind: "state"; state: string; serial: number }
  | { kind: "disconnect" }
  | { kind: "info"; name?: string; firmware?: string; battery?: number }
  | { kind: "gyro"; q: number[] };
export type Sink = (e: SensorEvent) => void;
export interface Adapter {
  close(): void;
  sync(): Promise<void>;
  requestState?(): Promise<void>;
}

export class Simulator implements Adapter {
  private serial = 0;
  constructor(private send: Sink) {}
  turn(move: string) {
    this.send({
      kind: "turn",
      event: {
        move,
        serial: ++this.serial % 256,
        at: performance.now(),
        cubeMs: null,
        recovered: false,
      },
    });
  }
  async sync() {}
  close() {}
}
export function normalize(e: GanCubeEvent): SensorEvent {
  switch (e.type) {
    case "MOVE":
      return {
        kind: "turn",
        event: {
          move: e.move,
          at: performance.now(),
          serial: e.serial % 256,
          cubeMs: e.cubeTimestamp,
          recovered: e.localTimestamp === null,
        },
      };
    case "DISCONNECT":
      return { kind: "disconnect" };
    case "FACELETS":
      return { kind: "state", state: e.facelets, serial: e.serial % 256 };
    case "HARDWARE":
      return {
        kind: "info",
        name: e.hardwareName,
        firmware: e.softwareVersion,
      };
    case "BATTERY":
      return { kind: "info", battery: e.batteryLevel };
    case "GYRO": {
      const { x, y, z, w } = e.quaternion;
      return { kind: "gyro", q: [x, z, -y, w] };
    }
  }
}
export async function connectGan(
  send: Sink,
  macLabel: string,
): Promise<Adapter> {
  const { connectGanCube } = await import("gan-web-bluetooth");
  const cube = await connectGanCube(async (_, fallback) =>
    fallback ? prompt(macLabel)?.trim() || null : null,
  );
  const subscription = cube.events$.subscribe({
    next: (e) => send(normalize(e)),
    error: () => send({ kind: "disconnect" }),
  });
  send({ kind: "info", name: cube.deviceName });
  return {
    close() {
      subscription.unsubscribe();
      void cube.disconnect().catch(() => {});
    },
    async requestState() {
      await cube.sendCubeCommand({ type: "REQUEST_FACELETS" });
    },
    async sync() {
      for (const type of [
        "REQUEST_FACELETS",
        "REQUEST_HARDWARE",
        "REQUEST_BATTERY",
      ] as const) {
        try {
          await cube.sendCubeCommand({ type });
        } catch (err) {
          if (type === "REQUEST_FACELETS") throw err;
        }
      }
    },
  };
}
