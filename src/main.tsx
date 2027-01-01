import { classifyLead } from "./workouts";
import { Account, useAccount } from "./Account";
import { ProfileCard } from "./ProfileCard";
import { account, keyFor } from "./account";
import { Play as HistoryPlay, Trophy } from "lucide-react";
import { mobileChoice } from "./phoneCases";
import { standardSolves } from "./profile";

import { armAudio, cue } from "./sound";
import { History as HistoryIcon, Scan } from "lucide-react";
import { Activity } from "react";
import { useSolveHistory } from "./useSolveHistory";
import { ScrambleReview } from "./ScrambleReview";
import { Screen, isEditor, routes, useNavigation } from "./Navigation";
import { useBattle, BattleLobby } from "./Battle";
import {
  FocusSwitch,
  ResultActions,
  Inspection,
  Sessions,
  SessionButton,
} from "./ClockTools";
import { Sync } from "./Sync";
import { sessions } from "./storage";
import { inspectionPenalty } from "./timer";
import { AnimationEnabled } from "./Cube";
import {
  ArrowLeft as CloseSettings,
  Swords,
  Palette,
  Database,
  Search,
} from "lucide-react";
import { ExportCsv } from "./Stats";
import { LiveCube } from "./LiveCube";
import { Eye } from "./Eye";
import { Academy } from "./Academy";
import { Progress } from "./Progress";
import { useSession, EventIcon, EventMenu } from "./Session";
import {
  eventNames,
  eventOf,
  isEvent,
  events,
  manualFor,
  localCube,
  type EventID,
} from "./events";
import { triggers } from "./storage";
import { initialTriggers } from "./triggers";
import { Sequence, TriggerEditor } from "./Triggers";
import { Parentheses } from "lucide-react";
import { Vision } from "./Vision";
import { ScanEye } from "lucide-react";

import { dailyScramble } from "./cube";
import { CalendarDays } from "lucide-react";
import { caseLabel, infiniteId, standard, infiniteTask } from "./infinite";
import { FlowOptions, InfinitePanel, FlowReview } from "./InfinitePanel";
import { Infinity as Loop } from "lucide-react";

import { sameSeries } from "./cfop";
import { FocusLabel } from "./Focus";
import { createRoot } from "react-dom/client";
import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { useLiveQuery } from "dexie-react-hooks";
import {
  Timer,
  LayoutDashboard,
  PanelsTopLeft,
  ChevronRight,
  LibraryBig,
  ChartNoAxesCombined,
  Bluetooth,
  SlidersHorizontal,
  UserRound,
  Box,
  ChevronDown,
  Shuffle,
  Copy,
  Check,
  History,
  Plus,
  Maximize,
  Minimize,
  RotateCcw,
  Target,
  X,
  Keyboard,
  Play,
  Repeat2,
  Download,
  Upload,
} from "lucide-react";
import { apply, faces, scramble, solved } from "./cube";
import {
  defaultId,
  freeId,
  freeTask,
  findCase,
  allCases,
  type Task,
} from "./catalog";
import {
  forCase,
  variantKey,
  variantLabel,
  personalVariant,
  twoLook,
} from "./variants";
import { customTask, caseName, groupTasks } from "./custom";
import { Learning, CaseStatus } from "./Learning";
import { Library } from "./Library";
import { PairingPanel } from "./PairingHelp";
import { Guide } from "./Guide";
import { Cube, CubeModel, YellowTop } from "./Cube";
import { Desk, ModelPicker, WidgetEditor } from "./Desk";
import {
  readLayouts,
  preview as isPreview,
  type Layouts,
  type Widget,
} from "./layout";
import { CalibrationGuide } from "./CalibrationGuide";
import { format } from "./timer";
import { timedAttempt } from "./timing";
import { time, average, eligible, timingIssue } from "./analysis";
import {
  attempts,
  backup,
  restore,
  variants,
  customCases,
  studyGroups,
  learning,
  setLevel,
  type Level,
} from "./storage";
import type { Attempt } from "./training";
import { useDrill } from "./useDrill";
import { useTimer } from "./useTimer";
import { bindings, readBindings, Shortcuts, labelKey } from "./Shortcuts";
import { sectionTask } from "./splits";
import { Replay } from "./Replay";
import { Mark, Trace } from "./Sillage";

import { RecordBurst } from "./RecordBurst";
import "./style.css";
import "./silk.css";

import "./mist.css";
import "./studio.css";
import "./desk.css";
import { LocalPicker, LocalBackdrop } from "./Backdrop";
import { accentPair, fonts, palettes } from "./appearance";
import "./finish.css";
import "./session.css";
import "./study.css";
import "./workspace.css";
import "./panels.css";
import "./night.css";
import "./desktop.css";
import "./polish.css";
import "./finish65.css";

const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
function subscribeMotion(listener: () => void) {
  reducedMotion.addEventListener("change", listener);
  return () => reducedMotion.removeEventListener("change", listener);
}

const defaults = {
  lang: "fr",
  theme: "dark",
  accent: "#6949e6",
  glass: true,
  gradient: "aurora",
  sounds: true,
  records: true,
  alerts: true,
  cardOpacity: 86,
  cardBlur: 16,
  inspection: true,
  sessionId: "",
  sky: "plain",
  event: "333" as EventID,
  multiCount: 3,
  uiFont: "sora",
  clockFont: "sora",
  intensity: 100,
  fillPhoto: false,

  cubeModel: "speed",
  sceneryVersion: 2,
  infinite: standard,
  nickname: "",
  waves: true,
  motion: "on",
  delay: 300,
  keys: bindings,
  strict: false,
  auf: false,
};
const base = import.meta.env.BASE_URL;
function Clock({ start, value }: { start?: number; value: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const display = format(value);
  useLayoutEffect(() => {
    const node = ref.current;
    if (start === undefined || !node) return;
    // A queued frame belongs only to the live span. It must never write
    // over the measured result when React switches to the stopped clock.
    // Keep both text nodes in place. Replacing children every centisecond
    // invalidates layout selectors all the way up to the dashboard.
    const seconds = node.children[0].firstChild as Text;
    const decimals = node.children[2].firstChild as Text;
    let frame = 0,
      places = 0;
    const tick = () => {
      const next = format(performance.now() - start);
      if (places !== next.length) {
        places = next.length;
        node.style.setProperty("--places", String(places));
      }
      const [whole, fraction] = next.split(".");
      if (seconds.data !== whole) seconds.data = whole;
      if (decimals.data !== fraction) decimals.data = fraction;
      frame = requestAnimationFrame(tick);
    };
    tick();
    return () => cancelAnimationFrame(frame);
  }, [start]);
  return start === undefined ? (
    <span
      key="result"
      style={{ "--places": display.length } as React.CSSProperties}
    >
      {display.includes(".") ? (
        <>
          <b>{display.split(".")[0]}</b>
          <i>.</i>
          <b>{display.split(".")[1]}</b>
        </>
      ) : (
        display
      )}
    </span>
  ) : (
    <span className="liveTime" key="live" ref={ref}>
      <b>0</b>
      <i>.</i>
      <b>00</b>
    </span>
  );
}

function Dialog({
  title,
  children,
  close,
}: {
  title: string;
  children: ReactNode;
  close: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current!;
    el.showModal();
    return () => el.close();
  }, []);
  return (
    <dialog
      aria-label={title}
      ref={ref}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <div className="dialogBody">
        <div className="row">
          <h2>{title}</h2>
          <button aria-label="×" onClick={close}>
            <X />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}

function App() {
  const [prefs, setPrefs] = useState<typeof defaults>(() => {
    const saved = JSON.parse(
      localStorage.getItem(keyFor("tracube.options")) || "{}",
    );
    const motion =
      saved.motion === false || saved.motion === "off"
        ? "off"
        : saved.motion === true || saved.motion === "on"
          ? "on"
          : saved.motion === "system" || reducedMotion.matches
            ? "system"
            : defaults.motion;
    const sky = saved.sky === "personal" ? "personal" : "plain";
    const accent =
      !saved.sceneryVersion &&
      ((saved.sky === "galaxy" && saved.accent === "#8ed8ff") ||
        (saved.sky === "silk" && saved.accent === "#ffa775"))
        ? defaults.accent
        : (saved.accent ?? defaults.accent);
    return {
      ...defaults,
      ...saved,
      keys: readBindings(saved.keys, saved.key),
      event: isEvent(saved.event) ? saved.event : "333",
      multiCount:
        Number.isInteger(saved.multiCount) &&
        saved.multiCount >= 2 &&
        saved.multiCount <= 100
          ? saved.multiCount
          : 3,
      sky,
      gradient:
        saved.gradient ??
        (!saved.accent || accent === defaults.accent ? "aurora" : ""),
      accent,
      motion,
      sceneryVersion: 2,
    };
  });
  const { lang, theme, accent, delay, keys, strict, auf } = prefs;
  useEffect(() => {
    if (!prefs.sounds && !prefs.records && !prefs.alerts) return;
    window.addEventListener("pointerdown", armAudio, true);
    window.addEventListener("keydown", armAudio, true);
    return () => {
      window.removeEventListener("pointerdown", armAudio, true);
      window.removeEventListener("keydown", armAudio, true);
    };
  }, [prefs.sounds, prefs.records, prefs.alerts]);
  const sky = prefs.sky;
  const [layouts, setLayouts] = useState(readLayouts);
  function saveLayouts(next: Layouts) {
    setLayouts(next);
    try {
      localStorage.setItem("tracube.widgets", JSON.stringify(next));
    } catch {
      notify(t("Disposition non enregistrée", "Layout could not be saved"));
    }
  }

  const reduced = useSyncExternalStore(
    subscribeMotion,
    () => reducedMotion.matches,
  );
  const motion =
    prefs.motion === "on" || (prefs.motion === "system" && !reduced);
  function change(p: Partial<typeof defaults>) {
    const next = { ...prefs, ...p };
    localStorage.setItem(keyFor("tracube.options"), JSON.stringify(next));
    setPrefs(next);
  }
  const t = (fr: string, en: string) => (lang === "fr" ? fr : en);
  const battle = useBattle();
  const inLobby = ["waiting", "connecting", "live"].includes(battle.state);
  const {
    page,
    view,
    id: recordId,
    popup,
    parentView,
    modal,
    open,
    back,
    navigate,
    setPopup,
  } = useNavigation(inLobby);

  const [prefTab, setPrefTab] = useState(0);
  const prefJump = useRef<number | undefined>(undefined);
  useEffect(() => {
    if (page !== 4) setPrefTab(0);
  }, [page]);
  const [focus, setFocus] = useState(false);
  const previous = useRef(0);
  function settingsPage() {
    if (page === 4) go(view ? 4 : previous.current);
    else {
      previous.current = page;
      go(4);
    }
  }
  const [practiceTask, practiceChoice] = useState<Task>(() =>
    page === 1 && new URLSearchParams(location.search).get("atelier") === "f2l"
      ? infiniteTask(prefs.infinite)
      : findCase(),
  );

  const logoClicks = useRef<number[]>([]);
  const [selectedAttempt, select] = useState<Attempt>();
  useEffect(() => {
    if (view !== "detail") select(undefined);
  }, [view]);
  const [step, seekMix] = useState<number>();
  const [timerCase, setTimerCase] = useState<Task>();
  const event = timerCase ? "333" : prefs.event;
  const session = useSession(event, prefs.multiCount);
  const { shuffle } = session;
  const match = battle.round;
  const gan = match?.mix ?? session.gan;
  useEffect(() => {
    if (match) {
      show(undefined);
      open(null);
      go(0);
    }
  }, [match?.mix]);
  useEffect(() => {
    if (battle.state === "error") open("battle");
  }, [battle.state]);

  const mix = match?.mix ?? timerCase?.scramble ?? session.mix;
  const rules = useLiveQuery(() => triggers.get("order")) ?? initialTriggers;
  const [last, show] = useState<Attempt>();
  const [pending, holdScore] = useState<number>();
  const scored = event === "333fm" || event === "333mbf";
  function changeEvent(id: EventID) {
    if (id !== event || timerCase) {
      setTimerCase(undefined);
      chooseGroup(undefined);
      change({ event: id });
      show(undefined);
      seekMix(undefined);
    }
    open(null);
  }

  const [copied, copy] = useState(false),
    [camera, reset] = useState(0);
  const [notice, notify] = useState(""),
    [deleted, undo] = useState<Attempt>();
  const [fullscreen, setFullscreen] = useState(
    Boolean(document.fullscreenElement),
  );
  useEffect(() => {
    function sync() {
      setFullscreen(Boolean(document.fullscreenElement));
    }
    document.addEventListener("fullscreenchange", sync);
    return () => document.removeEventListener("fullscreenchange", sync);
  }, []);
  const [selection, setSelection] = useState<Task>(() =>
    page === 1 && new URLSearchParams(location.search).get("atelier") === "f2l"
      ? infiniteTask(prefs.infinite)
      : findCase(),
  );
  const study =
    selection.id === freeId || selection.flow || selection.section
      ? findCase()
      : selection;
  const progress = useLiveQuery(() => learning.toArray());
  const levels = useMemo(
    () => new Map(progress?.map((r) => [r.id, r.level])),
    [progress],
  );
  const level = (id: string) => levels.get(id) ?? "new";
  async function mark(ids: string[], value: Level) {
    try {
      await setLevel(ids, value);
      return true;
    } catch {
      notify(t("Statut non enregistré", "Could not save status"));
      return false;
    }
  }
  const personal = useLiveQuery(() => variants.toArray());
  const cases = useLiveQuery(() => customCases.toArray());
  const groups = useLiveQuery(() => studyGroups.toArray());
  const tasks = useMemo(
    () => [
      ...allCases,
      ...(cases ?? []).flatMap((entry) => customTask(entry) ?? []),
    ],
    [cases],
  );
  const predictionLeads = useMemo(() => {
    const leads = tasks.filter(
      (item) =>
        levels.get(item.id) === "learned" &&
        (item.family === "OLL" || item.family === "F2L"),
    );
    for (const variant of personal ?? []) {
      const candidate = personalVariant(variant);
      if (candidate?.family === "OLL" || candidate?.family === "F2L")
        leads.push(candidate);
    }
    for (const item of tasks)
      if (item.custom) {
        const match = classifyLead(item);
        if (match) leads.push(match);
      }
    return leads;
  }, [levels, tasks, personal]);
  const exerciseOptions = useMemo(
    () =>
      [
        "Cross",
        "X-Cross",
        "F2L",
        "PLL",
        "OLL",
        ...(tasks.length > allCases.length ? ["custom"] : []),
      ].map((family) => (
        <optgroup
          key={family}
          label={
            family === "custom"
              ? lang === "fr"
                ? "Mes cas"
                : "My cases"
              : family
          }
        >
          {tasks
            .filter((item) => item.family === family)
            .map((item) => (
              <option key={item.id} value={item.id}>
                {caseName(item)}
              </option>
            ))}
        </optgroup>
      )),
    [tasks, lang],
  );
  const [groupId, chooseGroup] = useState<string>();
  // A replay can refer to an edited or deleted case. Only the current
  // version should ever be editable from the library.
  const libraryTask = study.custom
    ? (tasks.find((item) => item.id === study.id) ?? study)
    : study;
  const free = useMemo(() => freeTask(gan), [gan]);
  const timerTask = timerCase ?? free;
  const choice =
    page === 0
      ? timerTask
      : page === 1
        ? practiceTask
        : selection.id === freeId
          ? study
          : selection;
  const stored = useLiveQuery(() =>
    attempts.orderBy("date").reverse().toArray(),
  );
  const selected = useMemo(() => {
    if (view !== "detail") return;
    const saved = stored?.find((a) => a.id === recordId);
    return saved
      ? timedAttempt(saved)
      : selectedAttempt?.id === recordId
        ? selectedAttempt
        : undefined;
  }, [recordId, view, selectedAttempt, stored]);
  const named = useLiveQuery(() => sessions.orderBy("created").toArray());
  const globalSolves = useMemo(
    () => standardSolves(stored?.map(timedAttempt) ?? []),
    [stored],
  );
  const sessionId = prefs.sessionId;
  const all = useMemo(
    () =>
      stored
        ?.filter((a) => (a.sessionId ?? "") === sessionId)
        .map(timedAttempt) ?? [],
    [stored, sessionId],
  );
  const sessionButton = (
    <SessionButton
      current={named?.find((s) => s.id === sessionId)}
      open={() => open("sessions")}
      t={t}
    />
  );
  const inspection =
    prefs.inspection &&
    !["333bf", "444bf", "555bf", "333mbf", "333fm"].includes(event);

  const eventRows = useMemo(
    () => all.filter((a) => eventOf(a) === event),
    [all, event],
  );
  const { manual, series, regular } = useMemo(() => {
    const manual = eventRows.filter((a) => manualFor(a, event));
    const groups = new Map<string, Attempt[]>();
    for (const a of eventRows) {
      if ((!a.caseId && a.source !== "gan") || !eligible(a)) continue;
      const id =
        (a.source === "gan" ? "gan" : "manual") +
        "|" +
        (a.caseId ?? defaultId) +
        "|" +
        variantKey(a);
      if (!groups.has(id)) groups.set(id, []);
      groups.get(id)!.push(a);
    }

    const regular = eventRows.filter(
      (a) => eligible(a) && (manualFor(a, event) || a.caseId === freeId),
    );
    const series = [
      ...(regular.length > manual.length && manual.length
        ? [
            {
              key: "regular",
              label: eventNames[event] + t(" · Tous", " · All"),
              list: regular,
            },
          ]
        : []),
      {
        key: "manual",
        label:
          eventNames[event] + " · " + (lang === "fr" ? "Manuel" : "Manual"),
        list: manual,
      },
      ...Array.from(groups, ([key, list]) => {
        const a = list[0];
        const id =
          a?.section?.name ?? a?.custom?.name ?? a?.caseId ?? defaultId;
        return {
          key: a.caseId === freeId ? "free" : key,
          label:
            id +
            (a?.variant ? " · " + variantLabel(a, t) : "") +
            (a.source === "gan" ? " · GAN" : t(" · Manuel", " · Manual")),
          list,
        };
      }),
    ];
    return { manual, series, regular };
  }, [eventRows, event, lang]);
  const [submitted, setSubmitted] = useState<string>();
  const [savingEntry, setSavingEntry] = useState(false);
  async function save(a: Attempt) {
    try {
      if (sessionId) a.sessionId = sessionId;
      if (
        page === 0 &&
        (a.source === "gan" || a.source === "sim") &&
        (a.status === "ok" || a.status === "strict")
      ) {
        if (inspection && !a.manualStop && a.reaction !== undefined)
          a.penalty = inspectionPenalty(a.reaction);
        show(a);
      }
      if (
        page === 0 &&
        match &&
        (a.source === "gan" || a.source === "keyboard")
      )
        battle.submit(a);
      await attempts.add(a);
      if (a.source !== "sim" && a.status === "ok" && !a.assisted)
        setSubmitted(a.id);
      return true;
    } catch {
      notify(t("Échec de la sauvegarde locale", "Local save failed"));
      return false;
    }
  }
  async function manualSave(
    ms: number,
    source: "entry" | "keyboard",
    score?: number,
    penalty: Attempt["penalty"] = "ok",
  ) {
    if (!mix.length) return;
    if (scored && score === undefined) {
      holdScore(ms);
      open("entry");
      return;
    }
    const a: Attempt = {
      id: crypto.randomUUID(),
      date: Date.now(),
      source,
      ...(timerCase && {
        caseId: timerCase.id,
        variant: timerCase.variant,
        phoneIndex: timerCase.phoneIndex,
        personal: timerCase.personal,
        custom: timerCase.custom,
      }),
      ms,
      penalty,
      moves: [],
      event,
      score,
      multi: event === "333mbf" ? session.batch : undefined,
      initial: localCube(event) ? apply(mix) : solved,
      scramble: mix,
      status: "ok",
      clock: "manual",
    };
    // The live clock stops immediately. For typed entries, confirmation
    // must mean the write has finished, even if the user reloads right away.
    if (source === "keyboard" && !scored) {
      show(a);
      void save(a);
    } else {
      setSavingEntry(true);
      const saved = await save(a);
      setSavingEntry(false);
      if (!saved) return;
      show(a);
      setPopup((current) => (current === "entry" ? null : current));
      if (view === "history") back();
    }
    holdScore(undefined);
    if (!timerCase && !match) session.generate();
  }
  const [browse, setBrowse] = useState(false);
  const items = layouts[layouts.current];
  const sensorEnabled =
    event === "333" && items.some((w) => w.id === "connected" && w.visible);
  const surface = match?.mine
    ? null
    : page === 0 && sensorEnabled
      ? timerCase
        ? "exercise"
        : "timer"
      : page === 1 && !browse
        ? "exercise"
        : null;
  function enableTracking() {
    saveLayouts({
      ...layouts,
      [layouts.current]: items.map((w) =>
        w.id === "connected" ? { ...w, visible: true, minimized: false } : w,
      ),
    });
  }

  useEffect(() => {
    if (page !== 1) setBrowse(false);
    else if (timerCase) {
      setBrowse(true);
      setTimerCase(undefined);
      show(undefined);
    }
  }, [page]);
  const device = useDrill(
    save,
    view ? "suspended" : surface,
    (timed) =>
      notify(
        timed
          ? t(
              "Relecture automatique du cube · Essai interrompu hors records",
              "Reading the cube again · Interrupted attempt excluded",
            )
          : t("Relecture automatique du cube…", "Reading the cube again…"),
      ),
    ({ id, clock, ms, moves }) => {
      const patch = { clock, ms, moves };
      show((prev) => (prev?.id === id ? { ...prev, ...patch } : prev));
      select((prev) => (prev?.id === id ? { ...prev, ...patch } : prev));
      void attempts
        .update(id, patch)
        .catch(() =>
          notify(t("Échec de la sauvegarde locale", "Local save failed")),
        );
    },
  );
  const { d, info, message } = device;
  const smart =
    page === 0 &&
    sensorEnabled &&
    d?.synced &&
    d.task.id === timerTask.id &&
    variantKey(d.task) === variantKey(timerTask)
      ? d
      : null;
  const exercise =
    page === 1 && surface === "exercise" && d?.task.id !== freeId;
  const trained = exercise || !!smart;
  // Only a smart 3×3 on the timer owns the keyboard and the live clock.
  // Pausing the widget keeps the transport alive for the next session.
  useLayoutEffect(() => {
    if (page !== 0 || !d?.synced || event !== "333") return;
    if (timerCase) {
      if (sensorEnabled && !smart) device.repeat(timerCase);
      return;
    }
    if (d.task.id !== freeId && (d.source === "gan" || sensorEnabled)) {
      enableTracking();
      device.repeat(free);
    } else if (smart && d.task.scramble.join(" ") !== gan.join(" ")) {
      device.repeat(free);
    }
  }, [page, d, d?.synced, event, gan, timerCase, sensorEnabled, !!smart]);

  const timer = useTimer(
    !mix.length ||
      !!modal ||
      page !== 0 ||
      !!smart ||
      (inLobby && (!match || !!match.mine)),
    delay,
    keys.timer,
    (ms, penalty) => manualSave(ms, "keyboard", undefined, penalty),
    inspection,
  );
  const { phase } = timer;
  const running = phase === "run",
    active = phase !== "idle" || timer.inspecting !== undefined;
  const solving = trained && !!d?.moves.length && !d.result && !d.paused;
  const countdown = useRef<HTMLSpanElement>(null);
  const inspecting =
    smart && !smart.calibration && !smart.moves.length && inspection
      ? smart.readyAt
      : timer.inspecting;
  const isolate =
    !view && page === 0 && (focus || (solving && smart?.source === "gan"));
  const stopConnected = solving && smart?.source === "gan" && !modal;
  useLayoutEffect(() => {
    if (!smart?.synced || !smart.result || match) return;
    if (timerCase) device.repeat(timerCase);
    else {
      const next = scramble();
      shuffle(next);
      device.repeat(freeTask(next));
    }
  }, [smart, smart?.result, timerCase, match?.mix]);
  useLayoutEffect(() => seekMix(undefined), [mix, active, page, sky]);
  const [showHint, hint] = useState(false);
  useEffect(() => {
    if (!d?.synced || !trained || d.readyAt === undefined) hint(false);
  }, [d, d?.synced, trained, d?.readyAt]);
  const keyLabel = labelKey(keys.timer, t);
  const repeatKey = labelKey(keys.repeat, t);
  const labels = [
    t("Chrono", "Timer"),
    t("Entraînement", "Training"),
    t("Bibliothèque", "Library"),
    t("Progression", "Progress"),
  ];
  const sources = {
    entry: t("Saisie", "Entry"),
    keyboard: t("Clavier", "Keyboard"),
    sim: t("Simulateur", "Simulator"),
    gan: "GAN",
  };
  const statuses = {
    ok: t("Validé", "Complete"),
    strict: t("Séquence refusée", "Sequence rejected"),
    lost: t("Désynchronisé", "Out of sync"),
    disconnect: t("Déconnecté", "Disconnected"),
    cancel: t("Interrompu", "Interrupted"),
  };
  const errors = {
    wait: t("Lecture du cube…", "Reading cube…"),

    unsolved: t(
      "État du cube invalide. Relisez le cube sans bouger les faces.",
      "Invalid cube state. Hold the faces still and read the cube again.",
    ),
    refused: t(
      "Sélection annulée. Vous pouvez réessayer.",
      "Selection cancelled. You can try again.",
    ),
    error: t(
      "Connexion ou lecture impossible. Vérifiez Bluetooth, le modèle et les autorisations dans Chrome sur HTTPS ou localhost.",
      "Cannot connect or read. Check Bluetooth, your model and Chrome permissions on HTTPS or localhost.",
    ),
    simulation: t(
      "Relancez le simulateur pour reprendre.",
      "Restart the simulator to continue.",
    ),
    disconnect: t(
      "Cube déconnecté. Reconnectez-le pour reprendre.",
      "Cube disconnected. Reconnect to resume.",
    ),
  };
  function daily() {
    shuffle(dailyScramble());
    open(null);
    notify(
      t("Mélange du jour", "Daily scramble") +
        " · " +
        new Date().toISOString().slice(0, 10),
    );
  }
  const titles = {
    widgets: "Widgets",
    panels: t("Panneaux", "Panels"),
    vision: t("Repérage", "Piece tracking"),
    flow: infiniteId,
    connect: t("Connexion au cube", "Cube connection"),
    sessions: "Sessions",
    battle: t("Duel en ligne", "Online battle"),
    settings: t("Réglages", "Settings"),
    cube: t("Cube 3D", "3D cube"),
    history: t("Historique", "History"),
    entry: t("Saisie manuelle", "Manual entry"),
    detail: t("Détails", "Details"),
    mode: t("Épreuve", "Event"),
    triggers: t("Groupes de mouvements", "Move groups"),
    help: t("Raccourcis", "Shortcuts"),
    profile: account
      ? t("Mon compte", "My account")
      : t("Profil local", "Local profile"),
    "new-case": t("Nouveau cas", "New case"),
    "new-group": t("Nouveau groupe", "New group"),
    case: t("Modifier le cas", "Edit case"),
    group: t("Modifier le groupe", "Edit group"),
  };
  function go(n: number) {
    if (inLobby && n !== 0) {
      open("battle");
      return;
    }
    setBrowse(false);
    navigate(n);
  }
  const task =
    page === 0
      ? timerTask
      : page === 1 && (browse || d?.task.id === freeId)
        ? choice
        : (d?.task ?? choice);
  const yellow =
    page === 2 || (page === 1 && !task.section) || (page === 0 && !!timerCase);
  const [pauseFlow, setPauseFlow] = useState(false);
  const flow = d?.flow;
  const flowPaused = !!modal || pauseFlow || !trained;
  useLayoutEffect(() => {
    flow?.pause(flowPaused, performance.now());
  }, [flow, flowPaused]);
  function chooseInfinite() {
    changeCase(infiniteTask(prefs.infinite));
    requestAnimationFrame(() =>
      document
        .querySelector(".trainingStart")
        ?.scrollIntoView({ block: "start" }),
    );
    go(1);
  }
  const visionButton = (
    <button onClick={() => open("vision")}>
      <ScanEye />
      {titles.vision}
    </button>
  );
  const activeGroup = groups?.find(
    (group) => group.id === groupId && group.ids.includes(task.id),
  );
  function simulation(item = choice) {
    if (page === 0 && timerCase && item.id === timerCase.id) enableTracking();
    if (item.id === freeId) {
      enableTracking();
      shuffle(item.scramble);
    }
    setPauseFlow(false);
    setSelection(item);
    device.simulate(strict, auf, item);
    go(item.id === freeId || (page === 0 && timerCase?.id === item.id) ? 0 : 1);
    hint(false);
  }
  async function connect() {
    if (page === 0) enableTracking();
    setSelection(choice);
    await device.connect(strict, auf, choice);
  }
  function smartScramble() {
    if (!d?.synced) return open("connect");
    enableTracking();
    if (
      d.task.id !== timerTask.id ||
      variantKey(d.task) !== variantKey(timerTask) ||
      d.task.scramble.join(" ") !== timerTask.scramble.join(" ")
    )
      device.repeat(timerTask);
    go(0);
  }
  function beginCase(item: Task, group?: string) {
    setTimerCase(item);
    changeCase(item, group);
    if (d?.synced) enableTracking();
    show(undefined);
    seekMix(undefined);
    go(0);
  }
  function changeCase(item: Task, group?: string) {
    if (item.id !== freeId && (page === 1 || item.flow || item.section))
      practiceChoice(item);
    if (page === 0 && timerCase) {
      setTimerCase(item.family === freeId ? undefined : item);
      show(undefined);
      seekMix(undefined);
    }
    setBrowse(false);
    setPauseFlow(false);
    chooseGroup(group);
    setSelection(item);
    if (item.family === freeId) shuffle(item.scramble);
    if (d?.synced) device.repeat(item);
    else if (d) d.task = item;
    hint(false);
    open(null);
  }
  function inMode(item: Task) {
    return !item.focus && !item.custom && task.variant === "two-look"
      ? twoLook(item.id)
      : item;
  }
  function nextCase() {
    if (inLobby) return;
    if (task.family === freeId) changeCase(freeTask(scramble()));
    else {
      const group = activeGroup
        ? groupTasks(activeGroup, tasks)
        : tasks.filter((c) => sameSeries(c, task));
      if (!group.length) return repeat();
      changeCase(
        inMode(
          group[(group.findIndex((c) => c.id === task.id) + 1) % group.length],
        ),
        activeGroup?.id,
      );
    }
  }
  function picker() {
    return (
      <select
        className="casePicker"
        disabled={solving}
        aria-label={t("Exercice", "Exercise")}
        value={task.id}
        onChange={(e) => {
          changeCase(
            e.target.value === infiniteId
              ? infiniteTask(prefs.infinite)
              : inMode(tasks.find((c) => c.id === e.target.value) ?? task),
            activeGroup?.ids.includes(e.target.value)
              ? activeGroup.id
              : undefined,
          );
          e.target.blur();
        }}
      >
        {page !== 0 && <option value={infiniteId}>{infiniteId}</option>}
        {task.section && <option value={task.id}>{caseName(task)}</option>}
        {task.custom && !tasks.some((c) => c.id === task.id) && (
          <option value={task.id}>{caseName(task)}</option>
        )}
        {exerciseOptions}
      </select>
    );
  }
  function trainSection(item: Task) {
    changeCase(item);
    go(1);
  }
  const [replayStart, setReplayStart] = useState(0);
  function detail(a: Attempt, n = 0) {
    if (view === "history") historyView.remember();
    setReplayStart(n);
    select(a);
    open("detail", a.id);
  }
  function repeat() {
    setPauseFlow(false);
    device.repeat();
    hint(false);
    open(null);
  }
  function practice(a: Attempt) {
    const item = a.flow
      ? infiniteTask(a.flow, a)
      : a.caseId === freeId ||
          (!a.caseId && (a.source === "keyboard" || a.source === "entry"))
        ? freeTask(a.scramble)
        : a.section
          ? sectionTask(a.scramble, a.section)!
          : a.custom
            ? customTask(a.custom)!
            : a.personal
              ? personalVariant(a.personal)!
              : a.variant === "mobile"
                ? mobileChoice(findCase(a.caseId), a.phoneIndex!)
                : a.variant === "two-look"
                  ? twoLook(a.caseId ?? defaultId)
                  : findCase(a.caseId);
    if (
      item.id !== freeId &&
      !item.flow &&
      !item.section &&
      (page !== 1 || !d?.synced)
    )
      return beginCase(item);
    if (item.id === freeId) setTimerCase(undefined);
    if (d?.result?.id === a.id && d.synced) repeat();
    else if (!d && a.source === "sim") {
      chooseGroup(undefined);
      simulation(item);
    } else changeCase(item);
    if (item.id === freeId) {
      if (d?.synced) enableTracking();
      go(0);
      if (!d && a.source !== "sim") open("connect");
    } else go(1);
  }
  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dataset.theme = theme;
    document.documentElement.dataset.motion = String(motion);
    document.documentElement.dataset.accent = accent;
    document.documentElement.style.setProperty("--accent", accentPair(accent));
  }, [lang, theme, motion, accent]);
  useEffect(() => {
    if (!trained && modal !== "connect" && device.connecting) device.close();
  }, [page, modal, device.connecting]);
  useEffect(() => {
    if (d?.source === "gan" && d.synced && modal === "connect") {
      go(d.task.id === freeId || page === 0 ? 0 : 1);
      hint(false);
    }
    // React only to a new connection. Opening the device menu must leave it open.
  }, [d?.synced, d?.source]);
  useEffect(() => {
    if (!notice && !deleted) return;
    const id = setTimeout(() => {
      notify("");
      undo(undefined);
    }, 6000);
    return () => clearTimeout(id);
  }, [notice, deleted]);
  useEffect(() => {
    function handle(e: KeyboardEvent) {
      if (
        view &&
        modal === view &&
        e.key === "Escape" &&
        !e.defaultPrevented &&
        !e.repeat &&
        !document.querySelector("dialog[open]")
      ) {
        e.preventDefault();
        back();
        return;
      }
      if (
        modal ||
        e.ctrlKey ||
        e.altKey ||
        e.metaKey ||
        e.repeat ||
        e.defaultPrevented ||
        active
      )
        return;
      if (e.code === "Escape" && page === 4) {
        settingsPage();
        return;
      }
      if (
        e.target instanceof Element &&
        e.target.closest("input,select,textarea,[contenteditable]")
      )
        return;
      if (stopConnected && (e.code === "Space" || e.code === keys.timer)) {
        e.preventDefault();
        device.stop();
        return;
      }

      if (e.code === "Escape" && focus && page === 0 && !solving) {
        setFocus(false);
        return;
      }
      if (
        page === 0 &&
        smart &&
        timerCase &&
        e.shiftKey &&
        e.code === keys.repeat &&
        !solving
      ) {
        e.preventDefault();
        nextCase();
        return;
      }
      const button =
        e.target instanceof Element &&
        e.target.closest("button:focus-visible,a:focus-visible");
      const faceKey =
        trained &&
        d?.source === "sim" &&
        !d.result &&
        faces.includes(e.key.toUpperCase());
      if (
        page === 0 &&
        !e.shiftKey &&
        !solving &&
        !faceKey &&
        !(button && ["Enter", "Space"].includes(e.code))
      ) {
        const command =
          e.code === keys.history
            ? () => open("history")
            : e.code === keys.widgets
              ? () => open("widgets")
              : e.code === keys.settings
                ? () => settingsPage()
                : e.code === keys.fullscreen
                  ? toggleFullscreen
                  : !inLobby && e.code === keys.mix
                    ? smart || timerCase
                      ? nextCase
                      : session.generate
                    : null;
        if (command) {
          e.preventDefault();
          command();
          return;
        }
      }
      if (!trained || !d?.synced) return;
      if (e.code === "Escape" && !d.result) {
        e.preventDefault();
        if (d.calibration) device.skipCalibration();
        else repeat();
        return;
      }
      if (
        e.code === keys.repeat &&
        d.result &&
        !(
          e.target instanceof Element &&
          e.target.closest("button:focus-visible")
        )
      ) {
        e.preventDefault();
        if (e.shiftKey) nextCase();
        else repeat();
        return;
      }
      const face = e.key.toUpperCase();
      if (
        d.source === "sim" &&
        face.length === 1 &&
        faces.includes(face) &&
        !d.result
      ) {
        e.preventDefault();
        device.move(face + (e.shiftKey ? "'" : ""));
      }
    }
    window.addEventListener("keydown", handle);
    return () => window.removeEventListener("keydown", handle);
  });
  const preview = trained && d ? (d.flow?.state ?? d.state) : free.target;
  function cube() {
    return (
      <Cube
        key={camera + (d?.calibration ? "-calibration" : "-live")}
        label={titles.cube}
        state={preview}
        front={!!d?.calibration || d?.source === "gan"}
        gyro={d?.calibration ? undefined : device.gyro}
        origin={d?.calibration ? undefined : device.origin}
      />
    );
  }
  const rows = useMemo(() => {
    if (page === 0 && timerCase) return all.filter(forCase(timerCase));
    if (!trained) return manual;
    const matches = forCase(task);
    return all.filter((a) => a.source === d?.source && matches(a));
  }, [trained, manual, all, d?.source, task, page, timerCase]);
  function resultTime(a: Attempt) {
    const score =
      a.score === undefined
        ? ""
        : a.multi
          ? a.score + "/" + a.multi.length + " · "
          : a.score + t(" coups · ", " moves · ");
    return a.clock === "unavailable" && a.penalty !== "DNF"
      ? "—"
      : score +
          (a.clock === "estimated" && a.penalty !== "DNF" ? "≈ " : "") +
          format(time(a));
  }
  const dateLabels = useMemo(
    () => ({
      day: new Intl.DateTimeFormat(lang, { day: "2-digit", month: "short" }),
      hour: new Intl.DateTimeFormat(lang, {
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
      }),
    }),
    [lang],
  );
  function history(
    list: Attempt[],
    total = list.length,
    indices?: Map<string, number>,
  ) {
    return list.length ? (
      <div className="history">
        {list.map((a, i) => (
          <div className="historyItem" key={a.id}>
            {(!i ||
              new Date(a.date).toDateString() !==
                new Date(list[i - 1].date).toDateString()) && (
              <h3>
                {new Date(a.date).toLocaleDateString(lang, {
                  weekday: "long",
                  day: "numeric",
                  month: "long",
                  year: "numeric",
                })}
              </h3>
            )}
            <button onClick={() => detail(a)} data-penalty={a.penalty}>
              <span>#{indices?.get(a.id) ?? total - i}</span>
              <b>
                {resultTime(a)}
                {a.penalty === "+2" && <em>+2</em>}
                {pbId === a.id && <Trophy aria-label={t("Record", "Best")} />}
              </b>
              <small>
                {view === "history" &&
                  globalHistory &&
                  historySession === "*" &&
                  a.sessionId &&
                  (sessionLabels.get(a.sessionId) ?? "") + " · "}
                {view === "history" &&
                  globalHistory &&
                  !a.caseId &&
                  eventNames[eventOf(a)] + " · "}
                {a.caseId && (globalHistory || a.caseId !== defaultId)
                  ? (a.flow?.slots.join("+") ??
                      a.section?.name ??
                      a.custom?.name ??
                      a.caseId) + " · "
                  : ""}
                {a.variant && variantLabel(a, t) + " · "}
                {a.assisted
                  ? t("Assisté", "Assisted")
                  : a.status === "ok"
                    ? sources[a.source]
                    : statuses[a.status]}
              </small>
              <time>{dateLabels.hour.format(a.date)}</time>
              {a.moves.length ? (
                <HistoryPlay
                  className="hasReplay"
                  aria-label={t("Reconstitution", "Replay")}
                />
              ) : (
                <ChevronRight />
              )}
            </button>
          </div>
        ))}
      </div>
    ) : (
      <div className="empty">
        <div className="watch">
          <Timer />
        </div>
        <b>{t("Aucun temps enregistré", "No times recorded")}</b>
        <small>
          {t("Vos temps apparaîtront ici.", "Your times will appear here.")}
        </small>
      </div>
    );
  }
  const displayRows = useMemo(
    () => (timerCase ? rows.filter(eligible) : regular),
    [timerCase, rows, regular],
  );
  const best = useMemo(
    () => displayRows.reduce((pb, a) => Math.min(pb, time(a)), Infinity),
    [displayRows],
  );
  const [record, celebrate] = useState("");
  useEffect(() => {
    if (!submitted) return;
    const a = all.find((row) => row.id === submitted);
    if (!a || !eligible(a) || a.score !== undefined) return;
    const previous = all.filter(
      (b) =>
        b.id !== a.id &&
        b.date <= a.date &&
        eligible(b) &&
        (a.source === "gan"
          ? b.source === "gan" &&
            (a.caseId ?? defaultId) === (b.caseId ?? defaultId) &&
            variantKey(a) === variantKey(b)
          : a.caseId
            ? b.source !== "gan" &&
              b.caseId === a.caseId &&
              variantKey(a) === variantKey(b)
            : manualFor(b, eventOf(a))),
    );
    const pb = previous.reduce((v, b) => Math.min(v, time(b)), Infinity);
    if (isFinite(pb) && Math.floor(time(a) / 10) < Math.floor(pb / 10)) {
      celebrate(a.id);
      if (prefs.records) cue("record");
      else if (prefs.sounds) cue("solve");
    } else if (prefs.sounds && a.source !== "entry") cue("solve");
    setSubmitted(undefined);
  }, [submitted, all]);
  useEffect(() => {
    if (!record) return;
    const id = setTimeout(() => celebrate(""), 2600);
    return () => clearTimeout(id);
  }, [record]);
  function averages(list: Attempt[], showBest = false) {
    const hidden = showBest
      ? (items.find((w) => w.id === "means")?.hidden ?? [])
      : [];
    const values = showBest ? list.map(time).filter(Number.isFinite) : [];
    return (
      <div className="means">
        {([5, 12] as const)
          .filter((n) => !hidden.includes("Ao" + n))
          .map((n) => {
            const val = average(list, n);
            return (
              <div key={n}>
                Ao{n} <b>{val === undefined ? "—" : format(val)}</b>
              </div>
            );
          })}
        {showBest && !hidden.includes("Mean") && (
          <div>
            {t("Moyenne", "Mean")}
            <b>
              {values.length
                ? format(values.reduce((a, b) => a + b) / values.length)
                : "—"}
            </b>
          </div>
        )}
        {showBest && !hidden.includes("Best") && (
          <div>
            <Trophy />
            <span className="bestLabel">{t("Meilleur", "Best")}</span>
            <b data-empty={!isFinite(best)}>
              {isFinite(best) ? format(best) : "—"}
            </b>
          </div>
        )}
      </div>
    );
  }
  const groupIndicator = activeGroup && !solving && (
    <button
      className="activeGroup"
      onClick={() => chooseGroup(undefined)}
      title={t("Quitter le groupe", "Leave group")}
    >
      {activeGroup.name} · {activeGroup.ids.indexOf(task.id) + 1} /{" "}
      {activeGroup.ids.length}
      <X />
    </button>
  );
  const choices = device.connecting ? (
    <div className="stack">
      <small role="status">
        {t(
          "Sélectionnez le GAN et tournez une face pour le réveiller. Détection automatique en cours…",
          "Select the GAN and turn a face to wake it. Detecting automatically…",
        )}
      </small>
      <button onClick={device.close}>{t("Annuler", "Cancel")}</button>
    </div>
  ) : (
    <div className="choices">
      <button className="primary" onClick={connect}>
        <Bluetooth />
        {message === "disconnect"
          ? t("Reconnecter le GAN", "Reconnect GAN")
          : t("Connecter un GAN", "Connect GAN")}
      </button>
      <button className="border" onClick={() => simulation()}>
        <Keyboard />
        {sources.sim}
      </button>
    </div>
  );
  const options = task.flow ? null : (
    <div className="options">
      <label>
        <input
          type="checkbox"
          checked={strict}
          onChange={(e) => {
            if (d) d.strict = e.target.checked;
            change({ strict: e.target.checked });
          }}
        />
        {t("Séquence stricte", "Strict sequence")}
      </label>
      {task.family === "PLL" && (
        <label>
          <input
            type="checkbox"
            checked={auf}
            onChange={(e) => {
              if (d) d.auf = e.target.checked;
              change({ auf: e.target.checked });
            }}
          />
          {t("AUF final accepté", "Allow final AUF")}
        </label>
      )}
    </div>
  );
  const reading = d?.source === "gan" && !d.synced && message !== "disconnect";
  const forgetPairing = () => {
    device.forget();
    device.close();
    open(null);
    notify(
      t("Cube oublié sur ce navigateur.", "Cube forgotten on this browser."),
    );
  };
  const connection = device.help ? (
    <PairingPanel help={device.help} cancel={device.close} t={t} />
  ) : (
    <>
      <p>
        {caseName(task)} · {task.variant && variantLabel(task, t) + " · "}
        {yellow
          ? t("Jaune en haut, vert devant.", "Yellow up, green front.")
          : t(
              "Blanc en haut, vert devant. Vous pouvez partir d’un cube déjà mélangé.",
              "White up, green front. You can start with a scrambled cube.",
            )}
      </p>
      {!d && !device.connecting && task.family !== freeId && options}
      {!reading && choices}
      {message && <p role="status">{errors[message]}</p>}
      {reading && (
        <div className="choices">
          <button onClick={() => device.resync(strict, auf, task)}>
            {t("Relire le cube", "Read again")}
          </button>
          {message === "error" && (
            <button className="border" onClick={device.confirm}>
              {t("Je confirme le cube résolu", "I confirm the cube is solved")}
            </button>
          )}
        </div>
      )}
      {reading && message !== "wait" && (
        <button className="reset" onClick={forgetPairing}>
          {t("Oublier ce cube et réessayer", "Forget this cube and retry")}
        </button>
      )}
      {!reading && !device.connecting && (
        <small>
          {t(
            "Détection automatique du GAN i4 · Simulations hors statistiques",
            "Automatic GAN i4 detection · Simulations excluded from statistics",
          )}
        </small>
      )}
    </>
  );
  function timingNotice(a: Attempt) {
    const issue = timingIssue(a);
    if (issue === "estimated") return t("Temps estimé", "Estimated time");
    if (issue === "start")
      return t(
        "Départ non horodaté · Hors records",
        "Start timestamp missing · Excluded from records",
      );
    if (issue === "end")
      return t(
        "Dernier tour confirmé · Temps indisponible",
        "Last turn confirmed · Time unavailable",
      );
    if (issue)
      return t(
        "Durée non vérifiable · Hors records",
        "Unverified duration · Excluded from records",
      );
    if (a.clock === "cube") return t("Temps du cube", "Cube time");
    if (a.source === "gan") return t("Temps à réception", "Reception time");
  }
  const review = (a: Attempt) => (
    <div className="choices">
      {a.moves.length > 0 && (
        <button className="border" onClick={() => detail(a)}>
          <Play />
          {t("Revoir", "Replay")}
        </button>
      )}
      <button className="primary" onClick={() => practice(a)}>
        <Repeat2 />
        {t("Travailler ce cas", "Practice this case")}
      </button>
    </div>
  );

  const topHidden = running || solving;
  const connectionLabel = d?.synced
    ? sources[d.source]
    : t("Connecter", "Connect");
  const recent = displayRows.slice(0, 20).map(time).filter(Number.isFinite);
  const historyButton = (
    <button
      className="historyLink"
      title={titles.history}
      onClick={() => open("history")}
    >
      <History />
      <span>{titles.history}</span>
      <span className="total">
        {rows.length}
        <span className="sr">
          {" "}
          {t("temps", rows.length === 1 ? "time" : "times")}
        </span>
      </span>
    </button>
  );
  async function toggleFullscreen() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch {
      notify(t("Plein écran indisponible", "Fullscreen unavailable"));
    }
  }
  const fullscreenButton = document.fullscreenEnabled && (
    <button
      title={
        fullscreen
          ? t("Quitter le plein écran", "Exit fullscreen")
          : t("Plein écran", "Fullscreen")
      }
      onClick={toggleFullscreen}
    >
      {fullscreen ? <Minimize /> : <Maximize />}
    </button>
  );
  const recenter = (
    <button
      className="reset"
      aria-label={t("Recentrer", "Recenter")}
      title={t("Recentrer", "Recenter")}
      onClick={() => {
        reset((c) => c + 1);
        device.recenter();
      }}
    >
      <Scan />
    </button>
  );

  const browseButton = d?.source === "gan" && d.synced && !solving && (
    <button onClick={() => setBrowse(true)}>
      <Target />
      {t("Exercices", "Exercises")}
    </button>
  );
  const showCube = items.some(
    (w) => w.visible && !w.minimized && isPreview(w.id),
  );
  useEffect(() => {
    if (!showCube) seekMix(undefined);
  }, [showCube]);
  const modelPicker = (
    <ModelPicker
      t={t}
      model={prefs.cubeModel}
      set={(cubeModel) => change({ cubeModel })}
    />
  );
  const simulatorKeys = d?.source === "sim" && !d.result && (
    <div className="keys">
      {[...faces].map((f) => (
        <div key={f}>
          {["", "'", "2"].map((s) => (
            <button key={s} onClick={() => device.move(f + s)}>
              {f + s}
            </button>
          ))}
        </div>
      ))}
    </div>
  );
  const declareSolved = (
    <button
      className="reset solvedButton"
      onClick={device.declareSolved}
      aria-label={t("Déclarer le cube résolu", "Mark cube as solved")}
      title={t("Déclarer le cube résolu", "Mark cube as solved")}
    >
      <Box />
      <Check />
    </button>
  );
  const liveView = smart && (
    <div className="linkedStage">
      <LiveCube
        key={camera}
        label={t("Cube connecté en 3D", "Live smart cube")}
        state={smart.state}
        gyro={smart.calibration ? undefined : device.gyro}
        front={smart.source === "gan" || !!smart.calibration}
        origin={smart.calibration ? undefined : device.origin}
        motion={motion}
      />
      <div className="liveTools">
        {recenter}
        {!solving && !smart.calibration && declareSolved}
      </div>
    </div>
  );
  const deskProps = {
    layouts,
    connected:
      liveView ||
      (!timerCase &&
        (event === "333" ? (
          <button className="linkCube" onClick={smartScramble}>
            <Bluetooth />
            {t("Connecter un cube", "Connect a cube")}
          </button>
        ) : (
          <button onClick={() => changeEvent("333")}>
            <Bluetooth />
            3×3
          </button>
        ))),
    tracking: !!smart,
    items: isolate
      ? smart
        ? items
            .filter((w) => w.id === "connected")
            .map((w) => ({
              ...w,
              visible: true,
              lane: "center" as const,
              minimized: false,
            }))
        : []
      : items,
    update: (next: Widget[]) =>
      saveLayouts({ ...layouts, [layouts.current]: next }),
    event,
    mix,
    manual: displayRows,
    last,
    gan:
      event === "333" && items.some((w) => w.id === "splits" && w.visible)
        ? (timerCase ? rows : all).find(
            (a) =>
              a.source === "gan" &&
              (timerCase || a.caseId === freeId) &&
              eligible(a),
          )
        : undefined,
    step,
    reset: () => seekMix(undefined),
    state:
      !localCube(event) || step === undefined
        ? timerTask.target
        : apply(mix.slice(0, step)),
    history: () => open("history"),
    addTime:
      page === 0 && !smart && !inLobby && !scored && mix.length
        ? () => open("entry")
        : undefined,
    detail,

    running,
    t,
    means:
      !isolate &&
      page === 0 &&
      !smart?.calibration &&
      averages(displayRows, true),
  };
  const [historySession, filterSession] = useState<string>();
  const [historyEvent, filterEvent] = useState<string>();
  const globalHistory =
    location.hash === "#history" || page === 3 || (page === 0 && !timerCase);
  const sessionLabels = useMemo(
    () => new Map(named?.map((s) => [s.id, s.name])),
    [named],
  );
  const historyList = useMemo(
    () =>
      view !== "history" || !globalHistory
        ? rows
        : (stored ?? [])
            .filter(
              (a) =>
                (historySession === "*" ||
                  (a.sessionId ?? "") === (historySession ?? sessionId)) &&
                (historyEvent === "*" ||
                  eventOf(a) === (historyEvent ?? event)),
            )
            .map(timedAttempt),
    [
      stored,
      sessionId,
      event,
      rows,
      historySession,
      historyEvent,
      globalHistory,
      view,
    ],
  );
  const historyView = useSolveHistory(view, historyList, (a) =>
    [
      resultTime(a),
      sources[a.source],
      eventNames[eventOf(a)],
      sessionLabels.get(a.sessionId ?? ""),
    ].join(" "),
  );
  const pbId = useMemo(() => {
    if (view !== "history") return;
    let best = Infinity,
      id = "";
    for (const a of historyList)
      if (eligible(a) && time(a) < best) {
        id = a.id;
        best = time(a);
      }
    return id;
  }, [historyList, view]);
  async function afterImport(automatic = false) {
    if (!automatic) {
      filterEvent("*");
      filterSession("*");
    }
    const saved = await attempts.orderBy("date").reverse().toArray();
    const old = new Set(stored?.map((a) => a.id));
    const imported = saved.filter((a) => !old.has(a.id) && eligible(a));
    const regular = imported.filter((a) => !a.caseId || a.caseId === freeId);
    const target =
      regular.find((a) => eventOf(a) === event) ?? regular[0] ?? imported[0];
    if (last)
      show((current) =>
        current?.id === last.id ? saved.find((a) => a.id === last.id) : current,
      );
    if (
      !target ||
      solving ||
      active ||
      smart ||
      inLobby ||
      (automatic && stored?.length)
    )
      return;
    setTimerCase(undefined);
    seekMix(undefined);
    show(undefined);
    const id = eventOf(target);
    change({
      sessionId: target.sessionId ?? "",
      event: events.includes(id) ? id : event,
    });
  }
  const cloud = useAccount(
    stored,
    !active && !solving && inspecting === undefined,
    () => void afterImport(true),
    t,
  );
  const routeIndex =
    view === "history" || view === "detail"
      ? 1
      : view === "profile"
        ? 7
        : page === 0
          ? 0
          : page + 1;
  const previousRoute = useRef(routeIndex);
  useLayoutEffect(() => {
    const direction = Math.sign(routeIndex - previousRoute.current);
    previousRoute.current = routeIndex;
    if (!motion || !direction || active || solving) return;
    const node = Array.from(
      document.querySelectorAll<HTMLElement>(".app main"),
    ).find((el) => el.getClientRects().length && el.offsetWidth);
    node?.animate(
      [
        { opacity: 0.35, translate: direction * -18 + "px 0" },
        { opacity: 1, translate: "0 0" },
      ],
      { duration: 245, easing: "cubic-bezier(.2,.7,.25,1)" },
    );
  }, [routeIndex, motion]);
  const pageTitle = view ? titles[view] : (labels[page] ?? titles.settings);
  useEffect(() => {
    document.title = pageTitle + " · Tracube";
  }, [pageTitle]);
  const app = (
    <div
      className={"app " + (running ? "running" : solving ? "solving" : "")}
      data-page={routes[page]}
      data-view={view ?? undefined}
      data-case={page === 0 ? timerCase?.id : undefined}
      data-smart={smart?.source}
      data-calibrating={!!smart?.calibration}
      data-font={prefs.uiFont}
      data-digits={prefs.clockFont}
      data-sky={sky}
      data-fill={prefs.fillPhoto}
      style={
        {
          "--dial": (layouts.style?.[layouts.current]?.clock ?? 100) / 100,
          "--sideWidth": (layouts.style?.[layouts.current]?.rail ?? 20) + "vw",
          "--strength": prefs.intensity / 100,
          "--cardAlpha": prefs.cardOpacity + "%",
          "--cardBlur": prefs.cardBlur + "px",
        } as React.CSSProperties
      }
      data-focus={isolate}
      data-glass={prefs.glass}
      data-gradient={prefs.gradient || undefined}
      data-inspection={inspecting !== undefined}
      onClick={(e) => {
        if (
          e.detail &&
          e.target instanceof Element &&
          !e.target.closest(".shortcuts") &&
          e.target.closest("button,a") === document.activeElement &&
          document.activeElement instanceof HTMLElement
        )
          document.activeElement.blur();
      }}
    >
      {prefs.waves && sky === "personal" && (
        <div className="wall" aria-hidden>
          <LocalBackdrop paused={!motion || active || solving} />
        </div>
      )}
      {!view && page === 0 && inspecting !== undefined && (
        <Inspection
          sound={prefs.alerts}
          start={inspecting}
          digits={countdown}
          t={t}
        />
      )}
      {stopConnected && (
        <button
          className="stopZone"
          aria-label={t("Arrêter le chrono", "Stop timer")}
          onClick={() => device.stop()}
        />
      )}
      {record &&
        !active &&
        !solving &&
        !modal &&
        (page === 0 && !smart
          ? last?.id === record
          : trained && d?.result?.id === record) && (
          <RecordBurst
            key={record}
            animate={motion}
            label={t("Nouveau record", "Personal best")}
          />
        )}
      <header inert={topHidden}>
        <a
          className="brand"
          href="#timer"
          aria-label="Tracube"
          draggable={false}
          onClick={(e) => {
            if (
              e.ctrlKey ||
              e.altKey ||
              e.metaKey ||
              e.shiftKey ||
              !e.detail ||
              active ||
              solving
            )
              return;
            const now = performance.now();
            const recent = logoClicks.current;
            if (now - (recent.at(-1) ?? 0) > 600) recent.length = 0;
            recent.push(now);
            while (now - recent[0] > 3000) recent.shift();
            if (recent.length === 10) {
              recent.length = 0;
              e.preventDefault();
              open("eye");
            }
          }}
        >
          <Mark />
          <span className="wordmark">tracube</span>
        </a>
        <nav aria-label={t("Navigation principale", "Main navigation")}>
          {[Timer, Target, LibraryBig, ChartNoAxesCombined].flatMap(
            (Icon, n) => [
              n === 1 ? (
                <a
                  key="history"
                  href="#history"
                  aria-label={titles.history}
                  title={
                    page === 1
                      ? t("Tous les temps", "All solves")
                      : titles.history
                  }
                  aria-current={
                    view === "history"
                      ? "page"
                      : view === "detail"
                        ? "location"
                        : undefined
                  }
                >
                  <HistoryIcon />
                </a>
              ) : null,
              <a
                aria-current={
                  page === n && view !== "history" && view !== "detail"
                    ? view
                      ? "location"
                      : "page"
                    : undefined
                }
                aria-label={labels[n]}
                title={labels[n]}
                key={n}
                href={"#" + routes[n]}
              >
                <Icon />
              </a>,
            ],
          )}
        </nav>
        {page === 0 && !view && (
          <div className="timerTools">
            {sessionButton}{" "}
            {timerCase ? (
              <div className="caseToolbar">
                <button
                  disabled={solving}
                  title={t("Revenir au chrono libre", "Back to free timer")}
                  onClick={() => changeEvent(prefs.event)}
                >
                  <X />
                </button>
                {picker()}
                {task.variant && <small>{variantLabel(task, t)}</small>}
                <button
                  disabled={solving}
                  title={t("Fiche du cas", "Case details")}
                  onClick={() => {
                    setSelection(task);
                    go(2);
                  }}
                >
                  <LibraryBig />
                </button>
              </div>
            ) : (
              <button
                className="mode"
                title={titles.mode}
                disabled={solving || inLobby}
                onClick={() => open("mode")}
              >
                <EventIcon id={event} />
                <strong>{eventNames[event]}</strong>
                <ChevronDown />
              </button>
            )}
            {smart ? (
              <button
                className="linkedAction activeLink"
                disabled={solving}
                aria-label={t("Cube connecté", "Smart cube")}
                title={t("Cube connecté", "Smart cube")}
                onClick={() => open("connect")}
              >
                <Bluetooth />
                {smart.source === "sim" ? sources.sim : info.name || "GAN"}
                {info.battery !== undefined && " · " + info.battery + "%"}
              </button>
            ) : (
              event === "333" &&
              d?.source === "gan" &&
              d.synced && (
                <button
                  className="linkedAction"
                  title={t("Mélange intelligent", "Smart scramble")}
                  onClick={smartScramble}
                >
                  <Bluetooth />
                  {t("Mélange intelligent", "Smart scramble")}
                </button>
              )
            )}
          </div>
        )}
        <div className="tools">
          {page === 0 && !view && (
            <>
              {" "}
              {items.some((w) => w.lane !== "center" && w.visible) && (
                <button
                  className="showPanels"
                  title={titles.panels}
                  onClick={() => open("panels")}
                >
                  <PanelsTopLeft />
                </button>
              )}
              <button
                className="openWidgets"
                disabled={solving}
                aria-label="Widgets"
                title="Widgets"
                onClick={() => open("widgets")}
              >
                <LayoutDashboard />
              </button>
            </>
          )}
          <div className="utility">
            {page === 0 &&
              (inLobby ||
                (!timerCase && event === "333" && smart?.source !== "sim")) && (
                <button
                  className={inLobby ? "battleButton chosen" : "battleButton"}
                  title={titles.battle}
                  aria-label={titles.battle}
                  onClick={() => open("battle")}
                >
                  <Swords />
                  {inLobby && <b>{match?.n ?? "…"}</b>}
                </button>
              )}
            <button
              title={connectionLabel}
              aria-label={connectionLabel}
              className={
                "connectTool " +
                (d?.synced && d.source === "gan" ? "chosen linked" : "")
              }
              onClick={() => open("connect")}
            >
              <Bluetooth />
            </button>
            <button
              aria-label={titles.settings}
              title={titles.settings}
              className={page === 4 ? "chosen" : ""}
              onClick={settingsPage}
            >
              <SlidersHorizontal />
            </button>
          </div>
          <button
            className="profile"
            aria-pressed={view === "profile"}
            aria-label={titles.profile}
            title={titles.profile}
            onClick={() => (view === "profile" ? back() : open("profile"))}
          >
            {prefs.nickname.trim() ? (
              prefs.nickname.trim().slice(0, 1).toUpperCase()
            ) : (
              <UserRound />
            )}
          </button>
        </div>
      </header>
      <Activity mode={view && !isEditor(view) ? "hidden" : "visible"}>
        {page === 0 && (
          <main className="home desk">
            {focus && !running && !solving && (
              <div className="leaveFocus">
                <FocusSwitch t={t} on toggle={() => setFocus(false)} />
              </div>
            )}
            <div className="scramble" inert={running}>
              {timerCase && !smart?.calibration && (
                <div className="caseContext">
                  {groupIndicator}
                  <span>
                    <i />
                    {t("Jaune en haut", "Yellow up")}
                  </span>
                  <span>
                    <i />
                    {t("Vert devant", "Green front")}
                  </span>
                  <button
                    title={t("Temps de ce cas", "Case history")}
                    onClick={() => open("history")}
                  >
                    {rows.length} {t("temps", "solves")}
                    <ChevronRight />
                  </button>
                </div>
              )}
              <div
                className={smart?.calibration ? "timerCalibration" : "sequence"}
                data-long={mix.length > 38 || event === "sq1"}
                data-event={event}
              >
                {smart ? (
                  smart.calibration ? (
                    <CalibrationGuide
                      yellow={yellow}
                      calibration={smart.calibration}
                      skip={device.skipCalibration}
                      t={t}
                    />
                  ) : smart.result ? null : smart.readyAt !== undefined ? (
                    <div className="smartStatus">
                      {solving
                        ? smart.moves.length + " HTM"
                        : t("Prêt · Tournez une face", "Ready · Turn a face")}
                    </div>
                  ) : (
                    <Guide
                      drill={smart}
                      rules={rules}
                      retry={device.retry}
                      t={t}
                    />
                  )
                ) : mix.length ? (
                  <span className="moveTrack">
                    <Sequence
                      moves={mix}
                      rules={rules}
                      render={
                        showCube
                          ? (m, i) => (
                              <button
                                title={
                                  t("Voir le coup ", "View move ") + (i + 1)
                                }
                                aria-pressed={i + 1 === step}
                                data-future={step !== undefined && i + 1 > step}
                                onClick={() =>
                                  seekMix(
                                    step === i + 1 || i + 1 === mix.length
                                      ? undefined
                                      : i + 1,
                                  )
                                }
                              >
                                {m}
                              </button>
                            )
                          : undefined
                      }
                    />
                  </span>
                ) : session.error ? (
                  <button onClick={session.generate}>
                    {t("Réessayer le mélange", "Retry scramble")}
                  </button>
                ) : (
                  <small role="status">
                    {t("Préparation du mélange…", "Generating scramble…")}
                  </small>
                )}
              </div>
              <div className="mixActions">
                {smart ? (
                  <>
                    {smart.source === "sim" ? (
                      <button disabled={solving} onClick={device.close}>
                        <X />
                        {t("Quitter", "Exit")}
                      </button>
                    ) : (
                      <button
                        disabled={solving}
                        onClick={() =>
                          saveLayouts({
                            ...layouts,
                            [layouts.current]: items.map((w) =>
                              w.id === "connected"
                                ? { ...w, visible: false }
                                : w,
                            ),
                          })
                        }
                      >
                        <Keyboard />
                        {t("Clavier", "Keyboard")}
                      </button>
                    )}
                    {!smart.result &&
                      !smart.calibration &&
                      (smart.preparation.length > 0 ||
                        solving ||
                        smart.plan) && (
                        <button
                          title={t("Recommencer", "Restart")}
                          onClick={repeat}
                        >
                          <RotateCcw />
                        </button>
                      )}
                  </>
                ) : (
                  <button
                    disabled={!mix.length || inLobby}
                    className="addTime"
                    title={titles.entry}
                    onClick={() => open("entry")}
                  >
                    <Plus />
                    <span>{titles.entry}</span>
                  </button>
                )}

                {!focus && (
                  <FocusSwitch t={t} on={focus} toggle={() => setFocus(true)} />
                )}
                {event === "333mbf" && session.batch.length > 0 && (
                  <select
                    aria-label={t("Cube à mélanger", "Cube to scramble")}
                    value={session.index}
                    onChange={(e) => session.focus(Number(e.target.value))}
                  >
                    {session.batch.map((_, i) => (
                      <option key={i} value={i}>
                        {i + 1} / {session.batch.length}
                      </option>
                    ))}
                  </select>
                )}
                <button
                  disabled={!mix.length}
                  title={t("Copier", "Copy")}
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(mix.join(" "));
                      copy(true);
                      setTimeout(() => copy(false), 1600);
                    } catch {
                      notify(t("Copie impossible", "Could not copy"));
                    }
                  }}
                >
                  {copied ? <Check /> : <Copy />}
                </button>
                {!inLobby && !(timerCase && smart?.result) && (
                  <button
                    title={
                      timerCase
                        ? t("Cas suivant", "Next case")
                        : t("Nouveau mélange", "New scramble")
                    }
                    disabled={solving}
                    onClick={smart || timerCase ? nextCase : session.generate}
                  >
                    {timerCase ? <ChevronRight /> : <Shuffle />}
                  </button>
                )}
              </div>
            </div>
            {match && !solving && (
              <button className="roundChip" onClick={() => open("battle")}>
                <Swords />
                {t("Manche", "Round")} {match.n} ·{" "}
                {match.mine
                  ? match.other
                    ? t("Résultats", "Results")
                    : t("En attente", "Waiting")
                  : t("En duel", "Playing")}
              </button>
            )}
            <Desk {...deskProps}>
              <section
                className={
                  "center clockWidget " +
                  (smart?.readyAt !== undefined && !solving && !smart.result
                    ? "ready"
                    : phase)
                }
              >
                <div
                  data-widget="timer"
                  className="digits"
                  data-testid="timer"
                  onPointerDown={(e) => {
                    e.currentTarget.setPointerCapture(e.pointerId);
                    timer.press();
                  }}
                  onPointerCancel={timer.reset}
                  onPointerUp={timer.release}
                >
                  {inspecting !== undefined ? (
                    <span ref={countdown} className="countdown" />
                  ) : !solving && !active && last?.clock === "unavailable" ? (
                    <span>—</span>
                  ) : (
                    <>
                      {!solving && !active && last?.clock === "estimated" && (
                        <i>≈</i>
                      )}
                      <Clock
                        start={
                          smart && solving ? smart.moves[0].at : timer.start
                        }
                        value={
                          smart
                            ? last
                              ? time(last)
                              : 0
                            : active
                              ? 0
                              : last
                                ? time(last)
                                : 0
                        }
                      />
                    </>
                  )}
                </div>
                {last &&
                  !active &&
                  !solving &&
                  (!smart ||
                    (!smart.calibration && !smart.preparation.length)) && (
                    <div className="afterSolve">
                      <ResultActions
                        last={last}
                        edit={(a) => {
                          show(a);
                          battle.submit(a);
                        }}
                        remove={(a) => {
                          show(undefined);
                          undo(a);
                          battle.submit({ ...a, penalty: "DNF" });
                        }}
                        t={t}
                      />
                      <button onClick={() => detail(last)}>
                        {last.status === "strict"
                          ? statuses.strict
                          : last.manualStop
                            ? t("Arrêt manuel", "Manual stop")
                            : titles.detail}
                        <ChevronRight />
                      </button>
                    </div>
                  )}
              </section>
            </Desk>
            {timerCase && !smart && (
              <div className="caseInputs" inert={running}>
                {!d?.synced ? (
                  <>
                    <button onClick={() => open("connect")}>
                      <Bluetooth />
                      {t("Connecter", "Connect")}
                    </button>
                    <button onClick={() => simulation()}>
                      <Keyboard />
                      {sources.sim}
                    </button>
                  </>
                ) : (
                  <button onClick={smartScramble}>
                    <Bluetooth />
                    {t("Reprendre", "Resume")}
                  </button>
                )}
                <label>
                  <input
                    type="checkbox"
                    checked={strict}
                    onChange={(e) => {
                      if (d) d.strict = e.target.checked;
                      change({ strict: e.target.checked });
                    }}
                  />
                  {t("Séquence stricte", "Strict sequence")}
                </label>
              </div>
            )}
            {smart && !smart.result && simulatorKeys && (
              <div className="smartBottom">{simulatorKeys}</div>
            )}
          </main>
        )}

        {page === 1 && (browse || !d || !d.synced || d.task.id === freeId) && (
          <Academy
            labOpen={
              device.connecting ||
              !!message ||
              !!task.section ||
              task.id === infiniteId
            }
            t={t}
            preferred={predictionLeads}
            queue={tasks.filter((item) => level(item.id) === "learning")}
            current={task.id}
            choose={(item) => {
              changeCase(inMode(item));
              requestAnimationFrame(() =>
                document
                  .querySelector(".trainingStart")
                  ?.scrollIntoView({ block: "nearest" }),
              );
            }}
            tools={
              <>
                <button onClick={chooseInfinite}>
                  <Loop />
                  Infinite F2L
                </button>
                {visionButton}
              </>
            }
          >
            {groupIndicator}
            {(!d || browse || d.task.id === freeId) && !device.connecting && (
              <>{picker()}</>
            )}
            {tasks.some((item) => item.id === task.id) && (
              <div className="studyLinks">
                <CaseStatus t={t} task={task} />
                <button
                  onClick={() => {
                    setSelection(task);
                    go(2);
                  }}
                >
                  <LibraryBig />
                  {t("Voir la fiche", "View case")}
                </button>
              </div>
            )}
            {task.flow && (
              <small className="flowIntro">
                {t(
                  "Utilisez le GAN comme manette. Les paires se renouvellent sur le cube virtuel, sans mélange physique.",
                  "Use the GAN as a controller. Pairs regenerate on screen, no physical setup needed.",
                )}
              </small>
            )}
            {(task.focus || task.section) && <FocusLabel task={task} t={t} />}
            <article className="start">
              {!device.help && !task.flow && (
                <Cube
                  state={task.target}
                  pair={task.family === "F2L" ? task.focus?.slot : undefined}
                  label={caseName(task)}
                />
              )}
              {d?.synced && d.task.id === freeId ? (
                <button className="primary" onClick={() => changeCase(task)}>
                  {d.source === "gan" ? <Bluetooth /> : <Keyboard />}
                  {t("Travailler ce cas", "Practice this case")}
                </button>
              ) : browse && d?.synced ? (
                <button
                  className="primary"
                  onClick={() => {
                    if (d.task.id !== task.id) changeCase(task);
                    else setBrowse(false);
                  }}
                >
                  <Bluetooth />
                  {t("Reprendre", "Resume")} · {caseName(task)}
                </button>
              ) : (
                connection
              )}
              {d && (
                <button onClick={device.close}>
                  {reading
                    ? t("Déconnecter", "Disconnect")
                    : t("Quitter", "Exit")}
                </button>
              )}
            </article>
          </Academy>
        )}
        {exercise && d?.synced && flow && (
          <InfinitePanel
            key={flow.session}
            t={t}
            flow={flow}
            sim={d.source === "sim"}
            move={device.move}
            picker={picker()}
            cube={cube()}
            recenter={recenter}
            settings={() => open("flow")}
            history={
              <div>
                {historyButton}
                {browseButton}
              </div>
            }
            again={repeat}
            paused={flowPaused}
            toggle={() => setPauseFlow((v) => !v)}
            exit={() => {
              setPauseFlow(false);
              if (d.source === "gan") go(0);
              else device.close();
            }}
            latest={rows[0]}
          />
        )}
        {exercise && d?.synced && !flow && (
          <>
            <main className="practice">
              <div className="exercise">
                {groupIndicator}
                <h1 className="mode">
                  <Box />
                  {solving || d.calibration ? caseName(task) : picker()}{" "}
                  {task.variant && "· " + variantLabel(task, t)} <i />
                  {sources[d.source]}
                  {task.family !== freeId &&
                    " · " +
                      (d.strict
                        ? t("Strict", "Strict")
                        : t("Objectif", "Goal"))}
                  {d.auf && task.family === "PLL" ? " · AUF" : ""}
                </h1>
                {(task.focus || task.section) &&
                  !solving &&
                  !d.result &&
                  !d.calibration && <FocusLabel task={task} t={t} />}
                {d.source === "gan" && !solving && (
                  <small>
                    {info.name || "GAN"}
                    {info.battery !== undefined && " · " + info.battery + " %"}
                    {device.origin && " · Gyro"}
                    {d.calibrated && " · " + t("Faces calibrées", "Calibrated")}
                  </small>
                )}
                {!d.calibration &&
                  (d.readyAt === undefined || showHint) &&
                  !d.result && (
                    <Guide rules={rules} drill={d} t={t} retry={device.retry} />
                  )}
              </div>
              <div className="live">
                <div className="stage">
                  {cube()}
                  {recenter}
                  {!d.calibration && !solving && !d.flow && declareSolved}
                </div>
                <section className="guide">
                  {d.calibration ? (
                    <CalibrationGuide
                      yellow={yellow}
                      calibration={d.calibration}
                      skip={device.skipCalibration}
                      t={t}
                    />
                  ) : (
                    <>
                      <b>
                        {d.result
                          ? statuses[d.result.status]
                          : d.readyAt === undefined
                            ? task.family === freeId
                              ? t("Mélangez le cube", "Scramble the cube")
                              : t("Préparez le cas", "Set up the case")
                            : solving
                              ? t("Exécution", "Execution")
                              : t(
                                  "Prêt · Tournez une face",
                                  "Ready · Turn a face",
                                )}
                      </b>
                      {solving && d.offSequence && (
                        <small className="correctionText" role="status">
                          {t(
                            "Séquence incorrecte · Échap pour recommencer",
                            "Sequence mismatch · Esc to restart",
                          )}
                        </small>
                      )}
                      {d.result ? (
                        <small className="readout caseResult">
                          {resultTime(d.result)}
                        </small>
                      ) : (
                        solving && (
                          <span className="caseTurns">
                            {d.moves.length} HTM
                          </span>
                        )
                      )}
                    </>
                  )}
                  {d.result ? (
                    <>
                      {d.source === "gan" && (
                        <small role="status">{timingNotice(d.result)}</small>
                      )}
                      {review(d.result)}
                      {!task.section && (
                        <button className="border" onClick={nextCase}>
                          {t("Cas suivant", "Next case")}
                          <ChevronRight />
                        </button>
                      )}
                      <small>
                        {task.section
                          ? repeatKey + t(" pour répéter", " to repeat")
                          : t(
                              repeatKey +
                                " pour répéter · Maj + " +
                                repeatKey +
                                " pour enchaîner",
                              repeatKey +
                                " to repeat · Shift + " +
                                repeatKey +
                                " for next",
                            )}
                      </small>
                    </>
                  ) : (
                    <>
                      {d.readyAt !== undefined && task.family !== freeId && (
                        <button
                          onClick={() => {
                            d.assisted = true;
                            hint(!showHint);
                          }}
                        >
                          {showHint
                            ? t("Masquer la solution", "Hide solution")
                            : t("Voir la solution", "Show solution")}
                        </button>
                      )}
                      {d.source === "sim" && (
                        <>
                          <small>
                            U R F D L B · <kbd>{t("Maj", "Shift")}</kbd>{" "}
                            {t("pour inverser", "to reverse")}
                          </small>
                          {simulatorKeys}
                        </>
                      )}
                    </>
                  )}
                  {!d.calibration && (
                    <small>
                      {d.source === "sim"
                        ? t(
                            "Simulation hors statistiques",
                            "Simulation excluded from statistics",
                          )
                        : t(
                            yellow
                              ? "Jaune en haut, vert devant"
                              : "Blanc en haut, vert devant",
                            yellow
                              ? "Yellow up, green front"
                              : "White up, green front",
                          )}
                    </small>
                  )}
                </section>
              </div>
            </main>
            <footer>
              <div>
                {!solving && historyButton}
                {browseButton}
              </div>
              <div>
                {!d.result &&
                  !d.calibration &&
                  (solving || d.preparation.length > 0 || d.plan) && (
                    <button onClick={repeat}>
                      <RotateCcw />
                      {t("Recommencer", "Restart")}
                      <kbd>{t("Échap", "Esc")}</kbd>
                    </button>
                  )}
                {!solving &&
                  (d.source === "gan" ? (
                    <button onClick={() => go(0)}>
                      {t("Retour au chrono", "Back to timer")} <Timer />
                    </button>
                  ) : (
                    <button onClick={device.close}>
                      {t("Quitter", "Exit")}
                      <X />
                    </button>
                  ))}
              </div>
            </footer>
          </>
        )}
        {page === 2 && (
          <Library
            task={libraryTask}
            editorPage={
              isEditor(view)
                ? {
                    view,
                    id: recordId,
                    title: titles[view],
                    loaded: !!(groups && cases),
                  }
                : null
            }
            edit={open}
            back={back}
            tasks={tasks}
            groups={groups ?? []}
            select={setSelection}
            personal={personal ?? []}
            t={t}
            attempts={all}
            start={(group) => {
              beginCase(libraryTask, group?.id);
            }}
          />
        )}
        {page === 4 && (
          <main className="preferencesPage">
            <aside>
              <h1>{titles.settings}</h1>
              {[
                t("Apparence", "Appearance"),
                "Widgets",
                t("Chrono", "Timer"),
                titles.help,
                t("Données", "Data"),
              ].map((name, i) => {
                const Icon = [
                  Palette,
                  LayoutDashboard,
                  Timer,
                  Keyboard,
                  Database,
                ][i];
                return (
                  <button
                    aria-current={prefTab === i ? "location" : undefined}
                    key={i}
                    onClick={() => {
                      setPrefTab(i);
                      const section = document.getElementById("pref" + i);
                      section?.scrollIntoView({ block: "start" });
                      prefJump.current = section?.parentElement?.scrollTop;
                    }}
                  >
                    <Icon />
                    {name}
                  </button>
                );
              })}
              <button onClick={settingsPage} aria-label={t("Fermer", "Close")}>
                <CloseSettings />
                {t("Fermer", "Close")}
              </button>
            </aside>
            <div
              className="stack preferences"
              onScroll={(e) => {
                const pane = e.currentTarget;
                // A short final section can share the last scroll position with Shortcuts.
                if (prefJump.current === pane.scrollTop) return;
                prefJump.current = undefined;
                const y = pane.getBoundingClientRect().top + 72;
                const current = Array.from(
                  pane.querySelectorAll("h3[id]"),
                ).findLastIndex((el) => el.getBoundingClientRect().top <= y);
                setPrefTab(
                  pane.scrollTop + pane.clientHeight >= pane.scrollHeight - 2
                    ? 4
                    : Math.max(0, current),
                );
              }}
            >
              <h3 id="pref0">{t("Apparence", "Appearance")}</h3>
              <label>
                {t("Langue", "Language")}
                <select
                  value={lang}
                  onChange={(e) => change({ lang: e.target.value })}
                >
                  <option value="fr">Français</option>
                  <option value="en">English</option>
                </select>
              </label>
              <label>
                {t("Thème", "Theme")}
                <select
                  value={theme}
                  onChange={(e) => change({ theme: e.target.value })}
                >
                  <option value="system">{t("Système", "System")}</option>
                  <option value="light">{t("Clair", "Light")}</option>
                  <option value="dark">{t("Sombre", "Dark")}</option>
                </select>
              </label>
              <div className="accentLine">
                <label htmlFor="accent">Accent</label>
                <input
                  type="color"
                  aria-label={t("Couleur personnalisée", "Custom colour")}
                  value={accent}
                  onChange={(e) =>
                    change({ accent: e.currentTarget.value, gradient: "" })
                  }
                />
                <select
                  id="accent"
                  value={prefs.gradient || accent}
                  onChange={(e) => {
                    const v = e.target.value;
                    const gradients: Record<string, string> = {
                      aurora: "#6949e6",
                      lagoon: "#61ecce",
                      sunset: "#ffa775",
                      orchid: "#bc9aff",
                    };
                    change({
                      gradient: gradients[v] ? v : "",
                      accent: gradients[v] ?? v,
                    });
                  }}
                >
                  {accent !== "#bc9aff" && !palettes.includes(accent) && (
                    <option value={accent}>{accent.toUpperCase()}</option>
                  )}
                  <optgroup label={t("Dégradés", "Gradients")}>
                    <option value="aurora">
                      {t("Violet → Bleu", "Violet → Blue")}
                    </option>
                    <option value="lagoon">
                      {t("Menthe → Océan", "Mint → Ocean")}
                    </option>
                    <option value="sunset">
                      {t("Abricot → Corail", "Apricot → Coral")}
                    </option>
                    <option value="orchid">
                      {t("Lilas → Rose", "Lilac → Rose")}
                    </option>
                  </optgroup>
                  <option value="#bc9aff">{t("Lilas", "Lilac")}</option>
                  <option value="#f4c64e">{t("Miel", "Honey")}</option>
                  <option value="#83e6ce">{t("Jade", "Jade")}</option>
                  <option value="#ffa775">{t("Cuivre", "Copper")}</option>
                  <option value="#8ed8ff">{t("Glacier", "Ice blue")}</option>
                  <option value="#61ecce">{t("Menthe", "Mint")}</option>
                  <option value="#6949e6">Violet</option>
                  <option value="#08765a">{t("Vert", "Green")}</option>
                  <option value="#3159cf">{t("Bleu", "Blue")}</option>
                </select>
              </div>
              {(["uiFont", "clockFont"] as const).map((field) => (
                <label key={field}>
                  {field === "uiFont"
                    ? t("Police du site", "Interface font")
                    : t("Police du chrono", "Timer font")}
                  <select
                    value={prefs[field]}
                    onChange={(e) => change({ [field]: e.target.value })}
                  >
                    {Object.entries(fonts).map(([id, font]) => (
                      <option key={id} value={id}>
                        {font}
                      </option>
                    ))}
                  </select>
                </label>
              ))}
              <label>
                {t("Décor", "Scenery")}
                <select
                  value={sky}
                  onChange={(e) => change({ sky: e.target.value, waves: true })}
                >
                  <option value="plain">{t("Uni", "Solid")}</option>
                  <option value="personal">
                    {t(
                      "Personnalisé · Image ou vidéo",
                      "Custom · Image or video",
                    )}
                  </option>
                </select>
              </label>
              {sky === "personal" && (
                <LocalPicker
                  t={t}
                  fill={prefs.fillPhoto}
                  onFill={(fillPhoto) => change({ fillPhoto })}
                  onImport={() =>
                    change({ intensity: 100, waves: true, fillPhoto: false })
                  }
                />
              )}
              {sky !== "plain" && prefs.waves && (
                <label>
                  {t("Intensité", "Intensity")}
                  <input
                    type="range"
                    min="5"
                    max="100"
                    step="5"
                    value={prefs.intensity}
                    onChange={(e) =>
                      change({ intensity: e.target.valueAsNumber })
                    }
                  />
                </label>
              )}
              {sky !== "plain" && (
                <label>
                  {t("Afficher le décor", "Show scenery")}
                  <input
                    type="checkbox"
                    checked={prefs.waves}
                    onChange={(e) => change({ waves: e.target.checked })}
                  />
                </label>
              )}
              <label>
                Animations
                <select
                  value={prefs.motion}
                  onChange={(e) => change({ motion: e.target.value })}
                >
                  <option value="system">
                    {reduced
                      ? t("Système · réduites", "System · reduced")
                      : t("Système · activées", "System · on")}
                  </option>
                  <option value="on">{t("Activées", "On")}</option>
                  <option value="off">{t("Désactivées", "Off")}</option>
                </select>
              </label>
              <h3 id="pref1">Widgets</h3>
              <label>
                Liquid Glass
                <input
                  type="checkbox"
                  checked={prefs.glass}
                  onChange={(e) => change({ glass: e.target.checked })}
                />
              </label>
              <label>
                {t("Opacité", "Opacity")} · {prefs.cardOpacity} %
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={prefs.cardOpacity}
                  onChange={(e) =>
                    change({ cardOpacity: e.target.valueAsNumber })
                  }
                />
              </label>
              <label>
                {t("Flou", "Blur")} · {prefs.cardBlur} px
                <input
                  type="range"
                  min="0"
                  max="48"
                  value={prefs.cardBlur}
                  onChange={(e) => change({ cardBlur: e.target.valueAsNumber })}
                />
              </label>
              <button onClick={() => open("widgets")}>
                <LayoutDashboard />
                {t("Organiser les widgets", "Arrange widgets")}
              </button>
              <h3 id="pref2">{t("Chrono", "Timer")}</h3>
              <label>
                {t("Inspection WCA · 15 s", "WCA inspection · 15 s")}
                <input
                  type="checkbox"
                  checked={prefs.inspection}
                  onChange={(e) => change({ inspection: e.target.checked })}
                />
              </label>
              <small>
                {t(
                  "Relâchez la touche du chrono une fois pour inspecter, puis maintenez-la et relâchez pour démarrer. Avec le GAN, inspectez après le dernier coup du mélange.",
                  "Release the timer key once to inspect, then hold and release to start. With GAN, inspection starts after scrambling.",
                )}
              </small>
              {modelPicker}
              <button onClick={() => open("triggers")}>
                <Parentheses />
                {titles.triggers}
              </button>
              <label>
                {t("Maintien", "Hold")} · {delay} ms
                <input
                  type="range"
                  min="0"
                  max="1000"
                  step="50"
                  value={delay}
                  onChange={(e) => change({ delay: +e.target.value })}
                />
              </label>
              {fullscreenButton}
              {(
                [
                  ["sounds", t("Son de fin", "Finish sound")],
                  ["records", t("Son de record", "Record sound")],
                  [
                    "alerts",
                    t(
                      "Sons d’inspection · 8 et 12 s",
                      "Inspection sounds · 8 and 12 s",
                    ),
                  ],
                ] as const
              ).map(([field, title]) => (
                <label key={field}>
                  {title}
                  <input
                    type="checkbox"
                    checked={prefs[field]}
                    onChange={(e) => {
                      change({ [field]: e.target.checked });
                      if (e.target.checked)
                        cue(
                          field === "records"
                            ? "record"
                            : field === "alerts"
                              ? "eight"
                              : "solve",
                        );
                    }}
                  />
                </label>
              ))}
              <h3 id="pref3">{titles.help}</h3>
              <Shortcuts keys={keys} set={(keys) => change({ keys })} t={t} />
              <h3 id="pref4">{t("Données", "Data")}</h3>
              <button onClick={() => open("profile")}>
                <UserRound />
                {t("Compte et carte de profil", "Account and profile card")}
              </button>
              <Sync t={t} onMerged={() => void afterImport()} />
              <small>
                {t(
                  "Le bouton Importer accepte aussi le JSON Android 1.63 et ses reconstitutions.",
                  "Import also accepts Android 1.63 JSON and reconstructions.",
                )}
              </small>
              <ExportCsv all={stored?.map(timedAttempt) ?? []} t={t} full />
              <div className="choices">
                <button
                  className="border"
                  disabled={
                    !stored ||
                    !personal ||
                    !cases ||
                    !groups ||
                    !progress ||
                    !named
                  }
                  onClick={() => {
                    const url = URL.createObjectURL(
                      new Blob(
                        [
                          backup(
                            stored ?? [],
                            personal,
                            cases,
                            groups,
                            rules,
                            progress,
                            named,
                          ),
                        ],
                        {
                          type: "application/json",
                        },
                      ),
                    );
                    const a = document.createElement("a");
                    a.href = url;
                    a.download = "tracube.json";
                    a.click();
                    setTimeout(() => URL.revokeObjectURL(url), 2000);
                  }}
                >
                  <Download />
                  {t("Sauvegarder", "Back up")}
                </button>
                <label className="border upload">
                  <Upload />
                  {t("Importer", "Import")}
                  <input
                    aria-label="JSON"
                    type="file"
                    accept=".json"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      e.currentTarget.value = "";
                      try {
                        const n = await restore(await file.text());
                        if (n) await afterImport();
                        notify(
                          t("Essais importés", "Imported attempts") + " · " + n,
                        );
                      } catch (error) {
                        notify(
                          error instanceof Error &&
                            ["Custom conflict", "Duplicate name"].includes(
                              error.message,
                            )
                            ? t(
                                "Import annulé · Conflit de cas ou de groupe personnel.",
                                "Import cancelled · Conflicting custom case or group.",
                              )
                            : error instanceof Error &&
                                error.message === "Variant conflict"
                              ? t(
                                  "Import annulé · Une variante de ce nom a une autre solution.",
                                  "Import cancelled · A variant with this name has a different solution.",
                                )
                              : t("Fichier invalide", "Invalid file"),
                        );
                      }
                      open(null);
                    }}
                  />
                </label>
              </div>
              <small>
                {t(
                  "Sauvegardez vos temps avant de changer de navigateur ou de site.",
                  "Back up your times before changing browsers or sites.",
                )}
              </small>
              {import.meta.env.MODE !== "windows" &&
                import.meta.env.VITE_WINDOWS_DOWNLOAD === "1" && (
                  <a
                    className="windowsDownload"
                    href={import.meta.env.BASE_URL + "Tracube.exe"}
                    download="Tracube.exe"
                  >
                    <Download />
                    {t(
                      "Télécharger pour Windows 64 bits",
                      "Download for Windows x64",
                    )}
                    <small>
                      {t(
                        "Chrome ou Edge · Non signé",
                        "Chrome or Edge · Unsigned",
                      )}
                    </small>
                  </a>
                )}
            </div>
          </main>
        )}
        {page === 3 && (
          <Progress
            key={event + sessionId}
            session={sessionButton}
            event={event}
            t={t}
            series={series}
            detail={detail}
            globalSolves={globalSolves}
            averages={averages}
            openHistory={() => open("history")}
            change={() => open("mode")}
          />
        )}
      </Activity>
      {modal === "eye" && (
        <Eye close={() => open(null)} motion={motion} t={t} />
      )}
      {view && !isEditor(view) && (
        <Screen
          key={view + recordId}
          view={view}
          title={titles[view]}
          t={t}
          parent={
            parentView ? titles[parentView] : (labels[page] ?? titles.settings)
          }
          back={back}
        >
          {view === "detail" && !selected && (
            <p role="status">
              {!stored
                ? t("Chargement…", "Loading…")
                : t(
                    "Ce temps est introuvable dans ce navigateur.",
                    "This solve is not saved in this browser.",
                  )}
            </p>
          )}
          {view === "widgets" && (
            <WidgetEditor
              source={deskProps}
              layouts={layouts}
              save={saveLayouts}
              t={t}
            >
              {modelPicker}
            </WidgetEditor>
          )}
          {view === "panels" && <Desk {...deskProps} compact />}
          {view === "vision" && <Vision t={t} />}
          {view === "triggers" && (
            <TriggerEditor
              t={t}
              items={rules}
              mix={mix}
              save={(next) =>
                void triggers
                  .put(next, "order")
                  .catch(() =>
                    notify(t("Enregistrement impossible", "Could not save")),
                  )
              }
            />
          )}
          {view === "profile" && (
            <div className="accountGrid">
              <div className="profileSheet">
                <ProfileCard
                  name={prefs.nickname}
                  t={t}
                  list={globalSolves}
                  rename={(nickname) => change({ nickname })}
                />
                <button className="border" onClick={() => go(3)}>
                  <ChartNoAxesCombined />
                  {labels[3]}
                </button>
              </div>
              <Account cloud={cloud} t={t} />
            </div>
          )}
          {view === "history" && (
            <>
              <div className="historyTools" ref={historyView.tools}>
                {globalHistory ? (
                  <>
                    <select
                      aria-label={t(
                        "Session de l’historique",
                        "History session",
                      )}
                      value={historySession ?? sessionId}
                      onChange={(e) => {
                        filterSession(e.target.value);
                        historyView.search("");
                      }}
                    >
                      <option value="*">
                        {t("Toutes les sessions", "All sessions")}
                      </option>
                      <option value="">{t("Principale", "Main")}</option>
                      {named?.map((a) => (
                        <option key={a.id} value={a.id}>
                          {a.name}
                        </option>
                      ))}
                    </select>
                    <select
                      aria-label={t("Épreuve de l’historique", "History event")}
                      value={historyEvent ?? event}
                      onChange={(e) => {
                        filterEvent(e.target.value);
                        historyView.search("");
                      }}
                    >
                      <option value="*">
                        {t("Toutes les épreuves", "All events")}
                      </option>
                      {[
                        ...new Set([event, ...(stored ?? []).map(eventOf)]),
                      ].map((id) => (
                        <option key={id} value={id}>
                          {eventNames[id]}
                        </option>
                      ))}
                    </select>
                  </>
                ) : (
                  <strong>
                    {trained || (page === 0 && timerCase)
                      ? caseName(task)
                      : eventNames[event]}
                  </strong>
                )}
                <span>{historyView.count}</span>
                {!(trained && flow) && (
                  <label className="searchBox">
                    <Search />
                    <input
                      type="search"
                      aria-label={t("Rechercher un temps", "Search solves")}
                      placeholder={t(
                        "Temps, cas ou mélange",
                        "Time, case or scramble",
                      )}
                      value={historyView.text}
                      onChange={(e) => historyView.search(e.target.value)}
                    />
                  </label>
                )}
                {page === 0 && recent.length > 1 && (
                  <button onClick={() => go(3)}>
                    <Trace times={recent} />
                    {t("Tendance", "Trend")}
                  </button>
                )}
                {page === 0 && (
                  <button
                    disabled={!mix.length}
                    aria-label={titles.entry}
                    title={titles.entry}
                    className="border addTime"
                    onClick={() => open("entry")}
                  >
                    <Plus />
                    <span>{titles.entry}</span>
                  </button>
                )}
              </div>
              {trained && flow && rows.length ? (
                <FlowReview rows={rows} t={t} detail={detail} />
              ) : historyView.count === 0 && historyView.query ? (
                <p>
                  {t(
                    "Aucun résultat pour cette recherche.",
                    "No matching solves.",
                  )}
                </p>
              ) : (
                <>
                  {history(
                    historyView.shown,
                    historyList.length,
                    historyView.indices,
                  )}
                  {historyView.count > historyView.shown.length && (
                    <button
                      className="border moreRows"
                      onClick={historyView.more}
                    >
                      {t("Voir plus", "Show more")} · {historyView.shown.length}{" "}
                      / {historyView.count}
                    </button>
                  )}
                </>
              )}
            </>
          )}
          {view === "detail" && selected && (
            <>
              <div className="row solveHeading">
                <h2>{resultTime(selected)}</h2>
                <span>
                  {!selected.caseId && eventNames[eventOf(selected)] + " · "}
                  {selected.caseId &&
                    (selected.section?.name ??
                      selected.custom?.name ??
                      selected.caseId) + " · "}
                  {selected.variant && variantLabel(selected, t) + " · "}
                  {sources[selected.source]} ·{" "}
                  {new Date(selected.date).toLocaleString(lang, {
                    dateStyle: "medium",
                    timeStyle: "short",
                  })}
                  {selected.status !== "ok" &&
                    " · " + statuses[selected.status]}
                </span>
                <ResultActions
                  last={selected}
                  t={t}
                  edit={(a) => {
                    select(a);
                    if (a.id === last?.id) show(a);
                  }}
                  remove={(a) => {
                    undo(a);
                    if (last?.id === a.id) show(undefined);
                    select(undefined);
                    back();
                  }}
                />
              </div>
              {selected.flow ? (
                <p className="alg">
                  {caseLabel(selected)} ·{" "}
                  {selected.moves.map((m) => m.move).join(" ")}
                </p>
              ) : (
                <>
                  {selected.mobile?.raw && !selected.scramble.length ? (
                    <p className="alg">{selected.mobile.raw}</p>
                  ) : selected.multi ? (
                    selected.multi.map((m, i) => (
                      <p key={i} className="alg">
                        {i + 1}. {m.join(" ")}
                      </p>
                    ))
                  ) : !selected.moves.length ? (
                    <ScrambleReview
                      moves={selected.scramble}
                      event={eventOf(selected)}
                      t={t}
                      rules={rules}
                    />
                  ) : (
                    <details className="replayMix">
                      <summary>{t("Mélange", "Scramble")}</summary>
                      <p className="alg">
                        <Sequence moves={selected.scramble} rules={rules} />
                      </p>
                    </details>
                  )}
                </>
              )}
              {selected.moves.length > 0 && (
                <>
                  <Replay
                    start={replayStart}
                    attempt={selected}
                    t={t}
                    run={trainSection}
                  />
                  {!selected.mobile && (
                    <>
                      {" "}
                      <small>
                        {selected.flow ? (
                          t("Cube virtuel", "Virtual cube")
                        ) : (
                          <>
                            {t("Réaction estimée", "Estimated reaction")}{" "}
                            {selected.reaction === undefined ||
                            selected.moves[0].recovered
                              ? "—"
                              : format(selected.reaction) + " s"}
                          </>
                        )}{" "}
                        · {selected.moves.length} {t("mouvements", "moves")} ·{" "}
                        {selected.flow && !selected.flow.timed
                          ? t("Chrono désactivé", "Timer off")
                          : (timingNotice(selected) ??
                            t("Temps à réception", "Reception time"))}
                      </small>
                      <button
                        className="primary"
                        onClick={() => practice(selected)}
                      >
                        {selected.flow
                          ? t("Reprendre cette position", "Retry this position")
                          : t("Travailler ce cas", "Practice this case")}
                      </button>
                    </>
                  )}{" "}
                </>
              )}
            </>
          )}
          {view === "help" && (
            <>
              <Shortcuts keys={keys} set={(keys) => change({ keys })} t={t} />
              <p>
                {t(
                  "Bibliothèque · Maj + clic sélectionne plusieurs cas pour modifier leur statut. Échap quitte la sélection.",
                  "Library · Shift + click selects several cases to update their status. Escape cancels selection.",
                )}
              </p>
              <p>
                {keyLabel} ·{" "}
                {inspection &&
                  t(
                    "Appuyez une première fois pour inspecter. ",
                    "Press once for inspection. ",
                  )}
                {t(
                  "Maintenez puis relâchez pour démarrer. Appuyez à nouveau pour arrêter. Échap annule.",
                  "Hold then release to start. Press again to stop. Escape cancels.",
                )}
              </p>
              <p>
                {t(
                  "Cube connecté · Échap pour recommencer. Maj + " +
                    labelKey(keys.repeat, t) +
                    " pour enchaîner après un essai.",
                  "Smart cube · Escape to restart. Shift + " +
                    labelKey(keys.repeat, t) +
                    " for the next attempt.",
                )}
              </p>
              <p>
                {t(
                  "Simulateur · U R F D L B, Maj pour le sens inverse.",
                  "Simulator · U R F D L B, Shift for inverse turns.",
                )}
              </p>
            </>
          )}
        </Screen>
      )}
      {popup && modal && modal !== "eye" && (
        <Dialog
          title={titles[modal]}
          close={() => {
            if (modal === "connect" && device.connecting) device.close();
            holdScore(undefined);
            open(null);
          }}
        >
          {modal === "battle" && (
            <BattleLobby battle={battle} t={t} close={() => open(null)} />
          )}
          {modal === "sessions" && (
            <Sessions
              rows={stored ?? []}
              list={named ?? []}
              active={sessionId}
              t={t}
              choose={(sessionId) => {
                change({ sessionId });
                show(undefined);
                open(null);
              }}
            />
          )}
          {modal === "flow" && flow && (
            <FlowOptions
              config={flow.options}
              t={t}
              submit={(infinite) => {
                change({ infinite });
                changeCase(infiniteTask(infinite));
              }}
            />
          )}
          {modal === "mode" && (
            <>
              <EventMenu
                choose={changeEvent}
                id={event}
                t={t}
                count={prefs.multiCount}
                resize={(multiCount) => change({ multiCount })}
              />
              {page === 0 && (
                <div className="eventTools">
                  {event === "333" && (
                    <>
                      <button onClick={daily}>
                        <CalendarDays />
                        {t("Mélange du jour", "Daily scramble")}
                      </button>
                      <button onClick={smartScramble}>
                        <Bluetooth />
                        {t("Mélange intelligent", "Smart scramble")}
                      </button>
                    </>
                  )}
                  <button onClick={() => open("triggers")}>
                    <Parentheses />
                    {titles.triggers}
                  </button>
                </div>
              )}
            </>
          )}
          {modal === "entry" && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const ms =
                  pending ??
                  Number(
                    String(
                      new FormData(e.currentTarget).get("seconds"),
                    ).replace(",", "."),
                  ) * 1000;
                if (!savingEntry && ms > 0 && ms < 86400000) {
                  void manualSave(
                    Math.round(ms),
                    pending !== undefined ? "keyboard" : "entry",
                    scored
                      ? Number(new FormData(e.currentTarget).get("score"))
                      : undefined,
                  );
                }
              }}
            >
              <label>
                {t("Temps en secondes", "Time in seconds")}
                <input
                  autoFocus={pending === undefined}
                  defaultValue={pending === undefined ? "" : pending / 1000}
                  readOnly={pending !== undefined}
                  required
                  name="seconds"
                  inputMode="decimal"
                  pattern="[0-9]{1,5}([.,][0-9]{1,3})?"
                  placeholder="21.45"
                />
              </label>
              {scored && (
                <label>
                  {event === "333fm"
                    ? t("Nombre de mouvements", "Move count")
                    : t("Cubes résolus", "Solved cubes") +
                      " / " +
                      prefs.multiCount}
                  <input
                    name="score"
                    autoFocus={pending !== undefined}
                    type="number"
                    min={event === "333fm" ? 1 : 0}
                    max={event === "333fm" ? 999 : prefs.multiCount}
                    required
                  />
                </label>
              )}
              <button className="primary" disabled={savingEntry || !mix.length}>
                {t("Enregistrer", "Save")}
              </button>
              {notice && <small role="alert">{notice}</small>}
            </form>
          )}
          {modal === "connect" &&
            (d?.synced ? (
              <>
                <p>
                  {info.name || sources[d.source]} · {caseName(d.task)}
                  {info.battery !== undefined && " · " + info.battery + " %"}
                </p>
                {d.source === "gan" && (
                  <small>
                    Firmware · {info.firmware || t("inconnu", "unknown")}
                  </small>
                )}
                {task.family !== freeId && options}
                {d.state === solved &&
                  !d.calibration &&
                  !d.calibrated &&
                  !solving &&
                  !d.result && (
                    <button
                      onClick={() => {
                        open(null);
                        device.calibrate();
                      }}
                    >
                      {t("Repère des six faces", "Six-face orientation")}
                    </button>
                  )}
                {!trained && (
                  <button
                    className="primary"
                    onClick={() =>
                      page === 0 || d.task.id === freeId
                        ? smartScramble()
                        : go(1)
                    }
                  >
                    {t("Reprendre", "Resume")} · {caseName(d.task)}
                  </button>
                )}
                {d.source === "gan" && (
                  <button className="reset" onClick={forgetPairing}>
                    {t("Oublier ce cube", "Forget this cube")}
                  </button>
                )}
                <button
                  className="border"
                  onClick={() => {
                    device.close();
                    open(null);
                  }}
                >
                  {t("Déconnecter", "Disconnect")}
                </button>
              </>
            ) : page === 0 && event !== "333" ? (
              <button
                className="primary"
                onClick={() => {
                  change({ event: "333" });
                  show(undefined);
                  seekMix(undefined);
                }}
              >
                {t("Passer au 3×3", "Switch to 3×3")}
              </button>
            ) : (
              connection
            ))}
        </Dialog>
      )}
      {(notice || deleted) && (
        <div className="toast" role="status">
          {notice || t("Temps supprimé", "Time deleted")}
          {deleted && (
            <button
              onClick={() => {
                void attempts.put({ ...deleted, edited: Date.now() });
                undo(undefined);
              }}
            >
              {t("Annuler", "Undo")}
            </button>
          )}
        </div>
      )}
    </div>
  );
  return (
    <AnimationEnabled.Provider value={motion}>
      <CubeModel.Provider value={prefs.cubeModel}>
        <YellowTop.Provider
          value={
            modal === "detail" && selected
              ? !!selected.caseId &&
                selected.caseId !== freeId &&
                !selected.section
              : yellow
          }
        >
          <Learning.Provider value={{ level, mark }}>{app}</Learning.Provider>
        </YellowTop.Provider>
      </CubeModel.Provider>
    </AnimationEnabled.Provider>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
if (
  import.meta.env.PROD &&
  import.meta.env.MODE !== "windows" &&
  "serviceWorker" in navigator
)
  void navigator.serviceWorker.register(base + "sw.js");
