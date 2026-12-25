import { useRef, useReducer, useState } from "react";
import {
  type Adapter,
  connectGan,
  type SensorEvent,
  Simulator,
} from "./adapters";
import { Drill, type Attempt } from "./training";
import { solved } from "./cube";

type Info = { battery?: number; firmware?: string; name?: string };
export function useDrill(save: (a: Attempt) => void) {
  const current = useRef<Drill | null>(null);
  const adapter = useRef<Adapter | null>(null);
  const [info, setInfo] = useState<Info>({});
  const [gyro, setGyro] = useState<number[]>();
  const [origin, center] = useState<number[]>();
  const [connecting, busy] = useState(false);
  const [message, setMessage] = useState<
    "wait" | "unsolved" | "error" | "lost" | "disconnect" | "refused" | null
  >(null);
  const [, refresh] = useReducer((n) => n + 1, 0);
  const generation = useRef(0);
  function close() {
    generation.current++;
    const d = current.current;
    if (d?.moves.length && !d.result) {
      const a = d.interrupt("cancel");
      if (a) save(a);
    }
    adapter.current?.close();
    adapter.current = null;
    current.current = null;
    setInfo({});
    setGyro(undefined);
    center(undefined);
    setMessage(null);
    busy(false);
    refresh();
  }
  function receive(e: SensorEvent) {
    const d = current.current;
    if (!d) {
      if (e.kind === "info") setInfo((prev) => ({ ...prev, ...e }));
      return;
    }
    let row: Attempt | undefined;
    switch (e.kind) {
      case "gyro":
        setGyro(e.q);
        return;
      case "info":
        setInfo((prev) => ({ ...prev, ...e }));
        return;
      case "disconnect":
        row = d.interrupt("disconnect");
        setMessage("disconnect");
        break;
      case "state":
        if (!d.synced) {
          if (d.result) return;
          if (e.state === solved) {
            d.synced = true;
            d.serial = e.serial;
            setMessage(null);
          } else setMessage("unsolved");
        } else if (d.state !== e.state) {
          row = d.interrupt("lost");
          setMessage("lost");
        }
        break;
      case "turn":
        row = d.feed(e.event);
        if (!d.synced && d.serial !== undefined) setMessage("lost");
        break;
    }
    if (row) save(row);
    refresh();
  }
  function simulate(strict: boolean, auf: boolean) {
    close();
    current.current = new Drill("sim", strict, auf);
    adapter.current = new Simulator(receive);
    refresh();
  }
  async function connect(strict: boolean, auf: boolean, mac: string) {
    close();
    const token = generation.current;
    busy(true);
    try {
      if (!isSecureContext || !navigator.bluetooth) throw Error();
      const device = await connectGan((e) => {
        if (token === generation.current) receive(e);
      }, mac);
      if (token !== generation.current) {
        device.close();
        return;
      }
      adapter.current = device;
      resync(strict, auf);
    } catch (e) {
      if (token === generation.current)
        setMessage(
          e instanceof DOMException && e.name === "NotFoundError"
            ? "refused"
            : "error",
        );
    } finally {
      if (token === generation.current) busy(false);
    }
  }
  function resync(strict: boolean, auf: boolean) {
    const d = new Drill("gan", strict, auf);
    current.current = d;
    d.synced = false;
    setMessage("wait");
    void adapter.current?.sync().catch(() => {
      if (current.current === d && !d.synced) setMessage("error");
    });
    refresh();
  }
  function confirm() {
    const d = current.current;
    if (d) {
      d.synced = true;
      setMessage(null);
      refresh();
    }
  }
  function move(m: string) {
    if (adapter.current instanceof Simulator) adapter.current.turn(m);
  }
  function repeat() {
    const d = current.current;
    if (!d) return;
    if (d.moves.length && !d.result) {
      const a = d.interrupt("cancel");
      if (a) save(a);
    }
    if (d.source === "sim" && !d.synced) simulate(d.strict, d.auf);
    else if (!d.synced) resync(d.strict, d.auf);
    else {
      d.repeat(performance.now());
      refresh();
    }
  }
  return {
    d: current.current,
    info,
    gyro,
    origin,
    recenter: () => center(gyro),
    connecting,
    message,
    close,
    simulate,
    connect,
    move,
    resync,
    confirm,
    repeat,
  };
}
