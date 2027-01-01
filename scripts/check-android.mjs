// Optional integration check. Run after building the supplied Android sources
// and starting Vite preview. Each device uses an isolated, temporary profile.
import { chromium, expect } from "@playwright/test";
import { pathToFileURL } from "node:url";
const site = process.env.URL || "http://localhost:4173/tracube/";
const phone =
  process.env.PHONE ||
  pathToFileURL("../Tracube-mobile/assets/index.html").href;
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH,
});
try {
  const web = await browser.newPage(),
    mobile = await browser.newPage({
      viewport: { width: 390, height: 844 },
      hasTouch: true,
      isMobile: true,
    });
  const peers = new Map();
  for (const page of [web, mobile]) {
    page.setDefaultTimeout(18000);
    // Only the signalling server is mocked by default. No mock for the data channel.
    if (!process.argv.includes("--live"))
      await page.routeWebSocket(/peerjs\.com/, (ws) => {
        const id = new URL(ws.url()).searchParams.get("id");
        peers.set(id, ws);
        ws.onMessage((input) => {
          const message = JSON.parse(input.toString());
          peers.get(message.dst)?.send(JSON.stringify({ ...message, src: id }));
        });
        ws.send(JSON.stringify({ type: "OPEN" }));
      });
  }
  await web.goto(site);
  await web.getByTitle("Saisie manuelle").click();
  await web.locator("input[name=seconds]").fill("12.34");
  await web.getByRole("button", { name: "Enregistrer", exact: true }).click();
  await web.getByTitle("Réglages").click();
  await mobile.goto(phone);
  const tab = (i) =>
    mobile
      .locator('[data-a="tab:' + i + '"]')
      .first()
      .click();
  const close = () => mobile.locator("dialog [data-a=close]").first().click();
  const read = () =>
    mobile.evaluate(() => JSON.parse(localStorage.vektor1).solves);
  await tab(4);
  await mobile.locator('[data-a="toggle:light"]').first().click();
  await mobile.waitForFunction(() => !!localStorage.vektor1);
  await mobile.evaluate(() => {
    const db = JSON.parse(localStorage.vektor1);
    db.solves.push({
      session: 0,
      event: 0,
      timeMs: 8457,
      date: 1700000000000,
      penalty: "none",
      scramble: "U R",
      verified: true,
      smartCube: true,
      moves: [
        { move: "R'", tMs: 0 },
        { move: "U'", tMs: 8457 },
      ],
    });
    localStorage.vektor1 = JSON.stringify(db);
  });
  await mobile.reload();
  await tab(4);
  for (let n = 0; n < 2; n++) {
    await mobile.locator("[data-a=pairWeb]").click();
    await web
      .getByRole("button", { name: "Synchroniser avec Android" })
      .click();
    const pin = await web.locator(".syncPhone strong").innerText();
    await mobile.getByLabel("Code Web").fill(pin);
    await mobile.locator("#webPair button").click();
    await web.locator(".syncPhone .primary").waitFor();
    const auth = await web.locator(".syncPhone strong").innerText();
    expect(auth).toMatch(/^\d{6}$/);
    await expect(mobile.locator("#webPair p")).toContainText(auth);
    await mobile.locator("#webPair button").click();
    expect(await read()).toHaveLength(n ? 2 : 1);
    await web.locator(".syncPhone .primary").click();
    await expect(mobile.locator("#webPair p")).toContainText(
      "terminée · " + (1 - n),
    );
    await expect(web.locator(".syncPhone [role=status]")).toContainText(
      "ici " + (1 - n),
    );
    await close();
  }
  const original = (await read())[0];
  expect(await read()).toHaveLength(2);
  expect(original.timeMs).toBe(8457);
  console.log("Both peers received one time, then zero duplicates.");
  await tab(1);
  await mobile.locator(".logEntry").first().click();
  await expect(mobile.locator("#edit input")).toHaveValue("8.457");
  await mobile.locator("#edit select").selectOption("+2");
  await mobile.locator("#edit button").click();
  await mobile.reload();
  const corrected = (await read())[0];
  expect(corrected).toMatchObject({ ...original, penalty: "+2" });
  const download = async (page, button) => {
    const d = page.waitForEvent("download");
    await button.click();
    return await (await d).path();
  };
  await tab(4);
  const returned = await download(mobile, mobile.locator("[data-a=export]"));
  await web.getByLabel("JSON", { exact: true }).setInputFiles(returned);
  await expect(web.locator(".toast[role=status]")).toContainText("importés · 1");
  const file = await download(
    web,
    web.getByRole("button", { name: "Exporter pour Android" }),
  );
  const picker = mobile.waitForEvent("filechooser");
  await mobile.locator("[data-a=import]").click();
  await (await picker).setFiles(file);
  await expect(mobile.locator("dialog")).toContainText("déjà à jour");
  await web.goto(site + "#progress/history");
  const list = web.locator(".screen .history button");
  await expect(list).toHaveCount(2);
  await expect(list.last()).toContainText("10.45");
  await list.last().click();
  await web.getByLabel("Curseur").fill("2");
  await expect(web.locator(".replay .row").first()).toContainText("8.45");
  console.log(
    "Android edited +2 without losing milliseconds or moves. Web replay and JSON round trip OK.",
  );
} finally {
  await browser.close();
}
