import { twoLook } from "../src/variants";
import { test, expect, type Page } from "@playwright/test";
import {
  inverse,
  setup,
  pll,
  solved,
  apply,
  faces,
  yellowFrame,
  fromSensor,
} from "../src/cube";
import { findCase } from "../src/catalog";
const click = (p: Page, name: string) =>
  p.getByRole("button", { name, exact: true }).click();
async function enableCube(p: Page) {
  await click(p, "Widgets");
  await p.locator("[data-panel=cube]").getByRole("checkbox").check();
  await p.keyboard.press("Escape");
}
async function wavePosition(p: Page) {
  return p
    .locator(".waves path")
    .first()
    .evaluate((el) => (el as SVGPathElement).getPointAtLength(0).y);
}

async function mistFrame(p: Page) {
  return p
    .locator(".mist")
    .evaluate((el) =>
      [...el.children]
        .map((element) => getComputedStyle(element).transform)
        .join(";"),
    );
}
// CSS pauses are committed asynchronously on the compositor. The first
// style read after keydown can still be from the previous animation frame.
async function waitForMistPause(p: Page) {
  const scene = p.locator(".mist");
  await expect(scene).toHaveAttribute("data-paused", "true");
  const states = await scene.evaluate(async (el) => {
    const animations = [...el.querySelectorAll(".fog")].flatMap((layer) =>
      layer.getAnimations(),
    );
    await Promise.all(animations.map((a) => a.ready));
    return animations.map((a) => a.playState);
  });
  // Reduced motion removes CSS animations altogether.
  expect(states.every((s) => s === "paused")).toBe(true);
  return states.length;
}
async function expectStillMist(p: Page) {
  await waitForMistPause(p);
  const pos = await mistFrame(p);
  await p.evaluate(async () => {
    for (let i = 0; i < 10; i++) await new Promise(requestAnimationFrame);
  });
  expect(await mistFrame(p)).toBe(pos);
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
  await expect(p.locator(".center.ready .digits")).toBeVisible();
  await p.keyboard.up("Space");
  await expect(p.locator("header")).toHaveAttribute("inert", "");
  await expect(clock).not.toHaveText("0.00");
  await p.keyboard.down("Space");
  await p.keyboard.down("Space");
  await p.keyboard.up("Space");
  await p.keyboard.press("KeyH");
  await expect(p.locator("dialog[open]")).toBeVisible();
  await expect(p.locator("dialog .history button")).toHaveCount(1);
  await p.keyboard.press("Escape");
  await p.reload();
  await expect(clock).toBeVisible();
  await p.keyboard.press("KeyH");
  await expect(p.locator("dialog[open]")).toBeVisible();
  await expect(p.locator("dialog .history button")).toHaveCount(1);
  await p.keyboard.press("Escape");
  await p.getByTitle("Saisie manuelle").click();
  const field = p.locator("input[name=seconds]");
  await field.press("Space", { delay: 350 });
  await field.fill("12,34");
  await click(p, "Enregistrer");
  await expect(clock).toHaveText("12.34");
  await p.keyboard.press("KeyH");
  await expect(p.locator(".history button")).toHaveCount(2);
  await p.locator(".history button").first().click();
  await click(p, "+2");
  await p.getByTitle("Supprimer").click();
  await click(p, "Annuler");
  await p.keyboard.press("KeyH");
  await expect(p.getByText("14.34 +")).toBeVisible();
});
test("PLL T correction, live moves, replay, repeated case and isolation", async ({
  page: p,
}) => {
  await p.goto("./?style=mist#training");
  await click(p, "Simulateur");
  await turns(p, ["B"]);
  await expect(p.locator(".alg")).toHaveText("B' " + setup.join(" "));
  await turns(p, ["B'", ...setup]);
  await expect(p.getByText(/Prêt ·/)).toBeVisible();
  await turns(p, pll.slice(0, 1));
  await expect(p.locator(".solving")).toBeVisible();
  await expectStillMist(p);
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
  await expect(p.locator(".firstSolve")).toHaveCount(1);
  await expect(p.locator(".progress article")).toHaveCount(0);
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
  await enableCube(p);
  const seq = p.locator(".sequence span"),
    initial = await seq.innerText();
  await p.getByTitle("Nouveau mélange").click();
  await expect(seq).not.toHaveText(initial);
  await expect(p.getByTitle("Cube 3D")).toHaveCount(0);
  const cube = p.locator(".benchCube .cube");
  const rect = await cube.boundingBox();
  const view = await cube.innerHTML();
  await p.mouse.move(rect!.x + 100, rect!.y + 80);
  await p.mouse.down();
  await p.mouse.move(rect!.x + 160, rect!.y + 40);
  await p.mouse.up();
  await expect.poll(() => cube.innerHTML()).not.toBe(view);
  await cube.dblclick();
  await expect.poll(() => cube.innerHTML()).toBe(view);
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
      await enableCube(p);
      await p.evaluate(() => navigator.serviceWorker.ready.then(() => true));
      for (const lang of ["fr", "en"])
        for (const theme of ["light", "dark"]) {
          await p
            .locator(".tools button:has(.lucide-sliders-horizontal)")
            .click();
          const selects = p.locator("dialog select");
          await selects.nth(0).selectOption(lang);
          await selects.nth(1).selectOption(theme);
          await p.keyboard.press("Escape");
          await expect(p.locator("html")).toHaveAttribute("lang", lang);
          await expect(p.locator("html")).toHaveAttribute("data-theme", theme);
          await expect(p.locator(".hint")).toHaveCount(0);
          await expect(
            p.getByRole("link", {
              name: lang === "fr" ? "Chrono" : "Timer",
              exact: true,
            }),
          ).toBeVisible();
          await p.evaluate(() => document.fonts.ready);
          await p.evaluate(async () => {
            await Promise.all(
              document
                .getAnimations()
                .filter(
                  (animation) =>
                    animation.effect?.getTiming().iterations !== Infinity,
                )
                .map((a) => a.finished.catch(() => {})),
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
      await expect(p.locator("html")).toHaveAttribute("lang", "en");
      await expect(p.locator(".benchCube .cube")).toBeVisible();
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

  await p.getByRole("slider", { name: /Maintien/ }).fill("0");
  await p
    .getByRole("dialog")
    .getByRole("button", { name: "Raccourcis" })
    .click();
  await click(p, "Démarrer et arrêter");
  await p.keyboard.press("KeyT");
  await expect(p.locator(".shortcuts kbd").first()).toHaveText("T");
  await p.keyboard.press("Escape");
  await p.keyboard.press("KeyT");
  await expect(p.locator("header")).toHaveAttribute("inert", "");
  await p.keyboard.press("Escape");
  await p.getByRole("link", { name: "Entraînement" }).click();
  await p.getByLabel("Séquence stricte").check();
  await click(p, "Simulateur");
  await turns(p, [...setup, setup[0]]);
  await expect(p.getByRole("status")).toContainText("Séquence incorrecte");
  await turns(p, setup.slice(1));
  await expect(p.locator(".guide")).toContainText("Séquence refusée");
  await p.keyboard.press("Enter");
  await turns(p, setup);
  await click(p, "Voir la solution");
  await expect(p.locator(".alg")).toHaveText(pll.join(" "));
  await turns(p, pll);
  await p.getByTitle("Historique").click();
  await expect(p.locator(".history button").first()).toContainText("Assisté");
});
test("Mist and Sillage preferences and real session trend", async ({
  page: p,
}) => {
  await p.goto("./?style=mist");
  await expect(p.locator("html")).toHaveAttribute("data-theme", "dark");
  await expect(p.locator(".mist .pines")).toBeVisible();
  await expect(p.locator(".spark")).toHaveCount(0);
  await click(p, "Réglages");
  await p
    .getByRole("combobox", { name: "Décor", exact: true })
    .selectOption("sillage");
  const start = await wavePosition(p);
  await expect.poll(() => wavePosition(p)).not.toBe(start);
  await p.getByLabel("Afficher le décor").uncheck();
  await p.keyboard.press("Escape");
  await p.reload();
  await expect(p.locator(".waves,.silk,.mist")).toHaveCount(0);
  for (const seconds of ["21.83", "20.50"]) {
    await p.getByTitle("Saisie manuelle").click();
    await p.locator("input[name=seconds]").fill(seconds);
    await click(p, "Enregistrer");
  }
  await expect(p.locator(".record")).toHaveText("Nouveau record");
  await expect(p.locator(".record .pulse")).toBeVisible();
  await expect(p.locator(".means b")).toHaveText(["—", "—", "21.16", "20.50"]);
  await expect(p.locator(".seriesPlot svg")).toBeVisible();
  await p.locator(".trace").click();
  await expect(p.locator("h1")).toHaveText("Progression");
  await expect(p.locator(".history button")).toHaveCount(2);
});

test("mist gently tracks the mouse without moving the timer, then recenters on exit", async ({
  page: p,
}) => {
  await p.emulateMedia({ reducedMotion: "no-preference" });
  await p.setViewportSize({ width: 1440, height: 900 });
  await p.goto("./?style=mist");
  const timer = p.getByTestId("timer");
  await expect(timer).toBeVisible();
  await p.evaluate(() => document.fonts.ready);
  const initial = await timer.boundingBox();
  const offset = () =>
    p.locator(".mist .pines").evaluate((el) => {
      const { e, f } = new DOMMatrixReadOnly(getComputedStyle(el).transform);
      return { x: e, y: f };
    });

  await p.mouse.move(1400, 850);
  await expect.poll(async () => (await offset()).x).toBeGreaterThan(3);
  expect((await offset()).x).toBeLessThanOrEqual(4);
  await expect.poll(async () => (await offset()).y).toBeGreaterThan(1.45);
  expect((await offset()).y).toBeLessThanOrEqual(2);
  await p.mouse.move(40, 50);
  await expect.poll(async () => (await offset()).x).toBeLessThan(-3);
  expect((await offset()).x).toBeGreaterThanOrEqual(-4);
  await expect.poll(async () => (await offset()).y).toBeLessThan(-1.45);
  expect(await timer.boundingBox()).toEqual(initial);
  await p.mouse.move(-5, 50);
  await expect.poll(async () => Math.abs((await offset()).x)).toBeLessThan(0.5);
  await expect.poll(async () => Math.abs((await offset()).y)).toBeLessThan(0.5);

  await click(p, "Réglages");
  await p
    .getByRole("combobox", { name: "Décor", exact: true })
    .selectOption("sillage");
  await p.keyboard.press("Escape");
  const wavesX = () =>
    p.locator(".waves").evaluate((el) => el.getBoundingClientRect().x);
  await p.mouse.move(1400, 450);
  await expect.poll(wavesX).toBeGreaterThan(-40.5);
  await p.mouse.move(40, 450);
  await expect.poll(wavesX).toBeLessThan(-46);
});

test("Mist flows, pauses during timing and follows motion preferences", async ({
  page: p,
}) => {
  await p.emulateMedia({ reducedMotion: "no-preference" });
  await p.goto("./?style=mist");
  const position = () => mistFrame(p);
  const start = await position();
  await expect.poll(position).not.toBe(start);
  await p.keyboard.down("Space");
  await expect(p.locator(".hold,.ready")).toBeVisible();
  expect(await waitForMistPause(p)).toBe(2);
  const frozen = await position();
  await expect(p.locator(".ready")).toBeVisible();
  await p.keyboard.up("Space");
  await expect(p.locator(".running")).toBeVisible();
  await p.mouse.move(35, 40);
  await expectStillMist(p);
  expect(await position()).toBe(frozen);
  await p.keyboard.press("Space");
  await expect.poll(position).not.toBe(frozen);
  await click(p, "Réglages");
  await p.getByRole("combobox", { name: "Animations" }).selectOption("system");
  await p.keyboard.press("Escape");
  await p.emulateMedia({ reducedMotion: "reduce" });
  await expect(p.locator("html")).toHaveAttribute("data-motion", "false");
  await p.mouse.move(900, 600);
  await expectStillMist(p);
  const still = await position();
  await p.emulateMedia({ reducedMotion: "no-preference" });
  await expect.poll(position).not.toBe(still);
  await click(p, "Réglages");
  await p
    .getByRole("combobox", { name: "Animations", exact: true })
    .selectOption("off");
  await expectStillMist(p);
  await p.reload();
  await expectStillMist(p);
});

test("legacy video stays accessible by direct URL only", async ({
  page: p,
}) => {
  await p.goto("./");
  await p.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  await click(p, "Réglages");
  await p.emulateMedia({ reducedMotion: "reduce" });
  await p.getByRole("combobox", { name: "Animations" }).selectOption("on");
  await expect(
    p.getByRole("link", { name: /Voir la vidéo Sillage/ }),
  ).toHaveCount(0);
  const preview = await p.context().newPage();
  await preview.goto("./sillage.html#play");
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
  await p.goto("./?style=mist");
  await expectStillMist(p);
  await click(p, "Réglages");
  const animations = p.getByRole("combobox", {
    name: "Animations",
    exact: true,
  });
  await expect(animations).toHaveValue("system");
  await expectStillMist(p);
  await expect(animations.locator("option:checked")).toHaveText(
    "Système · réduites",
  );
  await animations.selectOption("on");
  await p.keyboard.press("Escape");
  const start = await mistFrame(p);
  await expect.poll(() => mistFrame(p)).not.toBe(start);
  await p.reload();
  const afterReload = await mistFrame(p);
  await expect.poll(() => mistFrame(p)).not.toBe(afterReload);
  await click(p, "Réglages");
  await expect(animations).toHaveValue("on");
  await animations.selectOption("system");
  await expectStillMist(p);
  await p.emulateMedia({ reducedMotion: "no-preference" });
  await expect(animations.locator("option:checked")).toHaveText(
    "Système · activées",
  );
  await p.keyboard.press("Escape");
  const resumed = await mistFrame(p);
  await expect.poll(() => mistFrame(p)).not.toBe(resumed);
});

test("Mist keeps explicit system and off preferences, and enables legacy true", async ({
  page: p,
}) => {
  await p.emulateMedia({ reducedMotion: "reduce" });
  await p.goto("./");
  for (const [choice, expected] of [
    [true, "on"],
    [false, "off"],
    ["system", "system"],
  ] as const) {
    await p.evaluate(
      (motion) =>
        localStorage.setItem(
          "tracube.options",
          JSON.stringify({ motion, sky: "mist" }),
        ),
      choice,
    );
    await p.reload();
    await click(p, "Réglages");
    await expect(p.getByRole("combobox", { name: "Animations" })).toHaveValue(
      expected,
    );
    if (expected !== "on") await expectStillMist(p);
  }
});

test("six faces in the simulator, undo a mistake and continue on the same step", async ({
  page: p,
}) => {
  await p.goto("./#training");
  await click(p, "Simulateur");
  await click(p, "Calibrer les faces");
  await expect(p.locator(".faceTurn")).toHaveText("U");
  await turns(p, ["U", "R"]);
  await expect(p.getByRole("status")).toContainText("Annulez");
  await expect(p.locator(".faceTurn")).toHaveText("R'");
  await turns(p, ["R'"]);
  await expect(p.locator(".faceTurn")).toHaveText("U'");
  await turns(p, ["U'", "F", "F'", "R", "R'", "D", "D'", "L", "L'", "B", "B'"]);
  await expect(p.locator(".alg")).toHaveText(setup.join(" "));
  await expect(p.getByTitle("Historique")).toContainText("0 temps");
});

test("GAN i4 fixture handles gyro, burst snapshots, replay and reconnect", async ({
  page: p,
}) => {
  await p.addInitScript(() =>
    Object.defineProperty(navigator, "bluetooth", { value: {} }),
  );
  // Substitute only the driver's public API in this isolated browser context.
  await p.route("**/assets/esm-*.js", (route) =>
    route.fulfill({
      contentType: "application/javascript",
      body: `
    export async function connectGanCube(){
      let next;
      let serial=249;
      let stamp=0;
      window.addEventListener("fixture",({detail:seq})=>{
        for(const move of seq){
          if(typeof move === "object") next?.(move);
          else if(move.length === 54) next?.({type:"FACELETS",serial,facelets:move});
          else if(move==="disconnect") next?.({type:"DISCONNECT"});
          else next?.({type:"MOVE",move,serial:++serial%256,cubeTimestamp:stamp+=110,localTimestamp:stamp});
        }
      });
      return {
        events$:{subscribe(observer){next=observer.next;return {unsubscribe(){next=null}}}},
        deviceName:"GAN i4 test",
        async sendCubeCommand({type}){
          if(type==="REQUEST_FACELETS") next({type:"FACELETS",serial,facelets:window.initialState ?? "${solved}"});
          if(type==="REQUEST_HARDWARE") next({type:"HARDWARE",hardwareName:"GAN i4 test",softwareVersion:"fixture"});
          if(type==="REQUEST_BATTERY") next({type:"BATTERY",batteryLevel:81});
        },
        async disconnect(){}
      };
    }
  `,
    }),
  );
  const send = (
    moves: (
      | string
      | { type: "FACELETS"; serial: number; facelets: string }
      | {
          type: "GYRO";
          quaternion: { x: number; y: number; z: number; w: number };
        }
    )[],
  ) =>
    p.evaluate((detail) => {
      window.dispatchEvent(new CustomEvent("fixture", { detail }));
    }, moves);
  const orient = (move: string) =>
    "UBRDFL"["URFDLB".indexOf(move[0])] + move.slice(1);
  await p.goto("./#training");
  await click(p, "Connecter un GAN");
  await expect(p.locator(".exercise")).toContainText("81 %");
  await expect(p.locator(".alg")).toHaveText(setup.join(" "));
  await click(p, "Calibrer les faces");
  const visible = p.locator(".stage .cube > g");
  const orientation = () =>
    visible.evaluateAll((groups) =>
      groups.map((group) => group.getAttribute("transform")),
    );
  await expect(visible).toHaveCount(2);
  const front = await orientation();
  await send([{ type: "GYRO", quaternion: { x: 0, y: 0, z: 0.6, w: 0.8 } }]);
  expect(await orientation()).toEqual(front);
  const heights = await visible.evaluateAll((groups) =>
    groups.map((group) => group.getBoundingClientRect().height),
  );
  expect(heights[0] / heights[1]).toBeCloseTo(Math.tan(Math.PI / 12), 2);
  await expect(p.locator(".faceTurn")).toHaveText("U");
  await send([
    "U",
    "U'",
    "R",
    "R'",
    "B",
    "B'",
    "D",
    "D'",
    "F",
    "F'",
    "L",
    "L'",
  ]);
  await expect(p.locator(".exercise")).toContainText("Faces calibrées");
  await send([...setup.map(orient), apply(setup.map(orient))]);
  await expect(p.locator(".guide")).toContainText("Prêt");
  const startSerial = 249 + 12 + setup.length;
  const before = setup.map(orient);
  const burst = pll.map(orient);
  await send([
    {
      type: "FACELETS",
      serial: startSerial + 8,
      facelets: apply([...before, ...burst.slice(0, 8)]),
    },
    ...burst.slice(0, 9),
    {
      type: "FACELETS",
      serial: startSerial + 3,
      facelets: apply([...before, ...burst.slice(0, 3)]),
    },
  ]);
  await expect(p.locator(".solving")).toBeVisible();
  await send(burst.slice(9));
  await click(p, "Revoir");
  await expect(p.locator(".replay")).toContainText("Horloge du cube · 1430 ms");
  await expect(p.locator(".replay")).toContainText("URFDLB → UBRDFL");
  await p.keyboard.press("Escape");
  await click(p, "Travailler ce cas");
  await send([...setup.map(orient), "B", "disconnect"]);
  await expect(p.getByRole("status")).toContainText("déconnecté");
  await click(p, "Reconnecter le GAN");
  await expect(p.locator(".alg")).toHaveText(setup.join(" "));
  await p.getByTitle("Historique").click();
  await expect(p.locator(".history button")).toHaveCount(2);
  await expect(p.locator(".history")).toContainText("Déconnecté");
  await p.keyboard.press("Escape");
  await click(p, "GAN");
  await click(p, "Déconnecter");
  await expect(
    p.getByRole("button", { name: "Connecter un GAN" }),
  ).toBeVisible();
  await p.getByRole("link", { name: "Progression" }).click();
  await p.getByLabel("Série").selectOption({ index: 1 });
  await expect(p.locator("article").last().locator(".count")).toHaveText("1");
  await p.getByRole("link", { name: "Entraînement" }).click();
  const mixed = apply(["B", "L", "F2", "D"]);
  await p.evaluate(
    (state) => {
      Object.assign(window, { initialState: state });
    },
    fromSensor(mixed, yellowFrame),
  );
  await click(p, "Connecter un GAN");
  const path = await readGuide(p);
  expect(apply(path, mixed)).toBe(apply(setup));
  const raw = (m: string) => yellowFrame[faces.indexOf(m[0])] + m.slice(1);
  await send(
    path.map(raw).flatMap((m) => (m.endsWith("2") ? [m[0], m[0]] : [m])),
  );
  await expect(p.getByText(/Prêt ·/)).toBeVisible();
  await send(pll.map(raw));
  await expect(p.getByText("Validé")).toBeVisible();
});

async function readGuide(p: Page) {
  await expect(p.locator(".guided strong")).toBeVisible({ timeout: 20000 });
  return (await p.locator(".guided").innerText()).trim().split(/\s+/);
}

test("smart guide waits for stillness, replans offline and keeps the original target", async ({
  page: p,
  context,
}) => {
  await p.goto("./#training");
  await p.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  await context.setOffline(true);
  await p.reload();
  await click(p, "Simulateur");
  await turns(p, ["B"]);
  await expect(p.getByRole("status")).toContainText("Mauvaise face");
  await turns(p, ["L"]);
  await expect(p.locator(".guided")).toHaveCount(0);
  await p.waitForTimeout(900);
  await turns(p, ["D"]);
  await p.waitForTimeout(850);
  await expect(p.locator(".guideSpace")).toBeEmpty();
  const path = await readGuide(p);
  expect(apply(["B", "L", "D", ...path])).toBe(apply(setup));
  await turns(p, path);
  await expect(p.getByText(/Prêt ·/)).toBeVisible();
  await turns(p, pll);
  await expect(p.getByText("Validé")).toBeVisible();
});

test("smart scramble uses the displayed 3×3 mix and offers another one", async ({
  page: p,
}) => {
  await p.goto("./");
  const mix = await p.locator(".moveTrack button").allTextContents();
  await click(p, "3×3");
  await click(p, "Mélange intelligent");
  await click(p, "Simulateur");
  await expect(p.locator(".app")).toHaveAttribute("data-page", "timer");
  await expect(p.locator(".bottomSlot .cubeNet")).toBeVisible();
  await expect(p.locator(".liveCube")).toBeVisible();
  expect(await readGuide(p)).toEqual(mix);
  await turns(p, mix);
  await expect(p.getByText(/Prêt ·/)).toBeVisible();
  await turns(p, inverse(mix));
  await expect(p.getByText("Validé")).toBeVisible();
  await click(p, "Mélange suivant");
  expect(await readGuide(p)).not.toEqual(mix);
});

test("library favorites, OLL practice and continuous case selection", async ({
  page: p,
}) => {
  await p.goto("./#library");
  await expect(p.locator(".diagramGrid button")).toHaveCount(21);
  await click(p, "OLL 57");
  await expect(p.locator(".diagramGrid button")).toHaveCount(57);
  await click(p, "OLL 27");
  await p.getByLabel("Vitesse").selectOption("2");
  await click(p, "Lecture");
  await expect(p.locator(".caseSteps small")).toHaveText("7 / 7", {
    timeout: 9000,
  });
  await click(p, "Précédent");
  await expect(p.getByLabel("Étape")).toHaveValue("6");
  await click(p, "Favori");
  await p.reload();
  await click(p, "Favoris 1");
  await expect(p.locator(".diagramGrid button")).toHaveText("OLL 27");
  await click(p, "Travailler ce cas");
  await click(p, "Simulateur");
  const task = findCase("OLL 27");
  expect(await readGuide(p)).toEqual(task.scramble);
  await turns(p, [...task.scramble, ...task.solution]);
  await expect(p.getByText("Validé")).toBeVisible();
  await p.keyboard.press("Shift+Enter");
  await expect(p.getByLabel("Exercice")).toHaveValue("OLL 28");
  await p.getByLabel("Exercice").selectOption("PLL H");
  expect(await readGuide(p)).toEqual(findCase("PLL H").scramble);
});

// Exercise the app's public pairing callback and GAN event stream, without radio.
async function pairedCube(p: Page, advertises = true, timer = false) {
  await p.addInitScript(() =>
    Object.defineProperty(navigator, "bluetooth", { value: {} }),
  );
  await p.route("**/assets/esm-*.js", (route) =>
    route.fulfill({
      contentType: "application/javascript",
      body: `
 export async function connectGanCube(provider){
   window.selections=(window.selections||0)+1;
   const device=Object.assign(new EventTarget(),{name:"GAN i4",id:"fixture"});
   if(${advertises}) device.watchAdvertisements=async()=>{
     device.dispatchEvent(Object.assign(new Event("advertisementreceived"),{manufacturerData:new Map()}));
     const view=new DataView(Uint8Array.from([6,5,4,3,2,1]).buffer);
     device.dispatchEvent(Object.assign(new Event("advertisementreceived"),{manufacturerData:new Map([[1,view]])}));
   };
   const value=await provider(device,false);
   if(value!=="01:02:03:04:05:06")throw Error("No address");
   let serial=0, next;
   window.orient=angle=>next({type:"GYRO",quaternion:{x:0,y:0,z:Math.sin(angle/2),w:Math.cos(angle/2)}});
   window.turns=seq=>seq.forEach(move=>{
     if(typeof move==="object"){
       if(move.serial==null) serial++;
       next({type:"MOVE",serial,...move});
     } else if(move.length===54)next({type:"FACELETS",serial,facelets:move});
     else next({type:"MOVE",serial:++serial,move,cubeTimestamp:serial*100,localTimestamp:serial*100});
   });
   return {deviceName:"GAN i4", events$:{subscribe(observer){next=observer.next;return {unsubscribe(){next=null}}}},
   async sendCubeCommand({type}){
     if(type==="REQUEST_FACELETS"){
       window.reads=(window.reads||0)+1;
       if (window.silentFinish) {
         window.silentFinish=false;
         next({type:"FACELETS",serial:++serial,facelets:"${solved}"});
       } else if (!serial || window.resetState) window.turns(["${solved}"]);
     }
   },
   async disconnect(){window.closedCubes=(window.closedCubes||0)+1;}};
 }`,
    }),
  );
  await p.goto(timer ? "./#timer" : "./#training");
  if (timer) {
    await click(p, "Widgets");
    const item = p.locator("[data-panel=connected]");
    await item.locator("label").click();
    await expect(item.getByRole("checkbox")).toBeChecked();
    await p.keyboard.press("Escape");
    await click(p, "Connecter un cube");
  }
  await click(p, "Connecter un GAN");
  type Item =
    | string
    | {
        move: string;
        serial?: number;
        cubeTimestamp: number | null;
        localTimestamp: number | null;
      };
  const raw = (move: string) =>
    move.length === 54
      ? fromSensor(move, yellowFrame)
      : yellowFrame[faces.indexOf(move[0])] + move.slice(1);
  return (moves: Item[]) =>
    p.evaluate(
      (seq) => (window as unknown as { turns: (s: Item[]) => void }).turns(seq),
      timer
        ? moves
        : moves.map((v) =>
            typeof v === "string" ? raw(v) : { ...v, move: raw(v.move) },
          ),
    );
}

test("GAN auto detection and a single connection across the library, a failed solve, timer and progress", async ({
  page: p,
}) => {
  const send = await pairedCube(p);
  await expect(p.locator(".guided")).toHaveText(setup.join(" "));
  await send(["B"]);
  await expect(p.locator(".correctionText")).toHaveText("Mauvaise face");
  await send(["B'", ...setup, "R"]);
  await expect(p.locator(".solving")).toBeVisible();
  await p.keyboard.press("Escape");
  await expect(p.locator(".solving")).toHaveCount(0);
  await send(["R'"]);
  await expect(p.getByText(/Prêt ·/)).toBeVisible();
  await p.getByRole("link", { name: "Bibliothèque" }).click();
  await send(pll);
  await click(p, "OLL 57");
  await click(p, "OLL 27");
  await click(p, "Travailler ce cas");
  const task = findCase("OLL 27");
  expect(await readGuide(p)).toEqual(task.scramble);
  await send([...task.scramble, ...task.solution]);
  await expect(p.getByText("Validé")).toBeVisible();
  await p.getByLabel("Exercice").selectOption("PLL H");
  await expect(p.locator(".guided")).toHaveText(
    findCase("PLL H").scramble.join(" "),
  );
  await p.getByRole("link", { name: "Progression" }).click();
  await send(["D"]);
  await p.getByRole("link", { name: "Entraînement" }).click();
  const path = await readGuide(p);
  expect(apply(["D", ...path])).toBe(findCase("PLL H").target);
  await send(["D'"]);
  await click(p, "Retour au chrono");
  await expect(p.locator("[data-widget=connected] canvas")).toBeVisible();
  await expect(p.locator(".app")).toHaveAttribute("data-page", "timer");
  await expect(p.locator(".guided")).toBeVisible();
  await p.evaluate(() => Reflect.set(window, "resetState", true));
  await send([apply(["U"])]);
  await expect(p.locator(".guided")).toBeVisible();
  await expect(p.getByRole("status")).toContainText("Relecture automatique");
  const counts = () =>
    p.evaluate(() => [
      Reflect.get(window, "selections"),
      Reflect.get(window, "closedCubes") || 0,
    ]);
  expect(await counts()).toEqual([1, 0]);
  await click(p, "GAN");
  await click(p, "Déconnecter");
  expect(await counts()).toEqual([1, 1]);
});

test.describe("Remembering a GAN", () => {
  // After a reload, a service worker would serve the real adapter instead of the routed test double.
  test.use({ serviceWorkers: "block" });
  test("GAN fallback can be cancelled, remembered after sync and forgotten", async ({
    page: p,
  }) => {
    await pairedCube(p, false);
    const address = p.getByLabel("Adresse MAC de secours");
    await expect(address).toBeVisible();
    await click(p, "Annuler");
    await click(p, "Connecter un GAN");
    await address.fill("invalid");
    await expect(p.getByRole("button", { name: "Continuer" })).toBeDisabled();
    await address.fill("010203040506");
    await p.getByLabel(/Mémoriser ce cube/).check();
    await click(p, "Continuer");
    await expect(p.locator(".guided")).toBeVisible();
    expect(
      await p.evaluate(() => localStorage.getItem("tracube.gan.fixture")),
    ).toBe("01:02:03:04:05:06");
    await p.reload();
    await click(p, "Connecter un GAN");
    await expect(p.locator(".guided")).toBeVisible();
    await click(p, "GAN");
    await click(p, "Oublier ce cube");
    await click(p, "Connecter un GAN");
    await expect(address).toBeVisible();
  });
});

test("GAN i4 times fast algorithms on the hardware clock and corrects late timestamps in place", async ({
  page: p,
}) => {
  const send = await pairedCube(p);
  await expect(p.locator(".guided")).toBeVisible();
  const burst = pll.map((move, i) => ({
    move,
    localTimestamp: i * 70 + 3000,
    cubeTimestamp: 90000 + i * 70,
  }));
  const recovered = (i: number) => ({
    move: pll[i],
    localTimestamp: null,
    cubeTimestamp: null,
  });
  await send([...setup, ...burst.slice(0, 4)]);
  // Driver history releases missing moves in a batch, after a delay.
  await p.waitForTimeout(1050);
  await send([recovered(4), recovered(5), ...burst.slice(6)]);
  await expect(p.locator(".readout")).toHaveText("0.91");
  await expect(p.locator(".guide")).toContainText("Temps du cube");
  await expect(p.locator(".guide")).not.toContainText("hors records");
  await click(p, "Revoir");
  await expect(p.locator(".replay")).toContainText("Horloge du cube · 910 ms");
  await expect(p.locator(".replay")).toContainText("Coups récupérés · 2");
  await p.getByLabel("Curseur").fill(String(pll.length));
  await expect(p.locator(".replay .row").first()).toContainText("0.91");
  await p.keyboard.press("Escape");
  // The final readout must survive any remaining frames of the live timer.
  await expect(p.locator(".readout")).toHaveText("0.91");
  await click(p, "Travailler ce cas");
  const last = burst.length - 1;
  await send([...setup, ...burst.slice(0, last), recovered(last)]);
  await expect(p.locator(".readout")).toHaveText("≈ 0.91");
  await expect(p.locator(".guide")).toContainText("Temps estimé");
  await p.getByRole("link", { name: "Progression" }).click();
  await p.getByLabel("Série").selectOption({ index: 1 });
  await expect(p.locator("article").last().locator(".count")).toHaveText("1");
  await p.getByRole("link", { name: "Entraînement" }).click();
  const delayed = { ...burst[last], serial: 2 * (setup.length + pll.length) };
  await send([delayed, delayed]);
  await expect(p.locator(".readout")).toHaveText("0.91");
  await expect(p.getByTitle("Historique")).toContainText("2 temps");
  await p.getByRole("link", { name: "Progression" }).click();
  await p.getByLabel("Série").selectOption({ index: 1 });
  await expect(p.locator("article").last().locator(".count")).toHaveText("2");
  await p.reload();
  await p.getByLabel("Série").selectOption({ index: 1 });
  await expect(p.locator(".history b")).toHaveText(["0.91", "0.91"]);
});

test("GAN silent finish uses a single early snapshot and remains correctable", async ({
  page: p,
}) => {
  const send = await pairedCube(p);
  await expect(p.locator(".guided")).toBeVisible();
  await p.evaluate(() => Reflect.set(window, "silentFinish", true));
  await send([...setup, ...pll.slice(0, -1)]);
  await expect(p.locator(".guide")).toContainText("Temps estimé", {
    timeout: 1400,
  });
  expect(await p.evaluate(() => Reflect.get(window, "reads"))).toBe(2);
  await expect(p.locator(".readout")).toHaveText("≈ 1.30");
  await p.keyboard.press("Enter");
  await send([setup[0]]);
  const guide = setup.slice(1).join(" ");
  await expect(p.locator(".guided")).toHaveText(guide);
  const serial = setup.length + pll.length;
  const late = {
    move: pll.at(-1)!,
    serial,
    cubeTimestamp: serial * 100 + 35,
    localTimestamp: serial * 100 + 700,
  };
  await send([late, late]);
  await expect(p.locator(".guided")).toHaveText(guide);
  await expect(p.getByTitle("Historique")).toContainText("1 temps");
  await p.getByRole("link", { name: "Progression" }).click();
  await p.getByLabel("Série").selectOption({ index: 1 });
  await expect(p.locator(".history b")).toHaveText(["1.33"]);
  await p.reload();
  await p.getByLabel("Série").selectOption({ index: 1 });
  await expect(p.locator(".history b")).toHaveText(["1.33"]);
});

test("two-look pauses at the verified intermediate state and follows the next case", async ({
  page: p,
}) => {
  await p.goto("./#library");
  await click(p, "OLL 57");
  await click(p, "OLL 1");
  await click(p, "Deux temps");
  const task = twoLook("OLL 1");
  expect(task.split).toBeGreaterThan(0);
  expect(task.split).toBeLessThan(task.solution.length);
  const step = p.getByLabel("Étape");
  await click(p, "2 · Coins");
  await expect(step).toHaveValue(String(task.split));
  await click(p, "Précédent");
  await click(p, "Lecture");
  await expect(
    p.getByRole("button", { name: "Lecture", exact: true }),
  ).toBeVisible();
  await expect(step).toHaveValue(String(task.split));
  await click(p, "Travailler ce cas");
  await p.getByLabel("Séquence stricte").check();
  await click(p, "Simulateur");
  await turns(p, [...task.scramble, ...task.solution]);
  await expect(p.getByText("Validé")).toBeVisible();
  await p.keyboard.press("Shift+Enter");
  await expect(p.getByLabel("Exercice")).toHaveValue("OLL 2");
  await expect(p.locator(".caseToolbar")).toContainText("Deux temps");
});

test("personal GAN variant stays separate and replayable after deletion", async ({
  page: p,
}) => {
  const send = await pairedCube(p);
  await expect(p.locator(".guided")).toBeVisible();
  await send([...setup, ...pll]);
  await expect(p.getByText("Validé")).toBeVisible();
  await p.getByRole("link", { name: "Bibliothèque" }).click();
  await click(p, "Ajouter une variante");
  await p.getByLabel("Nom", { exact: true }).fill("Inverse");
  const alg = p.locator("textarea");
  await alg.fill("M2 U");
  await click(p, "Vérifier et enregistrer");
  await expect(p.getByRole("alert")).toContainText("non vérifiables");
  await alg.fill("R U");
  await click(p, "Vérifier et enregistrer");
  await expect(p.getByRole("alert")).toContainText("dernier coup");
  await alg.fill(inverse(pll).join(" "));
  await click(p, "Vérifier et enregistrer");
  await expect(p.getByLabel("Mes variantes")).toHaveValue("Inverse");
  await click(p, "Travailler ce cas");
  await send([...setup, ...inverse(pll)]);
  await expect(p.getByText("Validé")).toBeVisible();
  await p.getByRole("link", { name: "Progression" }).click();
  await expect(p.getByLabel("Série").locator("option")).toHaveCount(3);
  for (const index of [1, 2]) {
    await p.getByLabel("Série").selectOption({ index });
    await expect(p.locator("article .count")).toHaveText("1");
    await expect(p.locator("article h3")).toContainText("GAN");
  }
  await expect(
    p.getByLabel("Série").locator("option").filter({ hasText: "Inverse" }),
  ).toHaveCount(1);
  expect(await p.evaluate(() => Reflect.get(window, "selections"))).toBe(1);
  await p.goto("./#library");
  await p.reload();
  await p.getByLabel("Mes variantes").selectOption("Inverse");
  await click(p, "Supprimer la variante");
  await click(p, "Supprimer");
  await expect(p.getByLabel("Mes variantes")).toHaveCount(0);
  await p.getByRole("link", { name: "Progression" }).click();
  await p.getByLabel("Série").selectOption({ index: 1 });
  await p
    .locator("article")
    .filter({ hasText: "Inverse" })
    .locator(".history button")
    .click();
  await click(p, "Travailler ce cas");
  await expect(p.locator(".caseToolbar")).toContainText("Inverse");
});

test("the local profile and history drawer keep their data after reload", async ({
  page: p,
}) => {
  await p.goto("./");
  await click(p, "Profil local");
  await p.getByLabel("Pseudo").fill("Lune");
  await p.keyboard.press("Escape");
  await p.keyboard.press("KeyH");
  await expect(p.locator("dialog.drawer")).toBeVisible();
  await p
    .locator("dialog.drawer")
    .getByRole("button", { name: "Saisie manuelle" })
    .click();
  await p.locator("input[name=seconds]").fill("145.56");
  await click(p, "Enregistrer");
  await expect(p.getByTestId("timer")).toHaveText("2:25.56");
  await p.reload();
  await click(p, "Profil local");
  await expect(p.getByLabel("Pseudo")).toHaveValue("Lune");
  await p.keyboard.press("Escape");
  await p.keyboard.press("KeyH");
  await expect(p.locator(".drawer .history b")).toHaveText("2:25.56");
  await p.keyboard.press("Escape");
  await expect(p.locator("dialog.drawer")).toHaveCount(0);
});

test("portrait and landscape keep the timer centred, with pointer controls and focus mode", async ({
  page: p,
}) => {
  await p.setViewportSize({ width: 390, height: 844 });
  await p.goto("./");
  await enableCube(p);
  await p.evaluate(() => document.fonts.ready);
  const digits = p.getByTestId("timer");
  for (const [width, height] of [
    [320, 568],
    [667, 375],
    [390, 844],
    [1366, 768],
  ]) {
    await p.setViewportSize({ width, height });
    const box = await digits.boundingBox();
    const cube = await p.locator(".benchCube .cube").boundingBox();
    expect(cube!.y + cube!.height).toBeLessThan(box!.y);
    expect(box!.y + box!.height).toBeLessThan(height);
    expect(
      await p.evaluate(() => document.body.scrollHeight),
    ).toBeLessThanOrEqual(height + 1);
    expect(Math.abs(box!.x + box!.width / 2 - width / 2)).toBeLessThan(1);
    expect(
      await p.evaluate(() => document.body.scrollWidth),
    ).toBeLessThanOrEqual(width);
    await p.locator("button.mode").click({ trial: true });
    await expect(p.getByTitle("Historique")).toHaveCount(0);
    await p.getByTitle("Saisie manuelle").click({ trial: true });
  }
  await p.setViewportSize({ width: 390, height: 844 });
  await digits.hover();
  await p.mouse.down();
  await expect(p.locator(".center.ready .digits")).toBeVisible();
  await p.mouse.up();
  await expect(p.locator("nav")).toBeHidden();
  await expect(p.locator(".below")).toBeHidden();
  await expect(digits).not.toHaveText("0.00");
  const display = await digits.locator("span").boundingBox();
  expect(Math.abs(display!.y + display!.height / 2 - 422)).toBeLessThan(1);
  await p.mouse.click(196, 420);
  await expect(p.locator("nav")).toBeVisible();
  await p.keyboard.press("KeyH");
  await expect(p.locator("dialog[open]")).toBeVisible();
  await expect(p.locator("dialog .history button")).toHaveCount(1);
  await p.keyboard.press("Escape");
});

test("old galaxy settings load Mist offline on desktop and mobile, without glass controls", async ({
  page: p,
  context,
}) => {
  await p.emulateMedia({ reducedMotion: "reduce" });
  await p.goto("./");
  await p.evaluate(async () => {
    await navigator.serviceWorker.ready;
    localStorage.setItem(
      "tracube.options",
      JSON.stringify({ sky: "galaxy", accent: "#61ecce", nickname: "Demo" }),
    );
  });
  await context.setOffline(true);
  await p.reload();
  await expect(p.locator("html")).toHaveAttribute("data-accent", "#61ecce");
  for (const [width, height] of [
    [1920, 1080],
    [390, 844],
  ]) {
    await p.setViewportSize({ width, height });
    await expect(p.locator(".mist .pines")).toBeVisible();
    await expect(p.locator(".mist .pines")).toHaveCSS(
      "background-image",
      width > height ? /pines\.webp/ : /pines-mobile\.webp/,
    );
    await expect(p.locator("button.mode")).toHaveCSS("box-shadow", "none");
    await expect(p.locator("button.mode")).toHaveCSS("backdrop-filter", "none");
    await expectStillMist(p);
    for (const name of [
      "Chrono",
      "Entraînement",
      "Bibliothèque",
      "Progression",
    ])
      await p.getByRole("link", { name, exact: true }).click({ trial: true });
  }
  await click(p, "Réglages");
  await expect(
    p.getByRole("combobox", { name: "Décor", exact: true }),
  ).toHaveValue("mist");
  await p.keyboard.press("Escape");
  await click(p, "Profil local");
  await expect(p.getByLabel("Pseudo")).toHaveValue("Demo");
});

test("personal cases and mixed groups train in order and survive offline reload", async ({
  page: p,
  context,
}) => {
  await p.emulateMedia({ reducedMotion: "reduce" });
  await p.goto("./#library");
  await p.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  await click(p, "Nouveau cas");
  await p
    .getByRole("textbox", { name: "Nom", exact: true })
    .fill("Insertion droite");
  const solution = p.getByRole("textbox", { name: "Solution", exact: true });
  await solution.fill("R R'");
  await click(p, "Vérifier et enregistrer");
  await expect(p.getByRole("alert")).toBeVisible();
  await solution.fill("R U R’ U’");
  await p.getByLabel(/Notes de doigté/).fill("Index gauche sur U’");
  await expect(p.locator(".setupPreview p")).toHaveText("U R U' R'");
  await click(p, "Vérifier et enregistrer");
  await expect(p.locator(".caseDetail > h2")).toContainText("Insertion droite");
  await click(p, "Favori");
  await click(p, "Nouveau groupe");
  await p
    .getByRole("textbox", { name: "Nom", exact: true })
    .fill("Échauffement");
  await expect(
    p.getByRole("checkbox", { name: "Insertion droite" }),
  ).toBeChecked();
  await p.getByLabel("Filtrer").fill("PLL T");
  await p.getByRole("checkbox", { name: "PLL T", exact: true }).check();
  await click(p, "Enregistrer le groupe");
  await expect(p.locator(".diagramGrid button")).toHaveText([
    "Insertion droite",
    "PLL T",
  ]);
  await context.setOffline(true);
  await p.reload();
  await click(p, "Favoris 1");
  await expect(p.locator(".caseDetail > h2")).toContainText("Insertion droite");
  await p.locator(".myCase summary").click();
  await expect(p.locator(".myCase p")).toHaveText("Index gauche sur U’");
  await p
    .getByRole("combobox", { name: "Mes groupes" })
    .selectOption({ label: "Échauffement · 2" });
  await click(p, "Travailler ce groupe");
  await p.getByLabel("Séquence stricte").check();
  await click(p, "Simulateur");
  const moves = ["R", "U", "R'", "U'"];
  expect(await readGuide(p)).toEqual(inverse(moves));
  await turns(p, [...inverse(moves), ...moves]);
  await expect(p.getByText("Validé")).toBeVisible();
  await p.keyboard.press("Shift+Enter");
  await expect(p.getByLabel("Exercice")).toHaveValue("PLL T");
  await expect(p.locator(".activeGroup")).toContainText("2 / 2");
  await turns(p, [...setup, ...pll]);
  await click(p, "Cas suivant");
  expect(await readGuide(p)).toEqual(inverse(moves));
  await expect(p.locator(".activeGroup")).toContainText("1 / 2");
});

test("custom GAN case keeps its recorded solution after an edit and removal", async ({
  page: p,
}) => {
  await p.emulateMedia({ reducedMotion: "reduce" });
  const send = await pairedCube(p);
  await p.getByRole("link", { name: "Bibliothèque" }).click();
  await click(p, "Nouveau cas");
  await p
    .getByRole("textbox", { name: "Nom", exact: true })
    .fill("Mon déclencheur");
  await p
    .getByRole("textbox", { name: "Solution", exact: true })
    .fill("R U R'");
  await click(p, "Vérifier et enregistrer");
  await click(p, "Travailler ce cas");
  const moves = ["R", "U", "R'"];
  await send([...inverse(moves), ...moves]);
  await expect(p.getByText("Validé")).toBeVisible();
  await p.getByRole("link", { name: "Bibliothèque" }).click();
  await click(p, "Modifier le cas");
  await p
    .getByRole("textbox", { name: "Solution", exact: true })
    .fill("R U2 R'");
  await click(p, "Vérifier et enregistrer");
  await expect(p.locator(".caseDetail .alg")).toContainText("U2");
  await click(p, "Modifier le cas");
  await click(p, "Supprimer le cas");
  await click(p, "Supprimer");
  await expect(p.locator("dialog[open]")).toHaveCount(0);
  await p.getByRole("link", { name: "Progression" }).click();
  await p.getByLabel("Série").selectOption({ index: 1 });
  await p
    .locator("article")
    .filter({ hasText: "Mon déclencheur" })
    .locator(".history button")
    .click();
  await click(p, "Travailler ce cas");
  expect(await readGuide(p)).toEqual(inverse(moves));
  expect(await p.evaluate(() => Reflect.get(window, "selections"))).toBe(1);
});

test("mobile library can reorder, rename and remove a group without losing cases", async ({
  page: p,
}) => {
  await p.setViewportSize({ width: 320, height: 568 });
  await p.emulateMedia({ reducedMotion: "reduce" });
  await p.goto("./#library");
  await click(p, "Nouveau groupe");
  const name = p.getByRole("textbox", { name: "Nom", exact: true });
  const pll = p.getByRole("checkbox", { name: "PLL T", exact: true });
  await name.fill("Révision");
  await pll.uncheck();
  await click(p, "Enregistrer le groupe");
  await expect(p.getByRole("alert")).toBeVisible();
  await pll.check();
  await p.getByRole("checkbox", { name: "OLL 27", exact: true }).check();
  await click(p, "Enregistrer le groupe");
  const items = p.locator(".diagramGrid button");
  await expect(items).toHaveText(["PLL T", "OLL 27"]);
  await click(p, "Modifier le groupe");
  await name.fill("Échauffement");
  await pll.uncheck();
  await pll.check();
  await click(p, "Enregistrer le groupe");
  await expect(items).toHaveText(["OLL 27", "PLL T"]);
  await expect(p.locator(".groupActions option:checked")).toHaveText(
    "Échauffement · 2",
  );
  expect(await p.evaluate(() => document.body.scrollWidth)).toBe(320);
  await click(p, "Modifier le groupe");
  await click(p, "Supprimer le groupe");
  await click(p, "Supprimer");
  await expect(p.getByRole("combobox", { name: "Mes groupes" })).toHaveCount(0);
  await expect(items).toHaveCount(57);
  await click(p, "PLL 21");
  await expect(items).toHaveCount(21);
});

test("cross colour, X-Cross and F2L slots remain available in strict training", async ({
  page: p,
}) => {
  await p.emulateMedia({ reducedMotion: "reduce" });
  await p.goto("./#library");
  await click(p, "Cross");
  await click(p, "Blanc");
  await expect(p.locator(".diagramGrid button")).toHaveCount(12);
  await p.getByLabel("Longueur de la solution").selectOption("5");
  await expect(p.locator(".diagramGrid button")).toHaveCount(4);
  await click(p, "Cross D 05");
  await expect(p.locator(".focusLabel")).toContainText("Blanc");
  await click(p, "X-Cross");
  await expect(
    p.locator(".focusControls button[aria-pressed=true]"),
  ).toHaveAttribute("aria-label", "Blanc");
  await click(p, "F2L");
  await click(p, "FL");
  await expect(p.locator(".diagramGrid button")).toHaveCount(41);
  await click(p, "F2L FL 04");
  await click(p, "Travailler ce cas");
  await p.getByLabel("Séquence stricte").check();
  await click(p, "Simulateur");
  const task = findCase("F2L FL 04");
  expect(await readGuide(p)).toEqual(task.scramble);
  await turns(p, [...task.scramble, ...task.solution]);
  await expect(p.getByText("Validé")).toBeVisible();
  await p.keyboard.press("Shift+Enter");
  await expect(p.getByLabel("Exercice")).toHaveValue("F2L FL 05");
});

test("replay overrides the cross colour, seeks a pair and trains it from the actual position", async ({
  page: p,
}) => {
  await p.emulateMedia({ reducedMotion: "reduce" });
  await p.goto("./");
  const seq = ["L", "F", "R", "R", "U", "R'", "U"];
  const scramble = inverse(seq);
  const data = {
    format: "tracube",
    version: 1,
    attempts: [
      {
        id: "sample",
        date: 1000,
        source: "gan",
        caseId: "3×3",
        initial: apply(scramble),
        scramble,
        ms: 600,
        clock: "cube",
        status: "ok",
        penalty: "ok",
        moves: seq.map((move, i) => ({
          move,
          serial: i,
          at: i * 100,
          cubeMs: i * 100,
          recovered: false,
        })),
      },
    ],
  };
  await click(p, "Réglages");
  await p.locator("input[type=file]").setInputFiles({
    name: "solve.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify(data)),
  });
  await expect(p.getByRole("status")).toContainText("importés");
  await p.keyboard.press("Escape");
  await p.getByRole("link", { name: "Progression" }).click();
  await p.locator(".history button").click();
  await p.getByLabel("Couleur de la croix").selectOption("D");
  await expect(
    p.locator(".splits button").filter({ hasText: "PLL" }),
  ).toContainText("Saut");
  await p.locator("button.splitRow").filter({ hasText: "F2L FR" }).click();
  await expect(p.getByLabel("Curseur")).toHaveValue("3");
  await p.getByLabel("Seuil des pauses").selectOption("300");
  await expect(p.locator(".pauseThreshold b")).toHaveText("0");
  await p.locator(".practiceSplit").click();
  await click(p, "Simulateur");
  await turns(p, await readGuide(p));
  await turns(p, seq.slice(3, 6));
  await expect(p.getByText("Validé")).toBeVisible();
  await click(p, "Travailler ce cas");
  await expect(p.getByLabel("Exercice")).toHaveValue(/^phase:/);
});

test("progress charts manual times and exports CSV without affecting the session", async ({
  page: p,
}) => {
  await p.emulateMedia({ reducedMotion: "reduce" });
  await p.goto("./");
  for (const seconds of ["20", "15", "10"]) {
    await p.getByTitle("Saisie manuelle").click();
    await p.locator("input[name=seconds]").fill(seconds);
    await click(p, "Enregistrer");
  }
  await p.getByRole("link", { name: "Progression" }).click();
  await expect(p.locator(".stats")).toContainText("Mo315.00");
  await expect(p.locator(".curve svg")).toBeVisible();
  const download = p.waitForEvent("download");
  await click(p, "CSV");
  const stream = await (await download).createReadStream();
  let csv = "";
  for await (const chunk of stream) csv += chunk;
  expect(csv.trim().split("\r\n")).toHaveLength(4);
  expect(csv).toContain('"entry"');
  await expect(p.locator(".history button")).toHaveCount(3);
});

test("the library restores overdue GAN reviews and skips assisted attempts", async ({
  page: p,
}) => {
  await p.emulateMedia({ reducedMotion: "reduce" });
  await p.goto("./");
  const attempts = ["PLL T", "OLL 01"].map((id, i) => {
    const task = findCase(id);
    const moves = task.solution.map((move, i) => ({
      move,
      serial: i,
      at: i * 100,
      cubeMs: i * 100,
      recovered: false,
    }));
    return {
      id: "review" + i,
      date: 1000,
      source: "gan",
      caseId: task.id,
      initial: task.target,
      scramble: task.scramble,
      ms: moves.at(-1)!.at,
      clock: "cube",
      status: "ok",
      assisted: !!i,
      penalty: "ok",
      moves,
    };
  });
  await click(p, "Réglages");
  await p.locator("input[type=file]").setInputFiles({
    name: "review.json",
    mimeType: "application/json",
    buffer: Buffer.from(
      JSON.stringify({ format: "tracube", version: 1, attempts }),
    ),
  });
  await expect(p.getByRole("status")).toContainText("importés");
  await p.keyboard.press("Escape");
  await p.getByRole("link", { name: "Bibliothèque" }).click();
  await p.reload();
  await click(p, "À revoir · 1");
  await expect(p.locator(".diagramGrid button")).toHaveCount(1);
  await expect(p.locator(".diagramGrid button")).toHaveAttribute(
    "aria-label",
    "PLL T",
  );
  await expect(p.locator(".reviewNote")).toContainText(
    "1 / 1 réussis · Révision maintenant",
  );
});

test("Infinite F2L regenerates, pauses, reviews and persists without mixing with PLL", async ({
  page: p,
}) => {
  await p.emulateMedia({ reducedMotion: "reduce" });
  await p.goto("./#training");
  await click(p, "Infinite F2L");
  await click(p, "Simulateur");
  await click(p, "Options F2L");
  await p.getByLabel("Emplacements").selectOption("ru");
  await p.getByLabel("Régénération différée").check();
  await p.getByLabel("Défi").selectOption("60");
  await p
    .getByRole("dialog")
    .getByRole("button", { name: "Nouvelle série" })
    .click();
  await expect(p.locator(".flowSlots span")).toHaveCount(2);
  for (let i = 1; i <= 3; i++) {
    await click(p, "Indice");
    const hint = (await p.locator(".pairHint").innerText()).split(" ");
    expect(hint.every((m) => /^[RU]['2]?$/.test(m))).toBe(true);
    await turns(p, hint);
    await expect(p.locator(".flowCount b")).toHaveText(String(i));
    await expect(p.locator(".flowSlots [data-held=true]")).toHaveCount(1);
  }
  await click(p, "Pause");
  await p.keyboard.press("KeyF");
  await click(p, "Reprendre");
  await expect(p.getByTitle("Historique")).toContainText("3 temps");
  await p.getByTitle("Historique").click();
  await p.getByLabel("Trier par").selectOption("moves");
  await p.locator(".pairReview button").last().click();
  await expect(p.locator(".replay")).toBeVisible();
  await click(p, "Reprendre cette position");
  await expect(p.locator(".flowCount b")).toHaveText("0");
  await p.reload();
  await click(p, "Infinite F2L");
  await click(p, "Simulateur");
  await expect(p.locator(".flowSlots span")).toHaveCount(2);
  await expect(p.getByTitle("Historique")).toContainText("3 temps");
  await p.getByLabel("Exercice").selectOption("PLL T");
  await expect(p.locator(".guided")).toHaveText(setup.join(" "));
});

test("GAN drives the virtual cube while snapshots and switching keep the physical facelets", async ({
  page: p,
}) => {
  const send = await pairedCube(p);
  await expect(p.locator(".guided")).toBeVisible();
  await p.getByLabel("Exercice").selectOption("Infinite F2L");
  await click(p, "Indice");
  const seq = (await p.locator(".pairHint").innerText()).split(" ");
  const moves = seq.flatMap((m) => (m.endsWith("2") ? [m[0], m[0]] : [m]));
  await send([...moves, apply(moves)]);
  await expect(p.locator(".flowCount b")).toHaveText("1");
  await click(p, "Pause");
  await send([...inverse(moves), solved]);
  await click(p, "Reprendre");
  await p.getByLabel("Exercice").selectOption("PLL T");
  await expect(p.locator(".guided")).toHaveText(setup.join(" "));
  await expect(p.getByTitle("GAN", { exact: true })).toBeVisible();
});

test("three opt-in backgrounds scrub the same daily scramble and keep the default theme", async ({
  page: p,
}) => {
  await p.emulateMedia({ reducedMotion: "reduce" });
  const states = new Set<string>();
  for (const style of ["quartz", "lagune", "braise"]) {
    await p.setViewportSize({ width: 1440, height: 900 });
    await p.goto("./?style=" + style);
    await enableCube(p);
    await click(p, "3×3");
    await click(p, "Mélange du jour");
    const track = p.locator(".moveTrack button");
    await expect(track).toHaveCount(20);
    states.add((await track.allTextContents()).join(" "));
    const stickers = () => p.locator(".benchCube .cube").innerHTML();
    const end = await stickers();
    await track.nth(6).click();
    expect(await stickers()).not.toBe(end);
    await click(p, "7 / 20 · Fin");
    expect(await stickers()).toEqual(end);
    await p.setViewportSize({ width: 390, height: 844 });
    expect(await p.evaluate(() => document.body.scrollWidth)).toBe(390);
  }
  expect(states.size).toBe(1);
  await p.goto("./");
  await expect(p.locator(".benchCube .cube")).toBeVisible();
  await expect(p.locator(".mist,.lights")).toHaveCount(0);
});
test("piece tracking gives immediate colour feedback and a reversible replay for corners and edges", async ({
  page: p,
}) => {
  await p.goto("./#training");
  await click(p, "Repérage");
  const dialog = p.getByRole("dialog");
  await p.keyboard.press("ArrowRight");
  await expect(dialog.getByRole("status")).toContainText(/Correct|Réponse/);
  await p.keyboard.press("Space");
  await expect(dialog.getByRole("status")).toHaveCount(0);
  for (const name of ["Arête", "Coin"]) {
    await click(p, name);
    await dialog.getByLabel("Longueur").selectOption("1");
    const dot = dialog.locator("[data-mark=dot]");
    const from = await dot.getAttribute("title");
    await dot.click();
    await expect(dot).not.toHaveAttribute("title", from!);
    await dialog.getByRole("slider").press("Home");
    await expect(dot).toHaveAttribute("title", from!);
  }
  await p.keyboard.press("Escape");
  await expect(p.getByLabel("Exercice")).toHaveValue("PLL T");
});

test("widget layout, model and independent presets survive offline and mobile", async ({
  page: p,
  context,
}) => {
  await p.setViewportSize({ width: 1440, height: 900 });
  await p.goto("./");
  await enableCube(p);
  await p.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  const cube = p.locator(".benchCube .cube");
  await expect(cube).toHaveAttribute("data-model", "speed");
  await expect(cube.locator(":scope > g > path")).toHaveCount(30);
  const initial = await cube.innerHTML();
  await p.locator(".moveTrack button").nth(4).click();
  expect(await cube.innerHTML()).not.toBe(initial);
  await click(p, "5 / 20 · Fin");
  await click(p, "Widgets");
  const editor = p.locator("dialog");
  await editor.getByLabel("Modèle du cube").selectOption("classic");
  await editor.getByLabel("Position · Derniers temps").selectOption("right");
  await editor.getByTitle("Monter · Derniers temps").click();
  await editor.getByLabel("Taille · Aperçu 3D").selectOption("95");
  await editor.getByTitle("Épingler · Aperçu 3D").click();
  await expect(editor.getByLabel("Taille · Aperçu 3D")).toBeDisabled();
  await editor.getByLabel("Statistiques", { exact: true }).uncheck();
  await click(p, "Simple");
  await expect(cube).toHaveCount(0);
  await p.keyboard.press("Escape");
  await context.setOffline(true);
  await p.reload();
  await expect(cube).toHaveCount(0);
  await click(p, "Widgets");
  await click(p, "Complet");
  await expect(editor.getByLabel("Taille · Aperçu 3D")).toHaveValue("95");
  await expect(editor.getByLabel("Taille · Aperçu 3D")).toBeDisabled();
  await p.keyboard.press("Escape");
  await expect(cube).toHaveAttribute("data-model", "classic");
  await expect(
    p.locator("[data-zone=right] [data-widget=recent]"),
  ).toBeVisible();
  await expect(p.locator("[data-widget=stats]")).toHaveCount(0);
  await p.setViewportSize({ width: 390, height: 844 });
  await p.getByTitle("Panneaux").click();
  await expect(editor.getByText("Derniers temps")).toBeVisible();
  await p.keyboard.press("Escape");
  await click(p, "Widgets");
  await editor.getByTitle("Réinitialiser cette disposition").click();
  await editor.locator("[data-panel=cube]").getByRole("checkbox").check();
  await expect(editor.getByLabel("Taille · Aperçu 3D")).toBeEnabled();
  await expect(editor.getByLabel("Position · Derniers temps")).toHaveValue(
    "left",
  );
  await editor.getByLabel("Modèle du cube").selectOption("speed");
  await editor.getByLabel("Taille · Aperçu 3D").selectOption("125");
  await editor.getByLabel("Taille · Moyennes").selectOption("125");
  await p.keyboard.press("Escape");
  for (const [width, height] of [
    [320, 568],
    [667, 375],
    [1366, 768],
  ]) {
    await p.setViewportSize({ width, height });
    await p.evaluate(() => document.fonts.ready);
    const preview = await cube.boundingBox();
    const clock = await p.getByTestId("timer").boundingBox();
    expect(preview!.height).toBeGreaterThan(60);
    expect(preview!.y + preview!.height).toBeLessThan(clock!.y);
    expect(
      await p.evaluate(() => document.body.scrollHeight),
    ).toBeLessThanOrEqual(height + 1);
  }
});
test("dragging a widget between rails keeps the timer accessible", async ({
  page: p,
}) => {
  await p.goto("./");
  const widget = p.locator("[data-widget=net]");
  await widget.hover();
  const grip = widget.locator(".handle");
  await grip.hover();
  await p.mouse.down();
  const recent = await p.locator("[data-widget=recent]").boundingBox();
  await p.mouse.move(recent!.x + 40, recent!.y + 8, { steps: 5 });
  await expect(p.locator(".placeMarker")).toHaveText("Aperçu 2D · Gauche 1");
  await p.mouse.move(recent!.x + 40, recent!.y + recent!.height - 5);
  await expect(p.locator(".placeMarker")).toHaveText("Aperçu 2D · Gauche 2");
  await p.keyboard.press("Escape");
  await p.mouse.up();
  await expect(p.locator(".placeMarker")).toHaveCount(0);
  await expect(p.locator("[data-zone=bottom] [data-widget=net]")).toBeVisible();
  await grip.dragTo(p.locator("[data-widget=recent]"), {
    targetPosition: { x: 40, y: 8 },
  });
  await expect(p.locator("[data-zone=left] .widget").first()).toHaveAttribute(
    "data-widget",
    "net",
  );
  await p.reload();
  await expect(p.locator("[data-zone=left] .widget").first()).toHaveAttribute(
    "data-widget",
    "net",
  );
  await p.keyboard.down("Space");
  await expect(p.locator(".ready")).toBeVisible();
  await p.keyboard.up("Space");
  await expect(widget).toBeHidden();
  await p.keyboard.press("Space");
  await expect(widget).toBeVisible();
});
test("2D net follows each scramble step and folds without losing the layout", async ({
  page: p,
}) => {
  await p.setViewportSize({ width: 1366, height: 768 });
  await p.goto("./");
  await enableCube(p);
  await expect(p.locator(".quickPlay")).toHaveCount(0);
  const net = p.locator(".cubeNet");
  const side = p.locator(".bottomSlot [data-widget=net]");
  await expect(net).toBeVisible();
  await side.locator(".fold").click();
  await expect(net).toBeHidden();
  await side.locator(".fold").click();
  await expect(net.locator("[data-sticker]")).toHaveCount(54);
  const state = () =>
    net
      .locator("[data-sticker]")
      .evaluateAll((nodes) => nodes.map((el) => el.getAttribute("fill")));
  const full = await state();
  await p.locator(".moveTrack button").first().click();
  const first = await state();
  expect(first).not.toEqual(full);
  for (const face of new Set(first))
    expect(first.filter((color) => color === face)).toHaveLength(9);
  await click(p, "1 / 20 · Fin");
  expect(await state()).toEqual(full);
  await p.locator(".above .fold").click();
  await expect(p.locator(".benchCube .cube")).toBeHidden();
  await p.getByTitle("Nouveau mélange").click();
  expect(await state()).not.toEqual(full);
  await p.reload();
  await expect(side.locator(".fold")).toHaveAttribute("aria-expanded", "true");
  await expect(p.locator(".above .fold")).toHaveAttribute(
    "aria-expanded",
    "false",
  );
  await click(p, "Widgets");
  await p.getByLabel("Position · Aperçu 2D").selectOption("center");
  await p.keyboard.press("Escape");
  await expect(p.locator(".above .cubeNet")).toBeVisible();
  await p.getByTitle("Développer · Aperçu 3D").click();
  await expect(p.locator(".bottomSlot .benchCube .cube")).toBeVisible();
  await p.setViewportSize({ width: 320, height: 568 });
  expect(await p.evaluate(() => document.body.scrollWidth)).toBe(320);
  await expect(p.locator(".above .cubeNet")).toBeVisible();
});
test("appearance changes persist offline and keep local media separate from solves", async ({
  page: p,
  context,
}) => {
  await p.emulateMedia({ reducedMotion: "reduce" });
  await p.goto("./");
  await p.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  await expect(p.locator(".app")).toHaveAttribute("data-sky", "plain");
  await expect(p.locator(".mark")).toHaveCSS(
    "background-image",
    /mascotte.svg/,
  );
  await click(p, "Réglages");
  await p.getByLabel("Police du site").selectOption("space");
  await p.getByLabel("Police du chrono").selectOption("inter");
  await p.getByLabel("Couleur personnalisée").fill("#f2ad7c");
  await expect(p.getByLabel("Aide au démarrage")).toHaveCount(0);
  await p
    .getByRole("combobox", { name: "Décor", exact: true })
    .selectOption("personal");
  await p.locator(".mediaPicker input").setInputFiles({
    name: "photo.png",
    mimeType: "image/png",
    buffer: Buffer.from("invalid"),
  });
  await expect(p.locator(".mediaPicker small")).toContainText("Impossible");
  await p
    .locator(".mediaPicker input")
    .setInputFiles("public/lights/lagune.webp");
  await expect(p.locator(".localBackdrop img")).toBeVisible();
  await expect(p.getByRole("slider", { name: "Intensité" })).toHaveValue("100");
  await expect(p.locator(".wall")).toHaveCSS("opacity", "1");
  await expect(p.locator(".localBackdrop img")).toHaveCSS("filter", "none");
  await expect(p.locator(".localBackdrop img")).toHaveCSS(
    "object-fit",
    "contain",
  );
  await p.getByLabel("Cadrage").selectOption("cover");
  await expect(p.locator(".localBackdrop img")).toHaveCSS(
    "object-fit",
    "cover",
  );
  await p.getByRole("slider", { name: "Intensité" }).fill("50");
  await p.keyboard.press("Escape");
  await context.setOffline(true);
  await p.reload();
  await expect(p.locator(".localBackdrop img")).toBeVisible();
  await expect(p.locator(".wall")).toHaveCSS("opacity", "0.5");
  await expect(p.locator(".app")).toHaveCSS("font-family", /Space/);
  await expect(p.locator(".digits span")).toHaveCSS("font-family", /Inter/);
  await expect(p.locator("html")).toHaveAttribute("data-accent", "#f2ad7c");
  await expect(p.locator(".hint")).toBeHidden();
  await click(p, "Réglages");
  await p.getByTitle("Retirer le fond").click();
  await expect(p.locator(".localBackdrop")).toHaveCount(0);
  await p.locator(".mediaPicker input").setInputFiles("public/Sillage.webm");
  const video = p.locator(".localBackdrop video");
  await expect(video).toHaveJSProperty("paused", true);
  await p
    .getByRole("combobox", { name: "Animations", exact: true })
    .selectOption("on");
  await p.keyboard.press("Escape");
  await expect(video).toHaveJSProperty("paused", false);
  await p.keyboard.down("Space");
  await expect(video).toHaveJSProperty("paused", true);
  await expect(p.locator(".ready")).toBeVisible();
  await p.keyboard.up("Space");
  await expect(video).toHaveJSProperty("paused", true);
  await p.keyboard.press("Space");
  await expect(video).toHaveJSProperty("paused", false);
});

test("event selector, independent history and interactive averages survive reload", async ({
  page: p,
}) => {
  await p.goto("./");
  const entry = async (value: string) => {
    await p.getByTitle("Saisie manuelle").click();
    await p.locator("input[name=seconds]").fill(value);
    await click(p, "Enregistrer");
    await expect(p.locator("dialog[open]")).toHaveCount(0);
  };
  await entry("9");
  await click(p, "3×3");
  await expect(p.locator(".eventGrid button")).toHaveCount(17);
  await click(p, "3×3 OH");
  await p.keyboard.press("KeyH");
  await expect(p.locator("dialog[open]")).toBeVisible();
  await expect(p.locator("dialog .history button")).toHaveCount(0);
  await p.keyboard.press("Escape");
  for (const s of ["23", "21", "25", "19", "17"]) await entry(s);
  await p.reload();
  await expect(p.locator(".mode")).toHaveText("3×3 OH");
  await p.keyboard.press("KeyH");
  await expect(p.locator("dialog[open]")).toBeVisible();
  await expect(p.locator("dialog .history button")).toHaveCount(5);
  await p.keyboard.press("Escape");
  await p.getByRole("link", { name: "Progression" }).click();
  await expect(p.locator(".history button")).toHaveCount(5);
  await click(p, "Ao5");
  await expect(p.locator(".reading b")).toHaveText("21.00");
  await click(p, "3×3 OH");
  await click(p, "3×3");
  await expect(p.locator(".history b")).toHaveText(["9.00"]);
  await click(p, "3×3");
  await click(p, "2×2");
  await expect(p.locator(".firstSolve")).toContainText("2×2");
  await p.getByRole("link", { name: "Chrono", exact: true }).click();
  await expect(p.locator(".moveTrack button").first()).toBeVisible({
    timeout: 20000,
  });
  await expect(p.locator(".above twisty-player")).toHaveCount(0);
  await expect(p.locator(".bottomSlot twisty-player")).toBeVisible({
    timeout: 15000,
  });
});
test("move groups edit, override an overlap, persist and leave the raw moves intact", async ({
  page: p,
}) => {
  await p.goto("./");
  const original = await p.locator(".moveTrack button").allTextContents();
  await click(p, "3×3");
  await click(p, "Groupes de mouvements");
  const test = p.getByLabel("Tester un mélange");
  await test.fill("R U R' U'");
  await expect(p.locator("output mark")).toHaveAttribute("title", "Sexy move");
  await p.getByLabel("Nom du groupe").fill("Insertion");
  await p.getByLabel("Mouvements", { exact: true }).fill("U R'");
  await click(p, "Ajouter");
  await expect(p.getByTitle("Monter · Insertion")).toBeVisible();
  for (let n = 0; n < 6; n++) {
    await p.getByTitle("Monter · Insertion").click();
    await expect(p.locator(".triggerRow").nth(5 - n)).toContainText(
      "Insertion",
    );
  }
  await expect(p.locator("output")).toHaveText("R (U R') U'");
  await p.keyboard.press("Escape");
  expect(await p.locator(".moveTrack button").allTextContents()).toEqual(
    original,
  );
  await p.reload();
  await click(p, "Réglages");
  await click(p, "Groupes de mouvements");
  await expect(p.locator(".triggerRow").first()).toContainText("Insertion");
  await p.getByTitle("Supprimer · Insertion").click();
  await expect(p.locator(".triggerRow").first()).toContainText("Sexy move");
});
test("bottom slot is an independent drop target and hides during timing", async ({
  page: p,
}) => {
  await p.goto("./");
  await click(p, "Widgets");
  await p.getByLabel("Position · Aperçu 2D").selectOption("right");
  await p.keyboard.press("Escape");
  await p.locator("aside [data-widget=net] .fold").click();
  const item = p.locator("[data-widget=net]");
  await item.hover();
  await item.locator(".handle").hover();
  await p.mouse.down();
  const target = p.locator(".bottomSlot");
  await expect(target).toContainText("Sous le chrono");
  const box = await target.boundingBox();
  await p.mouse.move(box!.x + box!.width / 2, box!.y + 10, { steps: 4 });
  await expect(p.locator(".placeMarker")).toContainText("Sous le chrono");
  await p.mouse.up();
  await target.locator(".fold").click();
  await expect(target.locator(".cubeNet")).toBeVisible();
  await p.reload();
  await expect(target.locator(".cubeNet")).toBeVisible();
  expect((await target.boundingBox())!.y).toBeGreaterThan(
    (await p.locator(".digits").boundingBox())!.y,
  );
  await p.keyboard.down("Space");
  await expect(p.locator(".ready")).toBeVisible();
  await p.keyboard.up("Space");
  await expect(target).toBeHidden();
  await p.keyboard.press("Escape");
});
test("prediction, replay, transition and blind training keep practice outside timed solves", async ({
  page: p,
}) => {
  await p.goto("./#training");
  await click(p, "Prédiction · PLL");
  await expect(p.locator(".answers button")).toHaveCount(4);
  await p.keyboard.press("Digit1");
  await expect(p.locator(".review")).toBeVisible();
  await p.getByLabel("Relecture").fill("0");
  await click(p, "Suivant");
  await expect(p.locator(".review")).toHaveCount(0);
  await p.keyboard.press("Escape");
  await click(p, "Transitions · F2L → OLL");
  await p.getByLabel("Votre solution").fill("G");
  await click(p, "Vérifier");
  await expect(p.locator(".answerForm small")).toContainText("invalide");
  await click(p, "Voir la réponse");
  await expect(p.locator(".practiceReplay")).toBeVisible();
  await p.keyboard.press("Escape");
  await click(p, "BLD");
  await click(p, "À l’aveugle · Coins");
  await expect(p.locator(".answers button")).toHaveCount(24);
  await p.keyboard.press("KeyA");
  await expect(p.locator(".review")).toBeVisible();
  await p.reload();
  await click(p, "Bilan");
  await expect(p.locator(".archive")).toContainText("Prédiction · PLL");
  await p.getByRole("link", { name: "Progression" }).click();
  await expect(p.locator(".firstSolve")).toBeVisible();
});
test("switching to prediction suspends the GAN and resumes with one pairing", async ({
  page: p,
}) => {
  const send = await pairedCube(p);
  await expect(p.locator(".guided")).toBeVisible();
  await click(p, "Exercices");
  await click(p, "Prédiction · OLL");
  await expect(p.locator(".answers button")).toHaveCount(4);
  await p.keyboard.press("Escape");
  await click(p, "Reprendre · PLL T");
  await expect(p.locator(".guided")).toBeVisible();
  await send([...setup, ...pll]);
  await expect(p.getByText("Validé")).toBeVisible();
  expect(await p.evaluate(() => Reflect.get(window, "selections"))).toBe(1);
});

test("live widget follows GAN orientation and solves directly on the timer", async ({
  page: p,
}) => {
  const send = await pairedCube(p, true, true);
  const canvas = p.locator(".liveCube");
  const read = () =>
    canvas.evaluate((node: HTMLCanvasElement) => node.toDataURL());
  const orient = (angle: number) =>
    p.evaluate((angle) => Reflect.get(window, "orient")(angle), angle);
  const mix = (await readGuide(p)).flatMap((m) =>
    m.endsWith("2") ? [m[0], m[0]] : [m],
  );
  await expect(canvas).toBeVisible();
  await orient(0);
  await expect(p.locator(".app")).toHaveAttribute("data-smart", "gan");
  const still = await read();
  await orient(0.65);
  await expect.poll(async () => (await read()) !== still).toBe(true);
  await send(mix);
  await expect(p.locator(".smartStatus")).toContainText("Prêt");
  const back = inverse(mix);
  await send([back[0]]);
  await expect(p.getByTestId("timer")).not.toHaveText("0.00");
  await send(back.slice(1));
  await expect(p.locator(".smartStatus")).toContainText("Validé");
  await expect(p.getByTestId("timer")).toHaveText(
    ((back.length - 1) / 10).toFixed(2),
  );
  await expect(p.locator("button.recentRow")).toHaveCount(1);
  await click(p, "Mélange suivant");
  await expect(p.locator(".guided")).toBeVisible();
  await click(p, "Clavier");
  await expect(canvas).toHaveCount(0);
  await click(p, "Mélange intelligent");
  await expect(canvas).toBeVisible();
  await p.getByRole("link", { name: "Entraînement" }).click();
  await expect(p.locator(".academy")).toBeVisible();
  await expect(p.locator(".digits")).toHaveCount(0);
  await click(p, "Travailler ce cas");
  await expect(p.locator(".guided")).toHaveText(setup.join(" "));
  expect(await p.evaluate(() => Reflect.get(window, "selections"))).toBe(1);
});

test("custom shortcut conflicts, persistence and reset", async ({
  page: p,
}) => {
  await p.goto("./");
  await expect(p.locator(".app")).toHaveAttribute("data-digits", "sora");
  await expect(p.locator("html")).toHaveAttribute("data-motion", "true");
  await click(p, "Raccourcis");
  const bindings = p.locator(".shortcuts");
  const rebind = () =>
    bindings.getByRole("button", { name: "Nouveau mélange" }).click();
  await rebind();
  await p.keyboard.press("Space");
  await expect(bindings.getByRole("alert")).toContainText("Déjà utilisée");
  await p.keyboard.press("KeyM");
  await expect(bindings.locator("kbd").nth(1)).toHaveText("M");
  await p.reload();
  const moves = p.locator(".moveTrack");
  const mix = await moves.innerText();
  await p.keyboard.press("KeyN");
  await expect(moves).toHaveText(mix);
  await p.keyboard.press("KeyM");
  await expect(moves).not.toHaveText(mix);
  await click(p, "Raccourcis");
  await click(p, "Rétablir les touches");
  await expect(bindings.locator("kbd").nth(1)).toHaveText("N");
});

test("training methods partition exercises, library scroll stays inside the viewport", async ({
  page: p,
}) => {
  await p.goto("./#training");
  await expect(
    p.getByLabel("Exercice").locator("option[value='3×3']"),
  ).toHaveCount(0);
  await click(p, "ZB");
  await expect(p.getByRole("button", { name: "Rappel · ZBLL" })).toBeVisible();
  await expect(p.getByRole("button", { name: "Rappel · F2L" })).toHaveCount(0);
  await click(p, "2×2");
  await expect(
    p.getByRole("button", { name: "Rappel · 2×2 EG" }),
  ).toBeVisible();
  await click(p, "BLD");
  await expect(
    p.getByRole("button", { name: "À l’aveugle · Arêtes" }),
  ).toBeVisible();
  await p.getByRole("link", { name: "Bibliothèque" }).click();
  await click(p, "OLL 57");
  for (const [width, height] of [
    [1366, 768],
    [390, 844],
    [812, 375],
    [320, 568],
  ]) {
    await p.setViewportSize({ width, height });
    await p.locator(".diagramGrid button").last().scrollIntoViewIfNeeded();
    expect(
      await p.evaluate(() => [
        document.documentElement.scrollWidth,
        document.documentElement.scrollHeight,
      ]),
    ).toEqual([width, height]);
    expect(
      await p.locator(".diagramGrid").evaluate((el) => el.scrollTop),
    ).toBeGreaterThan(0);
    await p
      .getByRole("button", { name: "Travailler ce cas" })
      .click({ trial: true });
  }
});

test("timer calibration and simulator controls fit compact phones", async ({
  page: p,
}) => {
  await p.setViewportSize({ width: 320, height: 568 });
  await p.goto("./");
  await click(p, "3×3");
  await click(p, "Mélange intelligent");
  await click(p, "Simulateur");
  await click(p, "Calibrer les faces");
  await expect(
    p.getByText("Vert face à vous, blanc légèrement visible au-dessus."),
  ).toBeInViewport();
  const canvas = p.locator(".liveCube");
  expect((await canvas.boundingBox())!.height).toBeGreaterThan(100);
  await click(p, "Utiliser le repère standard");
  await p.setViewportSize({ width: 568, height: 320 });
  await expect(p.locator(".guided")).toBeInViewport();
  await expect(p.getByTestId("timer")).toBeInViewport();
  await expect(p.locator(".keys button").last()).toBeInViewport();
  expect((await canvas.boundingBox())!.height).toBeGreaterThan(100);
});
