import { test, expect } from "@playwright/test";
test("Android history is searchable across sessions, with a working replay and no duplicate on reimport", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("./#settings");
  const backup = {
    version: 1,
    sessions: ["Session 1", "Soir"],
    solves: [
      {
        session: 1,
        event: 0,
        timeMs: 8450,
        date: 1700000000000,
        penalty: "none",
        scramble: "U R",
        smartCube: true,
        verified: true,
        moves: [
          { move: "R'", tMs: 0 },
          { move: "U'", tMs: 8450 },
        ],
      },
      {
        session: 0,
        event: 2,
        timeMs: 17540,
        date: 1700000000001,
        penalty: "+2",
        scramble: "R2 F",
      },
    ],
  };
  for (const n of [2, 0]) {
    await page.getByLabel("JSON", { exact: true }).setInputFiles({
      name: "Tracube.json",
      mimeType: "application/json",
      buffer: Buffer.from(JSON.stringify(backup)),
    });
    await expect(page.getByRole("status")).toContainText("importés · " + n);
  }
  await page.goto("./#timer/history");
  const rows = page.locator(".screen .history button");
  await expect(rows).toHaveCount(2);
  await page.getByRole("searchbox").fill("Soir");
  await expect(rows).toHaveCount(1);
  await rows.first().click();
  const cursor = page.getByLabel("Curseur");
  await cursor.fill("2");
  await expect(page.locator(".replay .row").first()).toContainText("8.45");
  await expect(page.locator(".replay canvas")).toBeInViewport();
  await page.getByRole("button", { name: "+2", exact: true }).click();
  await expect(page.locator(".solveHeading h2")).toContainText("10.45");
  await page.goto("./#settings");
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Exporter pour Android" }).click();
  let content = "";
  for await (const chunk of await (await download).createReadStream())
    content += chunk;
  const result = JSON.parse(content);
  expect(result.format).toBe("tracube-sync");
  expect(result.solves).toHaveLength(2);
  expect(
    result.solves.find((s: { event: number }) => s.event === 0),
  ).toMatchObject({
    penalty: "+2",
    timeMs: 8450,
    moves: backup.solves[0].moves,
    edited: expect.any(Number),
  });
});
test("clock, accent and in-place widget controls survive a reload", async ({
  page,
}) => {
  await page.goto("./");
  const app = page.locator(".app");
  await expect(app).toHaveAttribute("data-glass", "true");
  await expect(app).toHaveAttribute("data-gradient", "aurora");
  const goals = page.locator(".desk [data-widget=goals]");
  await goals.locator(".inlineTune").click();
  await goals.getByLabel("Résolutions par jour").fill("32");
  await goals.getByLabel("Hauteur · Objectifs").selectOption("260");
  await goals.locator(".inlineTune").click();
  await page.getByTitle("Réglages").click();
  await page.locator("#accent").selectOption("sunset");
  await page.keyboard.press("Escape");
  await page.getByTitle("Widgets").click();
  await page.getByLabel("Taille du chrono").fill("85");
  await page.keyboard.press("Escape");
  // Escape uses browser history. Reload only once the timer route is active.
  await expect(page.getByTestId("timer")).toBeVisible();
  await expect(page.getByRole("main", { name: "Widgets" })).toHaveCount(0);
  await page.reload();
  await expect(app).toHaveCSS("--dial", "0.85");
  await expect(app).toHaveAttribute("data-gradient", "sunset");
  await expect(goals).toHaveCSS("--panelHeight", "260px");
  await expect(goals).toContainText("0 / 32");
  const dot = page.getByTestId("timer").locator("i").first();
  await expect(dot).toBeVisible();
  expect(
    await dot.evaluate(
      (i) =>
        getComputedStyle(i).color === getComputedStyle(i.parentElement!).color,
    ),
  ).toBe(true);
});
test("phone probability and alternative algorithm can be practiced", async ({
  page,
}) => {
  await page.goto("./#library");
  await expect(page.locator(".odds")).toContainText("1/18");
  await expect(
    page.locator(".diagramGrid button[aria-pressed=true] .caseOdds"),
  ).toContainText("1/18");
  const choices = page.locator(".altAlgorithm");
  await expect(choices).toHaveCount(3);
  await expect(page.locator(".altAlgorithm[data-best=true]")).toHaveCount(1);
  await choices.nth(1).click();
  await expect(choices.nth(1)).toHaveAttribute("aria-pressed", "true");
  await page
    .getByRole("button", { name: "Travailler ce cas", exact: true })
    .click();
  await expect(page.locator(".caseToolbar")).toContainText("Algo 2");
});

test("import selects the mobile session, refreshes the timer and profile, exports only selected stats", async ({
  page,
}) => {
  await page.goto("./#settings");
  const backup = {
    version: 1,
    sessions: ["Club"],
    solves: [10, 9, 13, 11, 12].map((time, i) => ({
      session: 0,
      event: 0,
      timeMs: time * 1000,
      date: 1700000000000 + i,
      penalty: "none",
      scramble: "U R",
    })),
  };
  await page
    .getByLabel("JSON", { exact: true })
    .setInputFiles({
      name: "club.json",
      mimeType: "application/json",
      buffer: Buffer.from(JSON.stringify(backup)),
    });
  await expect(page.getByRole("status")).toContainText("importés · 5");
  await page.getByRole("link", { name: "Chrono", exact: true }).click();
  await expect(page.locator(".timeList")).toContainText("13.00");
  await expect(page.locator(".sessionSwitch")).toContainText("Club");
  await page.getByRole("link", { name: "Progression" }).click();
  await expect(page.locator("article .count")).toHaveText("5");
  await page.getByRole("link", { name: "Historique" }).click();
  await expect(page.locator(".historyItem")).toHaveCount(5);
  await page.locator("header button.profile").click();
  await expect(page.locator(".statCard dd")).toHaveText([
    "9.00",
    "11.00",
    "—",
    "—",
  ]);
  await page.getByLabel("Pseudo").fill("Lune");
  await page
    .getByRole("button", { name: "Personnaliser", exact: true })
    .click();
  await page
    .locator(".cardEditor fieldset")
    .getByRole("button", { name: "TPS", exact: true })
    .click();
  await page
    .locator(".cardEditor fieldset")
    .getByRole("button", { name: "Ao12", exact: true })
    .click();
  await page
    .locator(".cardEditor fieldset")
    .getByRole("button", { name: "Moyenne", exact: true })
    .click();
  await page.locator(".cardEditor input[type=number]").fill("7");
  await page.locator(".cardEditor input[type=number]").press("Enter");
  await page.reload();
  await expect(page.locator(".statCard dt")).toHaveText([
    "Record",
    "Ao5",
    "Moyenne",
    "Ao7",
  ]);
  await expect(page.locator(".statCard dd")).toHaveText([
    "9.00",
    "11.00",
    "11.00",
    "—",
  ]);
  await expect(page.locator(".cardName")).toContainText("Lune");
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Exporter en PNG" }).click();
  const file = await download;
  expect(file.suggestedFilename()).toBe("Tracube.png");
  const chunks = [];
  for await (const part of await file.createReadStream()) chunks.push(part);
  const png = Buffer.concat(chunks);
  expect(png.toString("ascii", 1, 4)).toBe("PNG");
  expect(png.readUInt32BE(16)).toBe(1080);
});
