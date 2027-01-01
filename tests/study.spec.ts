import { test, expect, type Page } from "@playwright/test";
import { findCase } from "../src/catalog";
import { faces } from "../src/cube";

const button = (p: Page, name: string) =>
  p.getByRole("button", { name, exact: true });
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    if (!localStorage.getItem("tracube.options"))
      localStorage.setItem(
        "tracube.options",
        JSON.stringify({ inspection: false }),
      );
  });
});
test("Shift-select, classify, filter and resume in training offline", async ({
  page: p,
  context,
}) => {
  await p.goto("./#library");
  await p.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  const grid = p.locator(".diagramGrid");
  const order = () =>
    grid
      .locator("button")
      .evaluateAll((all) => all.map((el) => el.getAttribute("aria-label")));
  const initial = await order();
  const detail = p.locator(".caseDetail>h2");
  await button(p, "PLL H").click({ modifiers: ["Shift"] });
  await expect(detail).toContainText("PLL T");
  await button(p, "PLL Z").click();
  await expect(grid.locator("[aria-pressed=true]")).toHaveCount(2);
  await button(p, "En cours").click();
  expect(await order()).toEqual(initial);
  await expect(grid.locator("button[data-level=learning]")).toHaveCount(2);
  await button(p, "PLL T").click({ modifiers: ["Shift"] });
  await button(p, "Appris").click();
  expect(await order()).toEqual(initial);
  await context.setOffline(true);
  await p.reload();
  await button(p, "En cours · 2").click();
  await expect(grid.locator("button > span")).toHaveText(["PLL H", "PLL Z"]);
  await p.getByRole("link", { name: "Entraînement" }).click();
  await button(p, "Travailler · PLL Z").click();
  await expect(p.getByLabel("Exercice")).toHaveValue("PLL Z");
  await p.getByLabel("Apprentissage · PLL Z").selectOption("learned");
  await expect(p.locator(".studyQueue button")).toHaveCount(1);
  await button(p, "Voir la fiche").click();
  await expect(detail).toContainText("PLL Z");
  await expect(button(p, "PLL Z")).toHaveAttribute("data-level", "learned");
});

test("mobile selection, cancel, select all and reset a single case", async ({
  page: p,
}) => {
  await p.setViewportSize({ width: 320, height: 568 });
  await p.goto("./#library");
  await button(p, "Sélectionner").click();
  await button(p, "Tout sélectionner").click();
  await expect(p.locator(".diagramGrid [aria-pressed=true]")).toHaveCount(21);
  await p.keyboard.press("Escape");
  await expect(p.locator(".diagramGrid [aria-pressed=true]")).toHaveCount(1);
  await button(p, "Sélectionner").click();
  await button(p, "PLL T").click();
  await button(p, "Appris").click();
  await expect(button(p, "PLL T")).toHaveAttribute("data-level", "learned");
  await button(p, "Sélectionner").click();
  await button(p, "PLL T").click();
  await button(p, "Non appris").click();
  await expect(button(p, "PLL T")).toHaveAttribute("data-level", "new");
  await expect(p.locator(".diagramGrid button")).toHaveCount(21);
  expect(await p.evaluate(() => document.body.scrollWidth)).toBe(320);
});

test("gallery previews, visibility, model and correctly unfolded side rows", async ({
  page: p,
}) => {
  await p.goto("./");
  await button(p, "Widgets").click();
  const editor = p.locator(".widgetEditor");
  await expect(editor.locator(".widgetSample")).toHaveCount(13);
  const activated = editor.locator("[data-panel=splits]");
  await expect(activated.getByRole("checkbox")).toBeChecked();
  await activated
    .locator(".widgetInfo label")
    .click({ position: { x: 26, y: 22 } });
  await expect(activated.getByRole("checkbox")).not.toBeChecked();
  await activated
    .locator(".widgetInfo label")
    .click({ position: { x: 26, y: 22 } });
  await expect(activated.getByRole("checkbox")).toBeChecked();
  await expect(editor.locator("[data-panel=cube] .cubeImage")).toHaveAttribute(
    "data-model",
    "speed",
  );
  await editor.getByLabel("Modèle du cube").selectOption("classic");
  await expect(editor.locator(".cubeNet")).toHaveAttribute(
    "data-model",
    "classic",
  );
  await p.keyboard.press("Escape");
  await p.getByRole("link", { name: "Bibliothèque" }).click();
  const image = button(p, "PLL T").locator("svg").first();
  await expect(image).toHaveAttribute("data-model", "classic");
  const caseColors = await image
    .locator("[data-sticker]")
    .evaluateAll((nodes) => nodes.map((el) => el.getAttribute("fill")));
  const state = findCase("PLL T").target;
  const colors = [
    "#ffda1d",
    "#ff8720",
    "#12ca86",
    "#ffffff",
    "#ff404c",
    "#3577ff",
  ];
  expect(caseColors).toEqual(
    [
      0, 1, 2, 3, 4, 5, 6, 7, 8, 18, 19, 20, 36, 37, 38, 45, 46, 47, 9, 10, 11,
    ].map((i) => colors[faces.indexOf(state[i])]),
  );
  await button(p, "Vue 3D").click();
  await expect(image).toHaveAttribute("class", "cubeImage");
  const stickers = (locator: typeof image) =>
    locator
      .locator("g>g rect:first-child")
      .evaluateAll((nodes) => nodes.map((el) => el.getAttribute("fill")));
  const model = await stickers(image);
  expect(model).toHaveLength(27);
  await expect(p.locator(".caseDetail canvas.cube")).toHaveAttribute(
    "data-model",
    "classic",
  );
  await p.getByRole("link", { name: "Entraînement" }).click();
  await button(p, "Prédiction · PLL").click();
  await expect(
    p.locator(".answers .caseImage[data-model=classic]"),
  ).toHaveCount(4);
});

test("the tenth rapid logo click opens a pointer-driven eye, isolated from the clock", async ({
  page: p,
}) => {
  await p.emulateMedia({ reducedMotion: "reduce" });
  await p.goto("./");
  const logo = p.getByRole("link", { name: "Tracube", exact: true });
  await logo.click();
  await p.waitForTimeout(700);
  const bounds = (await logo.boundingBox())!;
  const hit = () => p.mouse.click(bounds.x + 15, bounds.y + 15);
  for (let i = 0; i < 9; i++) await hit();
  await expect(p.locator(".eye")).toHaveCount(0);
  await hit();
  const eye = p.getByRole("dialog", { name: "Œil ASCII" });
  await expect(eye).toBeVisible();
  const canvas = eye.locator("canvas");
  const view = p.viewportSize()!;
  expect(await canvas.boundingBox()).toMatchObject(view);
  const frame = () =>
    canvas.evaluate((el: HTMLCanvasElement) => el.toDataURL());
  await p.mouse.move(view.width * 0.1, view.height / 2);
  const left = await frame();
  await p.mouse.move(view.width * 0.9, view.height / 2);
  await expect.poll(async () => (await frame()) !== left).toBe(true);
  await p.keyboard.press("Space", { delay: 400 });
  await p.keyboard.press("Escape");
  await expect(eye).toHaveCount(0);
  await expect(p.getByTestId("timer")).toHaveText("0.00");
  await expect(p.getByTitle("Historique")).toBeInViewport();
  await expect(p.locator("button.recentRow")).toHaveCount(0);
});

test("practice opens a yellow-up timer with an independent, persistent clock and history per case", async ({
  page: p,
}) => {
  await p.goto("./#library");
  await button(p, "PLL T").click();
  await button(p, "Travailler ce cas").click();
  await expect(p).toHaveURL(/#timer$/);
  const timer = p.locator(".app[data-page=timer]");
  await expect(timer).toHaveAttribute("data-case", "PLL T");
  await expect(timer.locator(".caseContext")).toContainText("Jaune en haut");
  await expect(timer.locator(".caseContext")).toContainText("Vert devant");
  const sequence = () => timer.locator(".moveTrack button").allTextContents();
  expect(await sequence()).toEqual(findCase("PLL T").scramble);
  const enter = async (seconds: string) => {
    await p.getByTitle("Saisie manuelle").click();
    await p.locator("input[name=seconds]").fill(seconds);
    await button(p, "Enregistrer").click();
    await expect(p.getByTestId("timer")).toHaveText(seconds);
  };
  await enter("2.83");
  expect(await sequence()).toEqual(findCase("PLL T").scramble);
  await expect(p.getByTitle("Temps de ce cas")).toHaveText("1 temps");
  const select = p.getByLabel("Exercice");
  await select.selectOption("PLL H");
  await expect(p.getByTitle("Temps de ce cas")).toHaveText("0 temps");
  await expect(p.getByTestId("timer")).toHaveText("0.00");
  await enter("3.01");
  await select.selectOption("PLL T");
  await p.getByTitle("Temps de ce cas").click();
  await expect(p.locator(".history b")).toHaveText(["2.83"]);
  await p.keyboard.press("Escape");
  await p.getByTitle("Revenir au chrono libre").click();
  await expect(timer.locator(".caseContext")).toHaveCount(0);
  await expect(timer.locator("button.recentRow")).toHaveCount(0);
  await p.reload();
  await p.getByRole("link", { name: "Bibliothèque" }).click();
  await button(p, "PLL H").click();
  await button(p, "Travailler ce cas").click();
  await expect(timer.locator("button.recentRow")).toHaveCount(1);
  await expect(timer.locator("button.recentRow")).toContainText("3.01");
  await p.keyboard.down("Space");
  await expect(p.locator(".center.ready")).toBeVisible();
  await p.keyboard.up("Space");
  await expect(timer.locator(".center.run")).toBeVisible();
  await p.keyboard.press("Space");
  await expect(p.getByTitle("Temps de ce cas")).toHaveText("2 temps");
  await select.selectOption("PLL T");
  await expect(p.getByTitle("Temps de ce cas")).toHaveText("1 temps");
});

test("studio adds above the clock, moves by selection and saves goals and timer size", async ({
  page: p,
}) => {
  await p.goto("./");
  await expect(p.locator(".bottomSlot .cubeNet")).toBeVisible();
  await expect(p.locator(".desk [data-widget=cube]")).toHaveCount(0);
  await button(p, "Widgets").click();
  const map = p.locator(".mapDesk");
  await p.getByLabel("Taille du chrono").fill("85");
  await expect(p.locator(".clockSizing output").first()).toHaveText("85%");
  await map.locator("[data-place=top] .addHere").click();
  await p
    .locator(".addList")
    .getByRole("button", { name: "Distribution" })
    .click();
  await map
    .locator("[data-place=top]")
    .getByRole("button", { name: "Distribution" })
    .click();
  await map.locator("[data-place=left] .addHere").click();
  await expect(map.locator("[data-place=left]")).toContainText("Distribution");
  await map
    .locator("[data-place=right]")
    .getByRole("button", { name: "Objectifs" })
    .click();
  await map.locator("[data-place=top] .addHere").click();
  const goals = p.locator("[data-panel=goals]");
  await goals.locator("summary").click();
  await goals.getByLabel("Résolutions par jour").fill("38");
  await goals.getByLabel("Seuil (s)").fill("12.5");
  await goals.getByRole("button", { name: "#83e6ce" }).click();
  await p.keyboard.press("Escape");
  await expect(p.locator(".widgetEditor")).toHaveCount(0);
  await p.reload();
  const top = p.locator(".topSlot");
  await expect(top).toContainText("0 / 38");
  await expect(top).toContainText("Sub 12.5 s");
  await expect(top.locator(".widget")).toHaveCSS("--accent", "#83e6ce");
  await expect(p.locator("aside [data-widget=distribution]")).toBeVisible();
  expect((await top.boundingBox())!.y).toBeLessThan(
    (await p.getByTestId("timer").boundingBox())!.y,
  );
  expect(
    await p
      .locator("aside,.topSlot,.bottomSlot")
      .evaluateAll((nodes) =>
        nodes.every(
          (el) =>
            el.clientWidth >= el.scrollWidth &&
            getComputedStyle(el).overflowX === "hidden",
        ),
      ),
  ).toBe(true);
  await p.setViewportSize({ width: 360, height: 700 });
  await button(p, "Widgets").click();
  await expect(map).toBeVisible();
  expect(await map.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(
    true,
  );
});
