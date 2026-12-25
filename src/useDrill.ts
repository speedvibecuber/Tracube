import { useRef, useReducer, useState } from "react";
import {
  type Adapter,
  connectGan,
  type SensorEvent,
  Simulator,
} from "./adapters";
import { Drill, type Attempt } from "./training";
import { solved } from "./cube";
import { GanSequence, type Loss } from "./ganSequence";

type Info = { battery?: number; firmware?: string; name?: string };
export function useDrill(save: (a: Attempt) => void) {
  const current = useRef<Drill | null>(null);
  const sequence = useRef<GanSequence | null>(null);
  const latestGyro = useRef<number[]>(undefined);
  const pending = useRef<Drill | null>(null);
  const adapter = useRef<Adapter | null>(null);
  const [info, setInfo] = useState<Info>({});
  const [gyro, setGyro] = useState<number[]>();
  const [origin, center] = useState<number[]>();
  const [connecting, busy] = useState(false);
  const [message, setMessage] = useState<
    "wait" | Loss | "unsolved" | "error" | "disconnect" | "refused" | null
  >(null);
  const [, refresh] = useReducer((n) => n + 1, 0);
  const generation = useRef(0);
  function stopSequence() {
    sequence.current?.close();
    sequence.current = null;
  }
  function close() {
    generation.current++;
    stopSequence();
    const d = current.current;
    if (d?.moves.length && !d.result) {
      const a = d.interrupt("cancel");
      if (a) save(a);
    }
    adapter.current?.close();
    adapter.current = null;
    current.current = null;
    pending.current = null;
    setInfo({});
    latestGyro.current = undefined;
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
        latestGyro.current = e.q;
        if (!d.calibration) {
          center((previous) => previous ?? e.q);
          setGyro(e.q);
        }
        return;
      case "info":
        setInfo((prev) => ({ ...prev, ...e }));
        return;
      case "disconnect":
        stopSequence();
        row = d.interrupt("disconnect");
        generation.current++;
        pending.current = null;
        adapter.current?.close();
        adapter.current = null;
        setMessage("disconnect");
        break;
      case "state":
        if (!d.synced) {
          if (pending.current !== d) return;
          if (e.state === solved) confirm(e.serial);
          else setMessage("unsolved");
        } else sequence.current?.receive(e);
        break;
      case "turn":
        if (!d.synced) return;
        if (d.source === "gan") {
          const calibrating = !!d.calibration;
          sequence.current?.receive(e);
          if (calibrating && !d.calibration) resetGyro();
        } else {
          row = d.feed(e.event);
          if (!d.synced) setMessage(d.calibration ? "calibration" : "gap");
        }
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
  function resetGyro() {
    center(latestGyro.current);
    setGyro(latestGyro.current);
  }
  function resync(strict: boolean, auf: boolean) {
    stopSequence();
    const d = new Drill("gan", strict, auf);
    current.current = d;
    pending.current = d;
    d.synced = false;
    setMessage("wait");
    void adapter.current?.sync().catch(() => {
      if (pending.current === d) setMessage("error");
    });
    refresh();
  }
  function confirm(serial?: number) {
    const d = pending.current;
    if (!d) return;
    pending.current = null;
    d.serial = serial;
    d.synced = true;
    d.startCalibration();
    sequence.current = new GanSequence(
      d,
      save,
      setMessage,
      () => {
        void adapter.current?.requestState?.().catch(() => {});
      },
      refresh,
    );
    setMessage(null);
    refresh();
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
    recenter: resetGyro,
    connecting,
    message,
    close,
    simulate,
    connect,
    move,
    resync,
    confirm: () => confirm(),
    calibrate: () => {
      current.current?.startCalibration();
      refresh();
    },
    skipCalibration: () => {
      current.current?.skipCalibration();
      resetGyro();
      refresh();
    },
    repeat,
  };
}
