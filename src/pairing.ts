import type { MacAddressProvider } from "gan-web-bluetooth";

// Scope the last verified pairing to the browser's opaque id, never a GAN name.
const session = new Map<string, string>();
const key = (id: string) => "tracube.gan." + id;
export function normalizeAddress(value: string) {
  const hex = value.trim().replace(/[:\s-]/g, "");
  return /^[\da-f]{12}$/i.test(hex)
    ? hex.toUpperCase().match(/../g)!.join(":")
    : null;
}
function saved(id: string) {
  if (!id) return null;
  if (session.has(id)) return session.get(id)!;
  try {
    return normalizeAddress(localStorage.getItem(key(id)) ?? "");
  } catch {
    return null;
  }
}

// As in gan-web-bluetooth 3.0.2, the GAN manufacturer record contains
// six address bytes in reverse order. Respect DataView offsets and ignore
// incomplete advertisements instead of stopping at the first event.
export function advertisedAddress(data: BluetoothManufacturerData) {
  for (const [company, view] of data) {
    if ((company & 255) !== 1 || view.byteLength < 6) continue;
    const end = Math.min(9, view.byteLength);
    const bytes = Array.from({ length: 6 }, (_, i) =>
      view.getUint8(end - i - 1),
    );
    if (bytes.every((b) => b === 0) || bytes.every((b) => b === 255)) continue;
    return bytes
      .map((b) => b.toString(16).padStart(2, "0"))
      .join(":")
      .toUpperCase();
  }
  return null;
}
export type PairingHelp = {
  name: string;
  supported: boolean;
  submit: (address: string, remember: boolean) => void;
};
export class GanPairing {
  private id = "";
  private address: string | null = null;
  private persist = false;
  private controller = new AbortController();
  constructor(private help: (value: PairingHelp | null) => void) {}
  cancel() {
    this.controller.abort();
  }
  forget() {
    this.persist = false;
    session.delete(this.id);
    try {
      localStorage.removeItem(key(this.id));
    } catch {
      /* storage disabled */
    }
  }
  verified() {
    if (!this.id || !this.address) return;
    session.set(this.id, this.address);
    if (this.persist) {
      try {
        localStorage.setItem(key(this.id), this.address);
      } catch {
        /* session only */
      }
    }
  }
  provide: MacAddressProvider = async (device) => {
    const signal = this.controller.signal;
    signal.throwIfAborted();
    this.id = device.id;
    this.address = saved(this.id);
    if (this.address) return this.address;
    const scan = new AbortController();
    return new Promise<string>((resolve, reject) => {
      let done = false;
      let timer: ReturnType<typeof setTimeout>;
      const finish = (address: string | null) => {
        if (done) return;
        done = true;
        clearTimeout(timer);
        signal.removeEventListener("abort", cancel);
        device.removeEventListener("advertisementreceived", receive);
        scan.abort();
        this.help(null);
        this.address = address;
        if (address) resolve(address);
        else reject(new DOMException("Cancelled", "AbortError"));
      };
      const cancel = () => finish(null);
      const receive = (event: Event) => {
        const address = advertisedAddress(
          (event as BluetoothAdvertisingEvent).manufacturerData,
        );
        if (address) finish(address);
      };
      const fallback = (supported: boolean) => {
        if (done) return;
        clearTimeout(timer);
        this.help({
          name: device.name ?? "GAN",
          supported,
          submit: (value, remember) => {
            const address = normalizeAddress(value);
            if (!address || done) return;
            this.persist = remember;
            finish(address);
          },
        });
      };
      signal.addEventListener("abort", cancel, { once: true });
      if (typeof device.watchAdvertisements !== "function")
        return fallback(false);
      device.addEventListener("advertisementreceived", receive);
      // Late advertisements can still complete pairing while help is visible.
      timer = setTimeout(() => fallback(true), 8000);
      try {
        device
          .watchAdvertisements({ signal: scan.signal })
          .catch(() => fallback(false));
      } catch {
        fallback(false);
      }
    });
  };
}
