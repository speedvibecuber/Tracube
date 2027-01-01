import data from "./mobile-cases.json";
import type { Task } from "./catalog";
import { apply } from "./cube";

// Values generated from the supplied 1.63 catalog, physicalNotation(), and
// usage.cases. "turns" is the equivalent fixed-centre sequence for GAN.
export function phoneCase(id: string) {
  const key = id.toLowerCase().slice(0, 3) + "-" + id.slice(4);
  return Object.hasOwn(data, key) ? data[key as keyof typeof data] : undefined;
}
export function mobileChoice(task: Task, phoneIndex: number): Task {
  const c = phoneCase(task.id);
  if (!c || !c.choices[phoneIndex]) throw Error("Unknown algorithm");
  return {
    id: task.id,
    family: task.family,
    variant: "mobile",
    phoneIndex,
    scramble: c.setup,
    target: apply(c.setup),
    solution: c.choices[phoneIndex].turns,
  };
}
export const twoStep = Object.entries(data)
  .filter(([id]) => id.startsWith("2"))
  .map(([id, c]) => ({ ...c, id }));
