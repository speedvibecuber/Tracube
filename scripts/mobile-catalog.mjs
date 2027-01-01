// Run from the Web repo after building Android. Resolve esbuild from Android,
// so this optional sync check adds no tool dependency to the PWA or its CI.
import { createRequire } from "node:module";
import { readFileSync, writeFileSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { resolve, join } from "node:path";
import { strict as assert } from "node:assert";
const root = resolve(process.argv[2] || "../Tracube-mobile");
const req = createRequire(join(root, "package.json"));
const { buildSync } = req("esbuild");
const data = req("./build/cases.json");
const usage = req("./src/usage.json").cases;
function load(files, dir) {
  const temp = mkdtempSync(join(tmpdir(), "tracube-catalog-"));
  const output = join(temp, "bundle.cjs");
  try {
    buildSync({
      stdin: {
        contents: files
          .map((name) => "export * from " + JSON.stringify("./src/" + name))
          .join(";"),
        resolveDir: dir,
      },
      outfile: output,
      bundle: true,
      platform: "node",
      resolveExtensions: [".ts", ".js", ".json"],
    });
    return req(output);
  } finally {
    rmSync(temp, { recursive: true });
  }
}
const { physicalNotation, displayTurn } = load(["cfop.ts"], root);
const { apply, atFocus, exercises, slots } = load(
  ["cube.ts", "cfop.ts"],
  process.cwd(),
);
const variants = data.filter((c) =>
  ["OLL", "PLL", "2-look OLL", "2-look PLL"].includes(c.family),
);
const out = Object.fromEntries(
  variants.map((c) => [
    c.id,
    {
      name: c.name,
      group: c.family,
      odds: c.odds ?? 0,
      goal: c.goal,
      setup: c.native.map(displayTurn),
      recommended: usage[c.id]?.index ?? -1,
      choices: c.algorithms.map((text) => ({
        text,
        turns: physicalNotation(text).map(displayTurn),
      })),
    },
  ]),
);
// Neither the visible Android number nor the stable ID is a Web case number.
// Match the actual positions up to a U adjustment and check all four slots.
const mapping = [];
for (const slot of slots) {
  const web = exercises.filter(
    (w) => w.family === "F2L" && w.focus.slot === slot,
  );
  const mobile = data.filter((c) => c.family === "F2L" && c.slot === slot);
  assert.equal(mobile.length, 41);
  for (const c of mobile) {
    const from = Number(c.id.split("-")[1]) - 1;
    const start = apply(c.native.map(displayTurn));
    const matches = web.filter((w) =>
      [[], ["U"], ["U2"], ["U'"]].some((u) =>
        atFocus(w, apply([...u, ...w.solution], start)),
      ),
    );
    assert.equal(matches.length, 1, c.id);
    const to = Number(matches[0].id.slice(-2));
    if (mapping[from] !== undefined) assert.equal(mapping[from], to, c.id);
    mapping[from] = to;
  }
}
assert.equal(new Set(mapping).size, 41);
const files = {
  "src/mobile-cases.json":
    JSON.stringify(out, null, 1).replace(
      /\[\s*\n\s*("[^\[\]]+")\s*\n\s*\]/g,
      (v) => JSON.stringify(JSON.parse(v)),
    ) + "\n",
  "src/mobile-f2l.json": JSON.stringify(mapping) + "\n",
};
for (const [file, text] of Object.entries(files)) {
  if (process.argv.includes("--check"))
    assert.equal(readFileSync(file, "utf8"), text, file);
  else writeFileSync(file, text);
}
console.log(
  "Checked",
  variants.length,
  "last-layer cases and",
  slots.length * mapping.length,
  "F2L positions.",
);
