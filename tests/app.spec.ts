import { test, expect, type Page } from "@playwright/test";
import { setup, pll } from "../src/cube";
const click = (p: Page, name: string) =>
  p.getByRole("button", { name, exact: true }).click();
async function wavePosition(p: Page) {
  return p
    .locator(".waves path")
    .first()
    .evaluate((el) => (el as SVGPathElement).getPointAtLength(0).y);
}

async function expectStillWaves(p: Page) {
  const pos = await wavePosition(p);
  await p.evaluate(async () => {
    for (let i = 0; i < 10; i++) await new Promise(requestAnimationFrame);
  });
  expect(await wavePosition(p)).toBe(pos);
}

async function turns(p: Page, seq: string[]) {
  for (const m of seq) {
    for (let i = 0; i < (m.endsWith("2") ? 2 : 1); i++)
      await p.keyboard.press((m.endsWith("'") ? "Shift+" : "") + "Key" + m[0]);
  }
}
test("keyboard hold, auto-repeat, save once, manual entry and undo", async ({
  page: p,
}) => {
  await p.goto("./");
  const clock = p.getByTestId("timer");
  await expect(clock).toHaveText("0.00");
  await p.keyboard.press("Space");
  await expect(clock).toHaveText("0.00");
  await p.keyboard.down("Space");
  await expect(p.getByText("Relâchez pour démarrer")).toBeVisible();
  await p.keyboard.up("Space");
  await expect(p.locator("header")).toHaveCount(0);
  await expect(clock).not.toHaveText("0.00");
  await p.keyboard.down("Space");
  await p.keyboard.down("Space");
  await p.keyboard.up("Space");
  await expect(p.getByTitle("Historique")).toContainText("1 temps");
  await p.reload();
  await expect(p.getByTitle("Historique")).toContainText("1 temps");
  await p.getByTitle("Saisie manuelle").click();
  const field = p.locator("input[name=seconds]");
  await field.press("Space", { delay: 350 });
  await field.fill("12,34");
  await click(p, "Enregistrer");
  await expect(clock).toHaveText("12.34");
  await p.getByTitle("Historique").click();
  await expect(p.locator(".history button")).toHaveCount(2);
  await p.locator(".history button").first().click();
  await click(p, "+2");
  await p.getByTitle("Supprimer").click();
  await click(p, "Annuler");
  await p.getByTitle("Historique").click();
  await expect(p.getByText("14.34 +")).toBeVisible();
});
test("PLL T correction, live moves, replay, repeated case and isolation", async ({
  page: p,
}) => {
  await p.goto("./#training");
  await click(p, "Simulateur");
  await turns(p, ["B"]);
  await expect(p.locator(".alg")).toHaveText("B' " + setup.join(" "));
  await turns(p, ["B'", ...setup]);
  await expect(p.getByText(/Prêt ·/)).toBeVisible();
  await turns(p, pll.slice(0, 1));
  await expect(p.locator(".solving")).toBeVisible();
  await expectStillWaves(p);
  await turns(p, pll.slice(1));
  await expect(p.getByText("Validé")).toBeVisible();
  await click(p, "Revoir");
  await click(p, "Suivant");
  await expect(p.locator(".replay strong")).toHaveText("R");
  await click(p, "Lecture");
  await expect(p.locator(".replay strong")).toHaveText("F'");
  await p.keyboard.press("Escape");
  await click(p, "Travailler ce cas");
  await turns(p, [...setup, ...pll]);
  await expect(p.getByTitle("Historique")).toContainText("2 temps");
  await p.keyboard.press("Enter");
  await expect(p.locator(".alg")).toHaveText(setup.join(" "));
  await p.getByRole("link", { name: "Progression" }).click();
  await expect(p.locator(".empty")).toHaveCount(2);
});
test("denied or unavailable Bluetooth with a working fallback", async ({
  page: p,
}) => {
  await p.addInitScript(() =>
    Object.defineProperty(navigator, "bluetooth", {
      value: {
        requestDevice: async () => {
          throw new DOMException("cancel", "NotFoundError");
        },
      },
    }),
  );
  await p.goto("./");
  await click(p, "Connecter");
  await click(p, "Connecter un GAN");
  await expect(p.getByRole("status")).toContainText(/annulée|impossible/);
  await click(p, "Simulateur");
  await expect(p.locator(".keys button")).toHaveCount(18);
});
test("scramble, camera, library and JSON transfer", async ({ page: p }) => {
  await p.goto("./");
  const seq = p.locator(".sequence span"),
    initial = await seq.innerText();
  await p.getByTitle("Nouveau mélange").click();
  await expect(seq).not.toHaveText(initial);
  await p.getByTitle("Cube 3D").click();
  const cube = p.locator(".cube");
  const rect = await cube.boundingBox();
  const view = await cube.innerHTML();
  await p.mouse.move(rect!.x + 100, rect!.y + 80);
  await p.mouse.down();
  await p.mouse.move(rect!.x + 160, rect!.y + 40);
  await p.mouse.up();
  await expect.poll(() => cube.innerHTML()).not.toBe(view);
  await p.getByTitle("Recentrer").click();
  await p.keyboard.press("Escape");
  await p.getByRole("link", { name: "Bibliothèque" }).click();
  await p.locator(".alg button").last().click();
  await expect(p.locator(".chosen")).toHaveText("F'");
  await click(p, "Réglages");
  const download = p.waitForEvent("download");
  await click(p, "Sauvegarder");
  await p
    .locator("input[type=file]")
    .setInputFiles(await (await download).path());
  await expect(p.getByRole("status")).toContainText("importés");
});
for (const [width, height] of [
  [1366, 768],
  [1920, 1080],
]) {
  test(
    "FR/EN, themes, deep links, offline " + width,
    async ({ page: p, context }) => {
      const errors: string[] = [];
      p.on("response", (r) => {
        if (r.status() >= 400) errors.push(r.url());
      });
      p.on("pageerror", (e) => errors.push(e.message));
      await p.setViewportSize({ width, height });
      await p.goto("./");
      await p.evaluate(() => navigator.serviceWorker.ready.then(() => true));
      for (const lang of ["fr", "en"])
        for (const theme of ["light", "dark"]) {
          await p.locator(".tools button:last-child").click();
          const selects = p.locator("dialog select");
          await selects.nth(0).selectOption(lang);
          await selects.nth(1).selectOption(theme);
          await p.keyboard.press("Escape");
          await expect(p.locator("html")).toHaveAttribute("lang", lang);
          await expect(p.locator("html")).toHaveAttribute("data-theme", theme);
          await expect(p.locator(".hint")).toContainText(
            lang === "fr" ? "Espace" : "Space",
          );
          await p.evaluate(() => document.fonts.ready);
          await p.evaluate(async () => {
            await Promise.all(
              document.getAnimations().map((a) => a.finished.catch(() => {})),
            );
          });
          expect(
            await p.evaluate(() => document.body.scrollWidth),
          ).toBeLessThanOrEqual(width);
          expect(
            await p.evaluate(() => document.body.scrollHeight),
          ).toBeLessThanOrEqual(height + 1);
          await p.screenshot({
            path: test.info().outputPath(lang + "-" + theme + ".png"),
          });
        }
      await context.setOffline(true);
      await p.reload();
      await expect(p.getByText("Hold", { exact: false }).first()).toBeVisible();
      await p.goto("./#library");
      await expect(p.locator("h1")).toHaveText("Library");
      await p.reload();
      await expect(p.locator("h1")).toHaveText("Library");
      expect(errors).toEqual([]);
    },
  );
}
test("mode, keyboard preferences, strict rejection and accessible assisted retry", async ({
  page: p,
}) => {
  await p.goto("./");
  await click(p, "Réglages");
  await p.locator("dialog select").last().selectOption("KeyT");
  await p.locator("input[type=range]").fill("0");
  await p.keyboard.press("Escape");
  await p.keyboard.press("KeyT");
  await expect(p.locator("header")).toHaveCount(0);
  await p.keyboard.press("Escape");
  await click(p, "3×3 Session libre");
  await click(p, "PLL T · Entraînement");
  await p.getByLabel("Séquence stricte").check();
  await click(p, "Simulateur");
  await turns(p, [...setup, ...setup]);
  await expect(p.locator(".guide")).toContainText("Séquence refusée");
  await p.keyboard.press("Enter");
  await turns(p, setup);
  await click(p, "Voir la solution");
  await expect(p.locator(".alg")).toHaveText(pll.join(" "));
  await turns(p, pll);
  await p.getByTitle("Historique").click();
  await expect(p.locator(".history button").first()).toContainText("Assisté");
});
test("Sillage defaults, decor preference and real session trend", async ({
  page: p,
}) => {
  await p.goto("./");
  await expect(p.locator("html")).toHaveAttribute("data-theme", "dark");
  await expect(p.locator(".waves")).toBeVisible();
  await expect(p.locator(".spark")).toHaveCount(0);
  await click(p, "Réglages");
  await p.getByLabel("Vagues en arrière-plan").uncheck();
  await p.keyboard.press("Escape");
  await p.reload();
  await expect(p.locator(".waves")).toHaveCount(0);
  for (const seconds of ["21.83", "20.50"]) {
    await p.getByTitle("Saisie manuelle").click();
    await p.locator("input[name=seconds]").fill(seconds);
    await click(p, "Enregistrer");
  }
  await expect(p.locator(".spark")).toBeVisible();
  await p.locator(".trace").click();
  await expect(p.locator("h1")).toHaveText("Progression");
  await expect(p.locator(".history button")).toHaveCount(2);
});

test("Sillage flows, pauses during timing and follows motion preferences", async ({
  page: p,
}) => {
  await p.emulateMedia({ reducedMotion: "no-preference" });
  await p.goto("./");
  const position = () => wavePosition(p);
  const start = await position();
  await expect.poll(position).not.toBe(start);
  await p.keyboard.down("Space");
  await expect(p.locator(".hold,.ready")).toBeVisible();
  const frozen = await position();
  await expect(p.locator(".ready")).toBeVisible();
  await p.keyboard.up("Space");
  await expect(p.locator(".running")).toBeVisible();
  expect(await position()).toBe(frozen);
  await p.keyboard.press("Space");
  await expect.poll(position).not.toBe(frozen);
  await p.emulateMedia({ reducedMotion: "reduce" });
  await expectStillWaves(p);
  const still = await position();
  await p.emulateMedia({ reducedMotion: "no-preference" });
  await expect.poll(position).not.toBe(still);
  await click(p, "Réglages");
  await p
    .getByRole("combobox", { name: "Animations", exact: true })
    .selectOption("off");
  await expectStillWaves(p);
  await p.reload();
  await expectStillWaves(p);
});

test("Sillage video plays and seeks from settings after offline cache installation", async ({
  page: p,
}) => {
  await p.goto("./");
  await p.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  await click(p, "Réglages");
  await p.emulateMedia({ reducedMotion: "reduce" });
  await p.getByRole("combobox", { name: "Animations" }).selectOption("on");
  const popup = p.waitForEvent("popup");
  await p.getByRole("link", { name: /Voir la vidéo Sillage/ }).click();
  const preview = await popup;
  const video = preview.locator("video");
  await expect(video).toBeVisible();
  await expect
    .poll(() => video.evaluate((v: HTMLVideoElement) => v.currentTime))
    .toBeGreaterThan(0.25);
  await video.evaluate((v: HTMLVideoElement) => {
    v.currentTime = 4;
  });
  await expect
    .poll(() => video.evaluate((v: HTMLVideoElement) => v.currentTime))
    .toBeGreaterThan(4.2);
  await expect(preview.locator("a[download]")).toHaveAttribute(
    "href",
    "Sillage.mp4",
  );
});

test("explicit motion overrides system reduction, survives reload and can return to system", async ({
  page: p,
}) => {
  await p.emulateMedia({ reducedMotion: "reduce" });
  await p.goto("./");
  await p.evaluate(() =>
    localStorage.setItem("tracube.options", JSON.stringify({ motion: true })),
  );
  await p.reload();
  await expectStillWaves(p);
  await click(p, "Réglages");
  const animations = p.getByRole("combobox", {
    name: "Animations",
    exact: true,
  });
  await expect(animations).toHaveValue("system");
  await expect(animations.locator("option:checked")).toHaveText(
    "Système · réduites",
  );
  await animations.selectOption("on");
  await p.keyboard.press("Escape");
  const start = await wavePosition(p);
  await expect.poll(() => wavePosition(p)).not.toBe(start);
  await p.reload();
  const afterReload = await wavePosition(p);
  await expect.poll(() => wavePosition(p)).not.toBe(afterReload);
  await click(p, "Réglages");
  await expect(animations).toHaveValue("on");
  await animations.selectOption("system");
  await expectStillWaves(p);
  await p.emulateMedia({ reducedMotion: "no-preference" });
  await expect(animations.locator("option:checked")).toHaveText(
    "Système · activées",
  );
  const resumed = await wavePosition(p);
  await expect.poll(() => wavePosition(p)).not.toBe(resumed);
});
