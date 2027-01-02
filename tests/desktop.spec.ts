import { apply } from "../src/cube";
import { expect, test } from "@playwright/test";

test("widget search and browser navigation work without starting the timer", async ({
  page,
}) => {
  await page.goto("./");
  await page.getByRole("button", { name: "Widgets", exact: true }).click();
  await expect(page).toHaveURL(/#timer\/widgets$/);
  await expect(page.getByRole("dialog")).toHaveCount(0);
  const filter = page.getByRole("searchbox", { name: "Filtrer les widgets" });
  await filter.fill("apercu 3d");
  await expect(page.locator(".widgetChoice")).toHaveCount(1);
  await page.locator("[data-panel=cube]").getByRole("checkbox").check();
  await filter.fill("zzz");
  await expect(page.getByText("Aucun widget trouvé.")).toBeVisible();
  await filter.clear();
  await expect(page.locator(".widgetChoice")).toHaveCount(14);
  await page.locator(".pathbar h1").focus();
  await page.keyboard.press("Space");
  await expect(page.locator(".inspection")).toHaveCount(0);
  await page.goBack();
  await expect(page.locator(".above .cube")).toBeVisible();
  await page.goForward();
  await expect(filter).toBeVisible();
  await page.reload();
  await expect(
    page.locator("[data-panel=cube]").getByRole("checkbox"),
  ).toBeChecked();
  await page.getByRole("button", { name: "Retour", exact: true }).click();
  await expect(page.getByTestId("timer")).toBeVisible();
});

test("history preserves the search, solve number and scramble through review", async ({
  page,
}) => {
  await page.goto("./");
  for (const value of ["12.34", "15.67"]) {
    await page.getByTitle("Saisie manuelle").click();
    await page.locator("input[name=seconds]").fill(value);
    await page
      .getByRole("button", { name: "Enregistrer", exact: true })
      .click();
    await expect(page.getByTestId("timer")).toHaveText(value);
  }
  await page.keyboard.press("KeyH");
  const field = page.getByRole("searchbox", { name: "Rechercher un temps" });
  await field.fill("12,34");
  const target = page.locator(".screen .history button");
  await expect(target).toHaveCount(1);
  await expect(target).toContainText("#1");
  await target.click();
  await expect(page).toHaveURL(/#timer\/detail\/.+/);
  const net = page.locator(".scrambleReview .cubeNet");
  const full = await net.innerHTML();
  await page.getByLabel("Étape du mélange").fill("0");
  expect(await net.innerHTML()).not.toBe(full);
  await page.keyboard.press("Escape");
  await expect(field).toHaveValue("12,34");
  await target.click();
  await page.reload();
  await expect(page.locator(".solveHeading h2")).toHaveText("12.34");
  await expect(net).toBeVisible();
  await page.goto("./#timer/detail/%XX");
  await expect(page.getByText(/Ce temps est introuvable/)).toBeVisible();
});

test("320px viewport fits the toolbar and the settings sidebar tracks the current section", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto("./");
  const profile = page.getByRole("button", { name: "Profil local" });
  await expect(profile).toBeInViewport({ ratio: 1 });
  await page.getByRole("button", { name: "Réglages", exact: true }).click();
  const nav = page.locator(".preferencesPage aside");
  for (const name of ["Chrono", "Raccourcis", "Données", "Apparence"]) {
    const button = nav.getByRole("button", { name, exact: true });
    await button.click();
    await expect(button).toHaveAttribute("aria-current", "location");
    await expect(
      page.getByRole("heading", { name, exact: true }),
    ).toBeInViewport();
  }
  await nav.getByRole("button", { name: "Widgets" }).click();
  await page
    .locator(".preferences")
    .getByRole("button", { name: "Organiser les widgets", exact: true })
    .click();
  await expect(page).toHaveURL(/#settings\/widgets$/);
  await expect(page.locator(".mapDesk")).toBeVisible();
  const body = page.locator(".screenBody");
  expect(
    await body.evaluate((el) => el.scrollWidth - el.clientWidth),
  ).toBeLessThanOrEqual(1);
  await page.keyboard.press("Escape");
  await expect(page).toHaveURL(/#settings$/);
  await expect(nav.getByRole("button", { name: "Widgets" })).toHaveAttribute(
    "aria-current",
    "location",
  );
});

test("long history restores the scroll position and filters beyond the first batch", async ({
  page,
}) => {
  await page.goto("./#settings");
  const attempts = Array.from({ length: 135 }, (_, i) => ({
    id: "row_" + i,
    date: Date.now() - i * 30000,
    source: "keyboard",
    event: "333",
    ms: 11000 + i * 100,
    status: "ok",
    moves: [],
    penalty: "ok",
    clock: "manual",
    scramble: i === 134 ? ["F", "U", "R'"] : ["U", "R"],
    initial: apply(i === 134 ? ["F", "U", "R'"] : ["U", "R"]),
  }));
  await page.locator("input[type=file]").setInputFiles({
    name: "example.json",
    mimeType: "application/json",
    buffer: Buffer.from(
      JSON.stringify({ format: "tracube", version: 1, attempts }),
    ),
  });
  await expect(page.getByRole("status")).toContainText("importés");
  await page.getByRole("link", { name: "Chrono", exact: true }).click();
  await expect(page.getByTestId("timer")).toBeVisible();
  await page.keyboard.press("KeyH");
  const links = page.locator(".screen .history button");
  await expect(links).toHaveCount(100);
  await page.getByRole("searchbox").fill("F  U R’");
  await expect(links).toHaveCount(1);
  await expect(links).toContainText("#1");
  await page.getByRole("searchbox").clear();
  await page.getByRole("button", { name: /Voir plus/ }).click();
  await expect(links).toHaveCount(135);
  await links.last().click();
  await expect(page.locator(".solveHeading")).toContainText("24.40");
  await page.goBack();
  await expect(links).toHaveCount(135);
  await expect(links.last()).toBeInViewport();
});
