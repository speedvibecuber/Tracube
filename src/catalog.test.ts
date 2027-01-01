import { firstLookDone, twoLook, personalVariant } from "./variants";
import { Drill } from "./training";
import { it, expect } from "vitest";
import { catalog, oriented, firstLayers, findCase } from "./catalog";
import { apply, inverse, solved, turn, setup, target } from "./cube";
import { routeBetween } from "./routeSolver";
it("validates all 78 last layer cases with the GAN facelet model", () => {
  expect(catalog.filter((c) => c.family === "PLL")).toHaveLength(21);
  expect(catalog.filter((c) => c.family === "OLL")).toHaveLength(57);
  expect(new Set(catalog.map((c) => c.target)).size).toBe(78);
  for (const c of catalog) {
    expect(firstLayers(c.target), c.id).toBe(true);
    expect(oriented(c.target), c.id).toBe(c.family === "PLL");
    expect(c.target).not.toBe(solved);
    expect(apply(c.solution, c.target)).toBe(solved);
  }
});
it("routes directly from arbitrary legal positions and rejects illegal states", () => {
  for (const a of [
    ["B", "L"],
    ["R", "U", "R'", "U'", "F2", "L", "B", "R"],
    setup,
  ]) {
    const from = apply(a);
    const to = turn(target, "U");
    const path = routeBetween(from, to);
    expect(apply(path, from)).toBe(to);
  }
  expect(() => routeBetween("invalid", target)).toThrow();
}, 30000);

function send(d: Drill, seq: string[]) {
  for (const move of seq.flatMap((m) =>
    m.endsWith("2") ? [m[0] + "'", m[0] + "'"] : [m],
  )) {
    d.feed({
      move,
      at: ((d.serial ?? 0) + 1) * 100,
      serial: ((d.serial ?? 0) + 1) % 256,
      recovered: false,
      cubeMs: null,
    });
  }
}
it("accepts every strict solution using two counterclockwise GAN quarter turns per half turn", () => {
  for (const task of catalog) {
    const d = new Drill("gan", true, false, task);
    send(d, task.scramble);
    expect(d.state, task.id).toBe(task.target);
    expect(d.readyAt, task.id).toBeDefined();
    send(d, task.solution);
    expect(d.result?.status, task.id).toBe("ok");
    expect(d.result?.caseId).toBe(task.id);
  }
});
it("corrects one slip and rejects stale or invalid routes after further slips", () => {
  const d = new Drill("gan");
  send(d, inverse([setup[0]]));
  expect(d.feedback).toBe("direction");
  expect(d.route[0]).toBe(setup[0][0] + "2");
  send(d, [d.route[0]]);
  expect(d.feedback).toBeUndefined();
  send(d, ["B"]);
  expect(d.feedback).toBe("face");
  expect(apply(d.route, d.state)).toBe(target);
  send(d, ["L"]);
  const old = d.plan!;
  expect(old.delay).toBe(700);
  send(d, ["D"]);
  const current = d.plan!;
  expect(current).not.toBe(old);
  const path = [...inverse(["B", "L", "D"]), ...setup.slice(1)];
  d.installRoute(old, path);
  expect(d.plan).toBe(current);
  d.installRoute(current, ["F"]);
  expect(current.status).toBe("failed");
  d.replan();
  d.installRoute(d.plan!, path);
  expect(d.plan).toBeUndefined();
  send(d, d.route);
  expect(d.state).toBe(target);
  expect(d.readyAt).toBeDefined();
});

it("covers unique OLL patterns and PLL permutations up to U turns and side colors", () => {
  for (const family of ["OLL", "PLL"]) {
    const patterns = new Map<string, string>();
    for (const task of catalog.filter((c) => c.family === family)) {
      const orbit = [[], ["U"], ["U2"], ["U'"]].map((seq) => {
        const state = apply(seq, task.target);
        if (family === "OLL") return state.replace(/[^U]/g, ".");
        const layer = [9, 18, 36, 45]
          .map((i) => state.slice(i, i + 3))
          .join("");
        const ring = "RFLB";
        return [...layer]
          .map((c) => (ring.indexOf(c) - ring.indexOf(layer[0]) + 4) % 4)
          .join("");
      });
      const key = orbit.sort()[0];
      expect(patterns.get(key), task.id).toBeUndefined();
      patterns.set(key, task.id);
    }
  }
});
it("accepts a different OLL permutation with intact lower layers, and replans the next case from it", () => {
  const task = findCase("OLL 27");
  const d = new Drill("gan", false, false, task);
  d.startAt(task.target, 0);
  expect(oriented(turn(solved, "D"))).toBe(false);
  const path = routeBetween(task.target, target);
  send(d, path);
  expect(d.result?.status).toBe("ok");
  expect(
    apply(
      d.result!.moves.map((m) => m.move),
      task.target,
    ),
  ).not.toBe(solved);
  const next = findCase("OLL 28");
  d.repeat(5000, next);
  expect(d.plan?.from).toBe(target);
  const setupNext = routeBetween(target, next.target);
  d.installRoute(d.plan!, setupNext);
  send(d, d.route);
  expect(d.state).toBe(next.target);
  expect(d.preparedFrom).toBe(target);
  expect(d.moves).toHaveLength(0);
}, 30000);

it("validates both looks of all 78 cases with real quarter turns", () => {
  for (const base of catalog) {
    const task = twoLook(base.id);
    const middle = apply(task.solution.slice(0, task.split), task.target);
    expect(firstLayers(middle), task.id).toBe(true);
    expect(firstLookDone(task, middle), task.id).toBe(true);
    for (const auf of [false, true]) {
      const d = new Drill("gan", true, auf, task);
      send(d, task.scramble);
      send(d, task.solution);
      expect(
        d.result?.status,
        task.id + " " + auf + " " + task.solution.join(" "),
      ).toBe("ok");
    }
  }
});
it("checks a custom sequence against the case, including an early goal", () => {
  const base = findCase("PLL T");
  const check = (moves: string[]) =>
    personalVariant({ caseId: base.id, moves, name: "Reverse" });
  expect(check(inverse(base.solution))?.target).toBe(base.target);
  expect(check([...base.solution, "R", "R'"])).toBeUndefined();
  expect(check(["x", ...base.solution])).toBeUndefined();
  expect(check(["R", "U"])).toBeUndefined();
  expect(check([])).toBeUndefined();
});

it("accepts a return to the original path and keeps the raw sensor after declaring solved", () => {
  const d = new Drill("gan");
  send(d, ["B"]);
  const stale = d.plan!;
  expect(stale.delay).toBe(700);
  send(d, ["B'", setup[0]]);
  expect(d.plan).toBeUndefined();
  expect(d.route).toEqual(setup.slice(1));
  d.installRoute(stale, null);
  expect(d.plan).toBeUndefined();
  const raw = d.sensorState;
  d.declareSolved(110);
  expect(d.state).toBe(solved);
  expect(d.sensorState).toBe(raw);
  expect(d.route).toEqual(setup);
  const resumed = new Drill("gan");
  resumed.alignSensor(d);
  resumed.startAt(raw, 120);
  expect(resumed.state).toBe(solved);
  expect(resumed.sensorState).toBe(raw);
});
