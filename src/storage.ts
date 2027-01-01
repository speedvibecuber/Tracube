import { keyFor } from "./account";
import { phoneCase } from "./phoneCases";
import { validTriggers, type Trigger } from "./triggers";
import { eventOf, isEvent, validScramble } from "./events";
import { validFlow, infiniteId } from "./infinite";
import { extract } from "./cubies";
import { allCases, type Personal } from "./catalog";
import { personalVariant } from "./variants";
import Dexie, { type Table } from "dexie";
import type { Attempt } from "./training";
import {
  customTask,
  validGroup,
  nameKey,
  type CustomCase,
  type StudyGroup,
} from "./custom";
import { sectionTask } from "./splits";
import { validMove, solved } from "./cube";
export const db = new Dexie(keyFor("tracube-v1"));
db.version(1).stores({ attempts: "id,date,source" });
db.version(2).stores({ variants: "[caseId+name]" });
db.version(3).stores({ customCases: "id", studyGroups: "id" });
db.version(4).stores({ triggers: "" });
db.version(5).stores({ learning: "id" });
db.version(6).stores({ sessions: "id,created" });
export type Session = { id: string; name: string; created: number };
export const sessions: Table<Session, string> = db.table("sessions");
const validSession = (s: Session) =>
  s &&
  typeof s.id === "string" &&
  s.id.length > 0 &&
  s.id.length <= 80 &&
  typeof s.name === "string" &&
  s.name.trim().length > 0 &&
  s.name.length <= 48 &&
  Number.isFinite(s.created);
export const levels = ["learning", "new", "learned"] as const;
export type Level = (typeof levels)[number];
export type LearningRecord = { id: string; level: Level; updated: number };
export const learning: Table<LearningRecord, string> = db.table("learning");
export function setLevel(ids: string[], level: Level) {
  return db.transaction("rw", customCases, learning, async () => {
    const known = await knownIds();
    if (!levels.includes(level) || !ids.every((id) => known.has(id)))
      throw Error("Invalid learning state");
    // Keep explicit resets so a later import cannot resurrect old progress.
    const updated = Date.now();
    await learning.bulkPut(ids.map((id) => ({ id, level, updated })));
  });
}
export const triggers: Table<Trigger[], string> = db.table("triggers");
export const customCases: Table<CustomCase, string> = db.table("customCases");
export const studyGroups: Table<StudyGroup, string> = db.table("studyGroups");
export const variants: Table<Personal, [string, string]> = db.table("variants");
export const attempts: Table<Attempt, string> = db.table("attempts");
export function backup(
  rows: Attempt[],
  personal: Personal[] = [],
  cases: CustomCase[] = [],
  groups: StudyGroup[] = [],
  triggerRules?: Trigger[],
  progress?: LearningRecord[],
  namedSessions?: Session[],
) {
  return JSON.stringify({
    format: "tracube",
    version: 1,
    attempts: rows,
    sessions: namedSessions,
    variants: personal,
    cases,
    groups,
    triggerRules,
    progress,
  });
}
const finite = (n: unknown) =>
  typeof n === "number" && Number.isFinite(n) && n >= 0;
export function valid(a: Attempt) {
  if (!a || typeof a !== "object" || !Array.isArray(a.scramble)) return false;
  if (
    a.sessionId !== undefined &&
    (typeof a.sessionId !== "string" || !a.sessionId || a.sessionId.length > 80)
  )
    return false;
  if (
    a.mobile !== undefined &&
    (!a.mobile ||
      typeof a.mobile.syncId !== "string" ||
      !/^(m|w)-[a-zA-Z0-9_-]{1,100}$/.test(a.mobile.syncId) ||
      typeof a.mobile.raw !== "string" ||
      a.mobile.raw.length > 16000)
  )
    return false;
  if (a.edited !== undefined && !finite(a.edited)) return false;
  if (a.manualStop !== undefined && typeof a.manualStop !== "boolean")
    return false;
  if (a.flow !== undefined || a.caseId === infiniteId) {
    if (typeof a.initial !== "string") return false;
    try {
      extract(a.initial);
      if (!validFlow(a)) return false;
    } catch {
      return false;
    }
  }
  if (a.section !== undefined || String(a.caseId).startsWith("phase:")) {
    const task = a.section && sectionTask(a.scramble, a.section);
    if (
      !task ||
      task.id !== a.caseId ||
      task.target !== a.initial ||
      a.variant ||
      a.custom ||
      a.personal
    )
      return false;
  }
  if (a.custom !== undefined || String(a.caseId).startsWith("custom:")) {
    const task = a.custom && customTask(a.custom);
    if (
      !task ||
      task.id !== a.caseId ||
      a.variant ||
      a.personal ||
      task.target !== a.initial ||
      task.scramble.join(" ") !== a.scramble.join(" ")
    )
      return false;
  }
  return (
    typeof a.id === "string" &&
    (a.caseId === undefined || typeof a.caseId === "string") &&
    (a.variant === undefined ||
      a.variant === "two-look" ||
      (a.variant === "mobile" &&
        Number.isInteger(a.phoneIndex) &&
        !!phoneCase(a.caseId ?? "")?.choices[a.phoneIndex!]) ||
      a.variant === "personal") &&
    (a.variant === "personal"
      ? a.personal?.caseId === a.caseId &&
        !!a.personal &&
        !!personalVariant(a.personal)
      : a.personal === undefined) &&
    a.id.length > 0 &&
    finite(a.ms) &&
    finite(a.date) &&
    a.date < 8.64e15 &&
    ["ok", "strict", "lost", "disconnect", "cancel"].includes(a.status) &&
    ["ok", "+2", "DNF"].includes(a.penalty) &&
    ["gan", "sim", "entry", "keyboard"].includes(a.source) &&
    typeof a.initial === "string" &&
    a.initial.split("").sort().join("") === solved.split("").sort().join("") &&
    (a.event === undefined ||
      (isEvent(a.event) &&
        (!!a.mobile || ["keyboard", "entry"].includes(a.source)))) &&
    validScramble(eventOf(a), a.scramble) &&
    (a.multi === undefined ||
      (a.event === "333mbf" &&
        Array.isArray(a.multi) &&
        a.multi.length >= 2 &&
        a.multi.length <= 100 &&
        a.multi.every((m) => validScramble("333mbf", m)))) &&
    (a.score === undefined ||
      (Number.isInteger(a.score) &&
        a.score >= 0 &&
        (a.event === "333mbf"
          ? a.score <= (a.multi?.length ?? 0)
          : a.event === "333fm" && a.score <= 999))) &&
    Array.isArray(a.moves) &&
    a.moves.every(
      (m) => typeof m.move === "string" && validMove(m.move) && finite(m.at),
    )
  );
}

async function writeItem<T extends CustomCase | StudyGroup>(
  table: Table<T, string>,
  entry: T,
  importing: boolean,
) {
  if (
    (await table.toArray()).some(
      (item) =>
        item.id !== entry.id && nameKey(item.name) === nameKey(entry.name),
    )
  )
    throw Error("Duplicate name");
  const old = await table.get(entry.id);
  if (importing && old) {
    if (
      old.name !== entry.name ||
      ("ids" in entry && "ids" in old
        ? entry.ids.join(" ") !== old.ids.join(" ")
        : "moves" in entry &&
          "moves" in old &&
          (entry.moves.join(" ") !== old.moves.join(" ") ||
            entry.fingertricks !== old.fingertricks))
    )
      throw Error("Custom conflict");
    return;
  }
  await table.put(entry);
}

export function storeCase(entry: CustomCase) {
  return db.transaction("rw", customCases, async () => {
    if (!customTask(entry)) throw Error("Invalid case");
    await writeItem(customCases, entry, false);
  });
}
async function knownIds() {
  return new Set([
    ...allCases.map((t) => t.id),
    ...(await customCases.toCollection().primaryKeys()),
  ]);
}
export function storeGroup(group: StudyGroup) {
  return db.transaction("rw", customCases, studyGroups, async () => {
    if (!validGroup(group, await knownIds())) throw Error("Invalid group");
    await writeItem(studyGroups, group, false);
  });
}
export function removeCase(id: string) {
  return db.transaction("rw", customCases, studyGroups, learning, async () => {
    await customCases.delete(id);
    await learning.delete(id);
    await studyGroups
      .filter((group) => group.ids.includes(id))
      .modify((group) => {
        group.ids = group.ids.filter((item) => item !== id);
      });
  });
}
export async function restore(data: string) {
  const payload = JSON.parse(data);
  if (
    payload?.version === 1 &&
    payload.format === undefined &&
    Array.isArray(payload.solves)
  ) {
    const { mergePhone } = await import("./mobile");
    return mergePhone(payload);
  }
  if (
    payload?.format !== "tracube" ||
    payload.version !== 1 ||
    !Array.isArray(payload.attempts) ||
    (payload.sessions !== undefined &&
      (!Array.isArray(payload.sessions) ||
        !payload.sessions.every(validSession))) ||
    (payload.progress !== undefined && !Array.isArray(payload.progress)) ||
    (payload.triggerRules !== undefined &&
      !validTriggers(payload.triggerRules)) ||
    (payload.cases !== undefined &&
      (!Array.isArray(payload.cases) || !payload.cases.every(customTask))) ||
    (payload.groups !== undefined && !Array.isArray(payload.groups)) ||
    !payload.attempts.every(valid) ||
    (payload.variants !== undefined &&
      (!Array.isArray(payload.variants) ||
        !payload.variants.every(personalVariant)))
  )
    throw Error("Invalid backup");
  return db.transaction(
    "rw",
    [
      attempts,
      variants,
      customCases,
      studyGroups,
      triggers,
      learning,
      sessions,
    ],
    async () => {
      for (const session of payload.sessions ?? []) {
        const local = await sessions.get(session.id);
        if (local && local.name !== session.name)
          throw Error("Session conflict");
        if (!local) await sessions.add(session);
      }
      const idsOfSessions = new Set(
        await sessions.toCollection().primaryKeys(),
      );
      if (
        payload.attempts.some(
          (a: Attempt) => a.sessionId && !idsOfSessions.has(a.sessionId),
        )
      )
        throw Error("Missing session");
      if (payload.triggerRules) {
        const imported: Trigger[] = payload.triggerRules;
        const current = await triggers.get("order");
        const combined = [
          ...imported,
          ...(current ?? []).filter(
            (rule) =>
              !imported.some(
                (r) =>
                  r.name.toLowerCase() === rule.name.toLowerCase() ||
                  r.moves.join(" ") === rule.moves.join(" "),
              ),
          ),
        ];
        if (!validTriggers(combined)) throw Error("Invalid groups");
        await triggers.put(combined, "order");
      }
      for (const entry of payload.cases ?? [])
        await writeItem(customCases, entry, true);
      const ids = await knownIds();
      const progress: LearningRecord[] = payload.progress ?? [];
      const existing = new Map(
        (await learning.toArray()).map((row) => [row.id, row.updated]),
      );
      const seen = new Set<string>();
      for (const row of progress) {
        if (
          !row ||
          !ids.has(row.id) ||
          !levels.includes(row.level) ||
          !Number.isSafeInteger(row.updated) ||
          row.updated < 0 ||
          seen.has(row.id)
        )
          throw Error("Invalid learning state");
        const { id, level, updated } = row;
        if ((existing.get(id) ?? -1) < updated)
          await learning.put({ id, level, updated });
        seen.add(id);
      }
      for (const group of payload.groups ?? []) {
        if (!validGroup(group, ids)) throw Error("Invalid group");
        await writeItem(studyGroups, group, true);
      }
      for (const entry of payload.variants ?? []) {
        const current = await variants.get([entry.caseId, entry.name]);
        if (!current) await variants.add(entry);
        else if (current.moves.join(" ") !== entry.moves.join(" "))
          throw Error("Variant conflict");
      }
      let count = 0;
      for (const a of payload.attempts)
        if (!(await attempts.get(a.id))) {
          await attempts.add(a);
          count++;
        }
      return count;
    },
  );
}
