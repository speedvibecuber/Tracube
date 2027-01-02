import { expect, test } from "@playwright/test";

test("motion starts on, with separate saved system and off modes", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("./#settings");
  const select = page.getByRole("combobox", {
    name: "Animations",
    exact: true,
  });
  const html = page.locator("html");
  await expect(select).toHaveValue("on");
  await expect(html).toHaveAttribute("data-motion", "true");
  await select.selectOption("system");
  await expect(html).toHaveAttribute("data-motion", "false");
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await expect(html).toHaveAttribute("data-motion", "true");
  await select.selectOption("off");
  await page.reload();
  await expect(select).toHaveValue("off");
  await expect(html).toHaveAttribute("data-motion", "false");
});

test("glass is ready at entry, and the 2D preview fits on every frame", async ({
  page,
}) => {
  await page.goto("./#training");
  await expect(page.locator(".lessons > section").first()).toHaveCSS(
    "backdrop-filter",
    /blur/,
  );
  const frames = await page.evaluate(async () => {
    const next = () => new Promise(requestAnimationFrame);
    location.hash = "settings";
    for (let i = 0; i < 100 && !document.querySelector(".preferencesPage"); i++)
      await next();
    const sheet = document.querySelector<HTMLElement>(
      ".preferencesPage .preferences",
    )!;
    const frost = getComputedStyle(sheet).backdropFilter;
    const opacity = getComputedStyle(sheet.closest("main")!).opacity;
    location.hash = "timer";
    let seen = 0;
    let overflow = 0;
    for (let i = 0; i < 100 && seen < 16; i++) {
      await next();
      const net = document.querySelector<HTMLElement>(".bottomSlot .cubeNet");
      if (!net?.getBoundingClientRect().height) continue;
      seen++;
      for (const el of document.querySelectorAll<HTMLElement>(
        ".bottomSlot, .bottomSlot .widget, .bottomSlot .benchCube",
      )) {
        overflow = Math.max(
          overflow,
          el.scrollHeight - el.clientHeight,
          el.scrollWidth - el.clientWidth,
        );
      }
    }
    return { frost, opacity, seen, overflow };
  });
  expect(frames.frost).toContain("blur");
  expect(frames.opacity).toBe("1");
  expect(frames.seen).toBe(16);
  expect(frames.overflow).toBeLessThanOrEqual(1);
});

test("the dial is stationary when the clock stops and controls return", async ({
  page,
}) => {
  await page.addInitScript(() =>
    localStorage.setItem(
      "tracube.options",
      JSON.stringify({ inspection: false, delay: 0 }),
    ),
  );
  await page.goto("./");
  const dial = page.getByTestId("timer");
  await expect(dial).toHaveText("0.00");
  await page.evaluate(() => document.fonts.ready);
  const position = () =>
    dial.evaluate((el) => {
      const { x, y, width, height } = el.getBoundingClientRect();
      return [x + width / 2, y + height / 2];
    });
  const point = await position();
  await page.keyboard.down("Space");
  await expect(page.locator(".center.ready")).toBeVisible();
  await page.keyboard.up("Space");
  await expect(dial).not.toHaveText("0.00");
  expect(await position()).toEqual(point);
  await page.keyboard.press("Space");
  const actions = page.locator(".resultActions");
  await expect(actions).toBeVisible();
  expect(await position()).toEqual(point);
  await actions.getByRole("button", { name: "+2", exact: true }).click();
  await expect(actions.getByText("+2")).toHaveAttribute("aria-pressed", "true");
  expect(await position()).toEqual(point);
  await actions.getByTitle("Supprimer ce temps").click();
  await expect(page.locator(".toast")).toHaveCSS("backdrop-filter", /blur/);
  await page.locator(".toast button").click();
  await expect(page.locator(".timeList button").first()).toBeVisible();
});

test("scramble can be resized, minimized, dragged, and recovered on a phone", async ({
  page,
}) => {
  await page.goto("./");
  const panel = page.locator(".desk [data-widget=scramble]");
  const mix = panel.locator(".moveTrack button");
  await expect(mix.first()).toBeVisible();
  const before = await mix.allTextContents();
  await panel.hover();
  const toggle = panel.getByTitle("Régler · Mélange");
  await toggle.click();
  await expect(panel.locator(".tune")).toHaveCSS(
    "animation-name",
    "openSettings",
  );
  await panel.getByLabel("Taille du texte").selectOption("115");
  await panel.getByLabel("Largeur · Mélange").selectOption("85");
  await toggle.click();
  await panel.getByTitle("Réduire · Mélange").click();
  await expect(mix.first()).toBeHidden();
  await panel.getByTitle("Développer · Mélange").click();
  await panel.locator(".handle").dragTo(page.locator("[data-widget=recent]"), {
    targetPosition: { x: 50, y: 10 },
  });
  await expect(panel).toHaveAttribute("data-lane", "left");
  expect(await mix.allTextContents()).toEqual(before);
  await page.reload();
  await expect(panel).toHaveAttribute("data-lane", "left");
  expect(
    await panel.evaluate((el) =>
      getComputedStyle(el).getPropertyValue("--scale"),
    ),
  ).toBe("1.15");
  await page.setViewportSize({ width: 360, height: 720 });
  await expect(page.locator(".deskNorth .moveTrack")).toBeVisible();
  await page.setViewportSize({ width: 1366, height: 768 });
  await expect(panel).toHaveAttribute("data-lane", "left");
});

test("narrow settings fit and taller statistics distribute space across rows", async ({
  page,
}) => {
  await page.goto("./");
  const stats = page.locator(".desk [data-widget=stats]");
  const rows = stats.locator("tbody tr");
  await expect(rows.first()).toBeVisible();
  const initial = (await rows.first().boundingBox())!.height;
  const toggle = stats.getByTitle("Régler · Statistiques");
  await toggle.click();
  await stats.getByLabel("Hauteur · Statistiques").selectOption("420");
  await toggle.click();
  await expect
    .poll(async () => (await rows.first().boundingBox())!.height)
    .toBeGreaterThan(initial);
  await toggle.click();
  await stats.getByLabel("Largeur · Statistiques").selectOption("55");
  await toggle.click();
  for (const width of [970, 1280, 1920, 360]) {
    await page.setViewportSize({ width, height: 820 });
    await page.evaluate(() => document.fonts.ready);
    const over = await page
      .locator(".desk .widget,.desk aside,.topSlot,.bottomSlot,.timeList")
      .evaluateAll((els) =>
        els
          .filter((e) => e.clientWidth && e.scrollWidth > e.clientWidth + 1)
          .map((e) => (e as HTMLElement).dataset.widget || e.className),
      );
    expect(over).toEqual([]);
  }
});

test("every widget fits a narrow rail even at the largest text size", async ({
  page,
}) => {
  await page.addInitScript(() => {
    const ids = [
      "means",
      "recent",
      "splits",
      "goals",
      "stats",
      "summary",
      "distribution",
      "ladder",
      "last",
      "trend",
      "cube",
      "net",
      "connected",
      "scramble",
    ];
    const full = ids.map((id, i) => ({
      id,
      lane: i % 2 ? "left" : "right",
      size: 125,
      width: 55,
      visible: true,
      pinned: false,
      minimized: false,
    }));
    localStorage.setItem(
      "tracube.widgets",
      JSON.stringify({ full, current: "full", style: { full: { rail: 16 } } }),
    );
  });
  await page.setViewportSize({ width: 985, height: 680 });
  await page.goto("./");
  await expect(page.locator("aside .widget")).toHaveCount(14);
  await page.evaluate(() => document.fonts.ready);
  const clipped = await page
    .locator("aside .widget, .desk aside")
    .evaluateAll((nodes) =>
      nodes
        .filter((el) => el.scrollWidth > el.clientWidth + 1)
        .map((el) => (el as HTMLElement).dataset.widget || el.className),
    );
  expect(clipped).toEqual([]);
});

test("a new time is visible above a long list without losing a row", async ({
  page,
}) => {
  await page.goto("./#settings");
  const backup = {
    version: 1,
    sessions: ["Principale"],
    solves: Array.from({ length: 36 }, (_, i) => ({
      session: 0,
      event: 0,
      timeMs: 11000 + i * 20,
      date: Date.now() - (i + 1) * 80000,
      penalty: "none",
      scramble: "R U F",
    })),
  };
  await page
    .getByLabel("JSON", { exact: true })
    .setInputFiles({
      name: "old.json",
      mimeType: "application/json",
      buffer: Buffer.from(JSON.stringify(backup)),
    });
  await expect(page.getByRole("status")).toContainText("importés");
  await page.getByRole("link", { name: "Chrono", exact: true }).click();
  const list = page.locator(".timeList");
  const rows = list.locator("button");
  await expect(rows).toHaveCount(36);
  await list.evaluate((el) => (el.scrollTop = el.scrollHeight));
  expect(await list.evaluate((el) => el.scrollTop)).toBeGreaterThan(0);
  await page.getByTitle("Saisie manuelle").click();
  await page.locator("input[name=seconds]").fill("12.43");
  await page.getByRole("button", { name: "Enregistrer", exact: true }).click();
  await expect(rows.first()).toContainText("12.43");
  await expect(rows.first()).toBeInViewport({ ratio: 0.99 });
  expect(await list.evaluate((el) => el.scrollTop)).toBe(0);
});
