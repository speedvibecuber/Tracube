import { test, expect } from "@playwright/test";
import type { CloudRow } from "../src/account";

// A private in-memory account. No real identifiers or network access in CI.
test.use({ serviceWorkers: "block" });
test("account import is opt-in, syncs only changes and leaves guest history private", async ({
  page,
}) => {
  const owner = "00000000-0000-4000-8000-000000000001";
  const cloud = new Map<string, CloudRow>();
  let writes = 0;
  await page.route("https://*.supabase.co/**", async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    const respond = (json: unknown) =>
      route.fulfill({
        json,
        headers: {
          "access-control-allow-origin": "*",
          "access-control-allow-headers": "*",
          "access-control-allow-methods": "POST, GET, OPTIONS",
        },
      });
    if (request.method() === "OPTIONS") return respond({});
    if (url.pathname === "/auth/v1/token")
      return respond({
        user: { id: owner },
        access_token: "test-only",
        refresh_token: "fixture",
        expires_in: 3600,
      });
    if (url.pathname === "/auth/v1/logout") return respond({});
    expect(url.pathname).toBe("/rest/v1/tracube_solves");
    expect(request.headers().authorization).toBe("Bearer test-only");
    if (request.method() === "POST") {
      for (const row of request.postDataJSON()) {
        expect(row.owner).toBe(owner);
        cloud.set(row.id, row);
        writes++;
      }
      return respond([]);
    }
    if (url.searchParams.has("id"))
      return respond(
        [...cloud.values()].filter((r) =>
          url.searchParams.get("id")!.includes(r.id),
        ),
      );
    return respond(
      [...cloud.values()].map(({ id, edited }) => ({ id, edited })),
    );
  });
  await page.goto("./#settings");
  const backup = {
    version: 1,
    sessions: ["Club"],
    solves: [
      {
        session: 0,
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
    ],
  };
  await page
    .getByLabel("JSON", { exact: true })
    .setInputFiles({
      name: "club.json",
      mimeType: "application/json",
      buffer: Buffer.from(JSON.stringify(backup)),
    });
  await expect(page.getByRole("status")).toContainText("importés · 1");
  const profile = page.locator("header button.profile");
  await profile.click();
  const pane = page.locator(".accountPanel");
  const best = page.locator(".statCard dd").first();
  await expect(best).toHaveText("8.45");
  await pane.locator("input[autocomplete=username]").fill("tester");
  await pane.locator("[name=password]").fill("privateTestPass");
  await pane.locator("form button").click();
  await expect(pane.locator("h3")).toContainText("@tester");
  await expect(best).toHaveText("—");
  expect(cloud.size).toBe(0);
  await pane.getByRole("button", { name: /Importer les temps/ }).click();
  await expect(pane.getByRole("status")).toContainText("Synchronisé");
  await expect(best).toHaveText("8.45");
  expect(cloud.size).toBe(1);
  const [entry] = cloud.values();
  expect(entry.payload.solve).toMatchObject({
    timeMs: 8450,
    moves: backup.solves[0].moves,
  });
  expect(entry.payload.session).toBe("Club");
  const sync = pane.getByRole("button", { name: "Synchroniser", exact: true });
  await sync.click();
  await expect(pane.getByRole("status")).toContainText("Synchronisé");
  expect(writes).toBe(1);
  const edited = Date.now();
  cloud.set("w-card", {
    id: "w-card",
    edited,
    payload: { card: { name: "Éclipse", fields: ["aox", "mean"], n: 33 } },
  });
  cloud.set(entry.id, { id: entry.id, edited, payload: { removed: true } });
  await sync.click();
  await expect(page.locator(".statCard dt")).toHaveText(["Ao33", "Moyenne"]);
  await expect(page.locator(".statCard dd")).toHaveText(["—", "—"]);
  await pane.getByRole("button", { name: "Déconnexion" }).click();
  await expect(pane.locator("form")).toBeVisible();
  await expect(best).toHaveText("8.45");
  await expect(page.locator(".statCard dt")).toHaveCount(4);
});
