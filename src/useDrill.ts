import { useRef, useReducer, useState } from "react";
import {
  type Adapter,
  connectGan,
  type SensorEvent,
  Simulator,
} from "./adapters";
import { Drill, type Attempt } from "./training";
import { solved } from "./cube";
import { extract } from "./cubies";
import type { Task } from "./catalog";
import { useRoute } from "./useRoute";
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
  useRoute(current.current, refresh);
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
          try {
            extract(e.state);
          } catch {
            setMessage("unsolved");
            return;
          }
          confirm(e.serial, e.state);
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
  function simulate(strict: boolean, auf: boolean, task: Task) {
    close();
    current.current = new Drill("sim", strict, auf, task);
    adapter.current = new Simulator(receive);
    refresh();
  }
  async function connect(
    strict: boolean,
    auf: boolean,
    task: Task,
    mac: string,
  ) {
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
      resync(strict, auf, task);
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
  function resync(strict: boolean, auf: boolean, task: Task) {
    stopSequence();
    const d = new Drill("gan", strict, auf, task);
    current.current = d;
    pending.current = d;
    d.synced = false;
    setMessage("wait");
    void adapter.current?.sync().catch(() => {
      if (pending.current === d) setMessage("error");
    });
    refresh();
  }
  function confirm(serial?: number, state = solved) {
    const d = pending.current;
    if (!d) return;
    pending.current = null;
    d.serial = serial;
    d.synced = true;
    if (state === solved) d.startCalibration();
    else {
      d.startAt(state, performance.now());
      resetGyro();
    }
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
  function repeat(task?: Task) {
    const d = current.current;
    if (!d) return;
    if (d.moves.length && !d.result) {
      const a = d.interrupt("cancel");
      if (a) save(a);
    }
    if (d.source === "sim" && !d.synced)
      simulate(d.strict, d.auf, task ?? d.task);
    else if (!d.synced) resync(d.strict, d.auf, task ?? d.task);
    else {
      d.repeat(performance.now(), task);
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
    retry: () => {
      current.current?.replan();
      refresh();
    },
  };
}
