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
export const db = new Dexie("tracube-v1");
db.version(1).stores({ attempts: "id,date,source" });
db.version(2).stores({ variants: "[caseId+name]" });
db.version(3).stores({ customCases: "id", studyGroups: "id" });
db.version(4).stores({ triggers: "" });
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
) {
  return JSON.stringify({
    format: "tracube",
    version: 1,
    attempts: rows,
    variants: personal,
    cases,
    groups,
    triggerRules,
  });
}
const finite = (n: unknown) =>
  typeof n === "number" && Number.isFinite(n) && n >= 0;
function valid(a: Attempt) {
  if (!a || typeof a !== "object" || !Array.isArray(a.scramble)) return false;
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
      (isEvent(a.event) && ["keyboard", "entry"].includes(a.source))) &&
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
  return db.transaction("rw", customCases, studyGroups, async () => {
    await customCases.delete(id);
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
    payload?.format !== "tracube" ||
    payload.version !== 1 ||
    !Array.isArray(payload.attempts) ||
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
    attempts,
    variants,
    customCases,
    studyGroups,
    triggers,
    async () => {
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
