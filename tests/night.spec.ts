import { test, expect, type Page, type WebSocketRoute } from "@playwright/test";
test.use({
  launchOptions: {
    executablePath: process.env.CHROMIUM_PATH,
    args: ["--allow-loopback-in-peer-connection"],
  },
});
const click = (p: Page, name: string) =>
  p.getByRole("button", { name, exact: true }).click();
async function solve(p: Page) {
  await p.keyboard.press("Space");
  await expect(p.locator(".inspection")).toBeVisible();
  await p.keyboard.down("Space");
  await expect(p.locator(".ready")).toBeVisible();
  await p.keyboard.up("Space");
  await expect(p.locator(".running")).toBeVisible();
  await p.waitForTimeout(110);
  await p.keyboard.press("Space");
  await expect(p.locator(".resultActions")).toBeVisible();
}
test("Inspection, focus, penalties and named session with durable history", async ({
  page: p,
}) => {
  await p.goto("./");
  await click(p, "Sessions");
  await p.getByLabel("Nom de la session").fill("OH du matin");
  await click(p, "Créer");
  await expect(p.locator(".sessionSwitch")).toContainText("OH du matin");
  await click(p, "Mode focus");
  await expect(p.locator("header")).toBeHidden();
  await solve(p);
  await click(p, "+2");
  await expect(p.locator(".resultActions button").nth(1)).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await click(p, "DNF");
  await expect(p.getByTestId("timer")).toHaveText("DNF");
  await click(p, "OK");
  await click(p, "Quitter le focus");
  await p.reload();
  await expect(p.locator(".sessionSwitch")).toContainText("OH du matin");
  await expect(p.locator("button.recentRow")).toHaveCount(1);
  await click(p, "Sessions");
  await p.locator(".sessionList>button").first().click();
  await expect(p.locator("button.recentRow")).toHaveCount(0);
  await solve(p);
  await p.getByTitle("Supprimer ce temps").click();
  await expect(p.locator("button.recentRow")).toHaveCount(0);
});
test("Real wheel scroll in widgets and inventory, glass and blur, no old wallpaper", async ({
  page: p,
}) => {
  await p.setViewportSize({ width: 1280, height: 670 });
  await p.goto("./");
  await click(p, "Réglages");
  await expect(p).toHaveURL(/#settings$/);
  await expect(p.getByLabel("Décor").locator("option")).toHaveCount(2);
  await p.getByLabel("Liquid Glass").check();
  await p.getByLabel(/Opacité/).fill("38");
  await p.getByLabel(/Flou/).fill("9");
  await p.keyboard.press("Escape");
  await click(p, "Widgets");
  const inventory = p.locator(".inventory");
  await inventory.hover();
  await p.mouse.wheel(0, 440);
  await expect
    .poll(() => inventory.evaluate((el) => el.scrollTop))
    .toBeGreaterThan(10);
  await p.keyboard.press("Escape");
  await p.evaluate(
    async () =>
      await new Promise<void>((ok, fail) => {
        const req = indexedDB.open("tracube-v1");
        req.onerror = fail;
        req.onsuccess = () => {
          const db = req.result;
          const tx = db.transaction("attempts", "readwrite");
          for (let i = 0; i < 60; i++)
            tx.objectStore("attempts").put({
              id: "ex_" + i,
              date: Date.now() - i * 20000,
              ms: 15500 + i * 250,
              event: "333",
              status: "ok",
              moves: [],
              source: "keyboard",
              scramble: ["U", "R"],
              initial: "",
              penalty: "ok",
            });
          tx.oncomplete = () => {
            db.close();
            ok();
          };
          tx.onerror = fail;
        };
      }),
  );
  await p.reload();
  const recent = p.locator(".timeList");
  await expect(p.locator(".app")).toHaveAttribute("data-glass", "true");
  await expect(p.locator("[data-widget=recent]")).toHaveCSS(
    "backdrop-filter",
    /9px/,
  );
  await recent.hover();
  await p.mouse.wheel(0, 400);
  await expect
    .poll(() => recent.evaluate((el) => el.scrollTop))
    .toBeGreaterThan(10);
  await p.getByRole("link", { name: "Progression" }).click();
  const plot = p.locator(".curve");
  await expect(plot).toBeInViewport();
  // Measure from the end of the page entrance, including its 6px offset.
  await p.locator("main.progress").evaluate(async (page) => {
    await Promise.all(
      page.getAnimations().map((animation) => animation.finished),
    );
  });
  const old = (await plot.boundingBox())!.y;
  await p.locator(".reportBody").hover();
  await p.mouse.wheel(0, 550);
  await expect(p.locator(".progress .history")).toHaveCount(0);
  expect((await plot.boundingBox())!.y).toBeCloseTo(old, 0);
  await p.getByRole("button", { name: "Historique", exact: true }).click();
  await expect(
    p.locator("main[data-screen=history] .history button").first(),
  ).toBeVisible();
});
test("battle uses two WebRTC peers, same scramble, both results and a new round", async ({
  page: p,
  browser,
  baseURL,
}) => {
  const q = await browser.newPage({ baseURL });
  const peers = new Map<string, WebSocketRoute>();
  try {
    for (const page of [p, q]) {
      // Signal only. Chromium negotiates ICE, DTLS and delivers the real data channel.
      await page.routeWebSocket(/peerjs\.com/, (ws) => {
        const id = new URL(ws.url()).searchParams.get("id")!;
        peers.set(id, ws);
        ws.onMessage((input) => {
          const message = JSON.parse(input.toString());
          peers.get(message.dst)?.send(JSON.stringify({ ...message, src: id }));
        });
        ws.send(JSON.stringify({ type: "OPEN" }));
      });
      await page.goto("./");
      await click(page, "Duel en ligne");
    }
    await click(p, "Créer un duel");
    const code = p.locator(".battleLobby code");
    await expect(code).toBeVisible();
    await q.getByLabel("Code", { exact: true }).fill(await code.innerText());
    await click(q, "Rejoindre");
    for (const page of [p, q])
      await expect(page.locator(".roundChip")).toContainText("Manche 1", {
        timeout: 20000,
      });
    const mix = await p.locator(".moveTrack").innerText();
    await expect(q.locator(".moveTrack")).toHaveText(mix);
    await solve(p);
    await solve(q);
    await p.locator(".roundChip").click();
    await click(p, "Manche suivante");
    for (const page of [p, q])
      await expect(page.locator(".roundChip")).toContainText("Manche 2");
    await expect(q.locator(".moveTrack")).not.toHaveText(mix);
    await expect(p.locator(".moveTrack")).toHaveText(
      await q.locator(".moveTrack").innerText(),
    );
    await p.locator(".roundChip").click();
    await click(p, "Quitter le duel");
    await expect(q.getByRole("alert")).toBeVisible({ timeout: 10000 });
  } finally {
    await q.close();
  }
});
