import { afterEach, expect, it, vi } from "vitest";
import { GanPairing, normalizeAddress, type PairingHelp } from "./pairing";
function fake(id: string, scan = true) {
  const device = Object.assign(new EventTarget(), {
    id,
    name: "GAN i4",
    watchAdvertisements: scan ? vi.fn(async () => {}) : undefined,
  }) as unknown as BluetoothDevice;
  const help = vi.fn<(panel: PairingHelp | null) => void>();
  const link = new GanPairing(help);
  const connect = () => link.provide(device, false);
  function send(data: number[]) {
    const bytes = new Uint8Array([99, 99, ...data, 88]);
    const event = Object.assign(new Event("advertisementreceived"), {
      manufacturerData: new Map([
        [0x101, new DataView(bytes.buffer, 2, data.length)],
      ]),
    });
    device.dispatchEvent(event);
  }
  return { device, connect, link, help, send };
}
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});
it("detects the selected GAN without typing, waiting through incomplete advertisements", async () => {
  const test = fake("a");
  const result = test.connect();
  test.send([1, 2, 3]);
  test.send([0, 0, 0, 0, 0, 0]);
  expect(test.help).not.toHaveBeenCalled();
  test.send([1, 2, 3, 6, 5, 4, 3, 2, 1]);
  expect(await result).toBe("01:02:03:04:05:06");
  expect(test.help).toHaveBeenCalledWith(null);
  test.link.verified();
  const again = fake("a");
  expect(await again.connect()).toBe("01:02:03:04:05:06");
  expect(again.device.watchAdvertisements).not.toHaveBeenCalled();
  again.link.forget();
});
it("accepts late advertisements, cancels cleanly and does not remember unverified input", async () => {
  vi.useFakeTimers();
  const t = fake("late");
  const result = t.connect();
  vi.advanceTimersByTime(8000);
  expect(t.help).toHaveBeenCalledWith(
    expect.objectContaining({ supported: true }),
  );
  t.send([6, 5, 4, 3, 2, 1]);
  expect(await result).toBe("01:02:03:04:05:06");
  const next = fake("late");
  const pending = next.connect();
  next.link.cancel();
  await expect(pending).rejects.toMatchObject({ name: "AbortError" });
  expect(vi.getTimerCount()).toBe(0);
});
it("offers an optional local fallback only for the selected device and after a validated read", async () => {
  const store = new Map<string, string>();
  vi.stubGlobal("localStorage", {
    setItem: (k: string, v: string) => store.set(k, v),
    getItem: (k: string) => store.get(k),
    removeItem: (k: string) => store.delete(k),
  });
  expect(normalizeAddress("abcd")).toBeNull();
  const t = fake("manual", false);
  const result = t.connect();
  const panel = t.help.mock.calls[0][0]!;
  expect(panel.supported).toBe(false);
  panel.submit("aa-bb-cc-dd-ee-ff", true);
  expect(await result).toBe("AA:BB:CC:DD:EE:FF");
  expect(store.size).toBe(0);
  t.link.verified();
  expect(store.size).toBe(1);
  const other = fake("other", false);
  const p = other.connect();
  other.help.mock.calls[0][0]!.submit("010203040506", false);
  expect(await p).toBe("01:02:03:04:05:06");
  other.link.verified();
  expect(store.size).toBe(1);
  t.link.forget();
  expect(store.size).toBe(0);
});
