import { expect, it, vi } from "vitest";
import { connectGan, normalize } from "./adapters";
import type { GanCubeEvent } from "gan-web-bluetooth";
const mock = vi.hoisted(() => ({
  deviceName: "test fixture",
  sendCubeCommand: vi.fn(),
  disconnect: vi.fn(async () => {}),
  events$: { subscribe: vi.fn() },
  unsubscribe: vi.fn(),
}));
vi.mock("gan-web-bluetooth", () => ({ connectGanCube: async () => mock }));
it("requests state first, forwards sensor events and releases the subscription", async () => {
  const receive = vi.fn();
  mock.events$.subscribe.mockReturnValue({ unsubscribe: mock.unsubscribe });
  const device = await connectGan(receive, "");
  await device.sync();
  expect(mock.sendCubeCommand.mock.calls.map(([cmd]) => cmd.type)).toEqual([
    "REQUEST_FACELETS",
    "REQUEST_HARDWARE",
    "REQUEST_BATTERY",
  ]);
  await device.requestState?.();
  expect(mock.sendCubeCommand).toHaveBeenCalledTimes(4);
  expect(mock.sendCubeCommand).toHaveBeenLastCalledWith({
    type: "REQUEST_FACELETS",
  });
  const { next } = mock.events$.subscribe.mock.calls[0][0];
  next({ type: "HARDWARE", softwareVersion: "fixture" });
  next({ type: "BATTERY", batteryLevel: 73 });
  next({ type: "GYRO", quaternion: { x: 1, y: 2, z: 3, w: 4 } });
  next({ type: "DISCONNECT" });
  expect(receive.mock.calls.map(([e]) => e)).toMatchObject([
    { kind: "info", name: "test fixture" },
    { kind: "info", firmware: "fixture" },
    { kind: "info", battery: 73 },
    { kind: "gyro", q: [1, 3, -2, 4] },
    { kind: "disconnect" },
  ]);
  device.close();
  expect(mock.disconnect).toHaveBeenCalledOnce();
  expect(mock.unsubscribe).toHaveBeenCalledOnce();
});
it("uses the same serial counter for facelets and moves across wraparound", () => {
  const e: GanCubeEvent = {
    timestamp: 0,
    type: "FACELETS",
    facelets: "test",
    serial: 511,
    state: { CP: [], CO: [], EP: [], EO: [] },
  };
  expect(normalize(e)).toEqual({ kind: "state", state: "test", serial: 255 });
  expect(
    normalize({
      timestamp: 0,
      type: "MOVE",
      move: "U",
      serial: 512,
      cubeTimestamp: 5,
      localTimestamp: 0,
      face: 0,
      direction: 0,
    }),
  ).toMatchObject({ kind: "turn", event: { serial: 0, recovered: false } });
});
