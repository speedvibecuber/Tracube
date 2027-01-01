import { Orientation } from "./Cube";
import { GanPairing, type PairingHelp } from "./pairing";
import { useLayoutEffect, useRef, useReducer, useState } from "react";
import {
  type Adapter,
  connectGan,
  type SensorEvent,
  Simulator,
} from "./adapters";
import { Drill, type Attempt } from "./training";
import { solved } from "./cube";
import { extract } from "./cubies";
import { freeId, type Task } from "./catalog";
import { useRoute } from "./useRoute";
import { GanSequence } from "./ganSequence";

type Info = { battery?: number; firmware?: string; name?: string };
export function useDrill(
  onSave: (a: Attempt) => void,
  surface: "timer" | "exercise" | "suspended" | null,
  onLoss: (timed: boolean) => void,
  correctTiming: (attempt: Attempt) => void,
) {
  // Bluetooth handlers live longer than any selected session or round.
  const sink = useRef(onSave);
  useLayoutEffect(() => {
    sink.current = onSave;
  });
  const save = (a: Attempt) => sink.current(a);
  const current = useRef<Drill | null>(null);
  const sequence = useRef<GanSequence | null>(null);
  const latestGyro = useRef<number[]>(undefined);
  const pending = useRef<Drill | null>(null);
  const adapter = useRef<Adapter | null>(null);
  const pairing = useRef<GanPairing | null>(null);
  const [help, setHelp] = useState<PairingHelp | null>(null);
  const readTimeout = useRef<ReturnType<typeof setTimeout>>(undefined);
  const [info, setInfo] = useState<Info>({});
  const gyroFrame = useRef<number>(0);
  const [gyro] = useState(() => new Orientation());
  const originSet = useRef(false);
  const [origin, center] = useState<number[]>();
  const [connecting, busy] = useState(false);
  const [message, setMessage] = useState<
    | "wait"
    | "simulation"
    | "unsolved"
    | "error"
    | "disconnect"
    | "refused"
    | null
  >(null);
  const [, refresh] = useReducer((n) => n + 1, 0);
  useRoute(current.current, refresh);
  const generation = useRef(0);
  const live = current.current;
  const active =
    (surface === "suspended" && live?.source === "sim") ||
    surface === (live?.task.id === freeId ? "timer" : "exercise");
  useLayoutEffect(() => {
    if (!live) return;
    if (!active && !surface && live.source === "sim") return close();
    if (live.synced && live.paused === active) {
      const interrupted = live.setPaused(!active, performance.now());
      if (active && latestGyro.current) {
        originSet.current = true;
        center((previous) => previous ?? latestGyro.current);
        gyro.set(latestGyro.current);
      }
      if (interrupted) save(interrupted);
      refresh();
    }
  }, [active, surface, live, live?.synced]);
  function stopSequence() {
    cancelAnimationFrame(gyroFrame.current);
    gyroFrame.current = 0;
    clearTimeout(readTimeout.current);
    sequence.current?.close();
    sequence.current = null;
  }
  function close() {
    generation.current++;
    pairing.current?.cancel();
    pairing.current = null;
    setHelp(null);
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
    gyro.set(undefined);
    center(undefined);
    originSet.current = false;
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
        // LiveCube schedules its own draw with the latest quaternion. Do not
        // put a second frame between the radio event and the canvas.
        if (d.task.id === freeId && !d.calibration && !d.paused) {
          if (!originSet.current) {
            center(e.q);
            originSet.current = true;
          }
          gyro.set(e.q);
          return;
        }
        // Coalesce only the camera updates. Every MOVE still gets its own
        // timestamp and is processed immediately, even in a hidden tab.
        if (!d.calibration && !d.paused && !gyroFrame.current) {
          gyroFrame.current = requestAnimationFrame(() => {
            gyroFrame.current = 0;
            if (d !== current.current || d.calibration || d.paused) return;
            if (!originSet.current) {
              center(e.q);
              originSet.current = true;
            }
            gyro.set(latestGyro.current);
          });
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
        // Confirmation, recovery and loss already refresh when they change
        // the drill. Routine identical snapshots require no render.
        return;
      case "turn":
        if (!d.synced) return;
        if (d.source === "gan") {
          const calibrating = !!d.calibration;
          sequence.current?.receive(e);
          if (calibrating && !d.calibration) resetGyro();
        } else {
          row = d.feed(e.event);
          if (!d.synced) setMessage("simulation");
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
  async function connect(strict: boolean, auf: boolean, task: Task) {
    close();
    const token = generation.current;
    busy(true);
    try {
      if (!isSecureContext || !navigator.bluetooth) throw Error();
      const setup = new GanPairing(setHelp);
      pairing.current = setup;
      const device = await connectGan((e) => {
        if (token === generation.current) receive(e);
      }, setup.provide);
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
    originSet.current = !!latestGyro.current;
    center(latestGyro.current);
    gyro.set(latestGyro.current);
  }
  function resync(strict: boolean, auf: boolean, task: Task) {
    stopSequence();
    const d = new Drill("gan", strict, auf, task);
    d.alignSensor(current.current ?? undefined);
    d.paused = current.current?.paused ?? false;
    current.current = d;
    pending.current = d;
    d.synced = false;
    setMessage("wait");
    readTimeout.current = setTimeout(() => {
      if (pending.current === d) setMessage("error");
    }, 6000);
    void adapter.current?.sync().catch(() => {
      if (pending.current === d) setMessage("error");
    });
    refresh();
  }
  function confirm(serial?: number, state = solved) {
    const d = pending.current;
    if (!d) return;
    clearTimeout(readTimeout.current);
    if (serial !== undefined) pairing.current?.verified();
    pending.current = null;
    d.serial = serial;
    d.synced = true;
    d.startAt(state, performance.now());
    resetGyro();
    sequence.current = new GanSequence(
      d,
      save,
      () => {
        if (current.current !== d || !adapter.current) return;
        onLoss(d.result?.status === "lost" && d.moves.length > 0);
        resync(d.strict, d.auf, d.task);
      },
      () => {
        void adapter.current?.requestState?.().catch(() => {});
      },
      refresh,
      correctTiming,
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
    if (d.source === "sim" && !d.synced)
      simulate(d.strict, d.auf, task ?? d.task);
    else if (!d.synced) resync(d.strict, d.auf, task ?? d.task);
    else {
      const priorFrame = d.sensorFaces;
      const cancelled = d.restart(performance.now(), task);
      if (priorFrame !== d.sensorFaces) resetGyro();
      if (cancelled) save(cancelled);
      refresh();
    }
  }
  return {
    d: current.current,
    info,
    gyro,
    origin,
    stop: () => {
      const row = current.current?.stop(performance.now());
      if (row) {
        save(row);
        refresh();
      }
    },
    recenter: resetGyro,
    declareSolved: () => {
      current.current?.declareSolved(performance.now());
      resetGyro();
      refresh();
    },
    connecting,
    help,
    forget: () => pairing.current?.forget(),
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
      current.current?.skipCalibration(performance.now());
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
