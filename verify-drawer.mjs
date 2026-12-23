import { chromium } from "@playwright/test";
import assert from "node:assert/strict";
const b = await chromium.launch({ channel: "chrome" });
const p = await b.newPage({
  viewport: { width: 402, height: 874 },
  hasTouch: true,
});
p.setDefaultTimeout(4000);
p.on("pageerror", console.error);
await p.goto("http://localhost:3188");
await p.getByRole("button", { name: "Continue as guest" }).click();
await p.locator("nav").getByText("Maps").click();
const grip = p.locator(".grip");
const map = p.locator("#map");
const h = async () => (await map.boundingBox()).height;
const start = await h();
await grip.tap();
await p.waitForTimeout(550);
assert.ok((await h()) > start + 180);
await p
  .locator(".geoLabel")
  .first()
  .waitFor({ state: "attached", timeout: 25000 });
await p.waitForTimeout(700);
await p.screenshot({ path: "test-results/minimized.png" });
await p.getByText("Events", { exact: true }).click();
await p.waitForTimeout(500);
assert.equal(await h(), start);
await p.screenshot({ path: "test-results/events.png" });
await p.getByText("Clubs", { exact: true }).click();
await p.getByText("Makati Rally Club", { exact: true }).click();
await p.getByText("Join group", { exact: true }).click();
await p.getByLabel("Close", { exact: true }).click();
await p.getByText("Events", { exact: true }).click();
await p.getByText("Find my game", { exact: true }).click();
await p.getByText("Session level", { exact: true }).waitFor();
await p.getByLabel("Close", { exact: true }).click();
for (const y of [160, -160]) {
  const box = await grip.boundingBox();
  await p.mouse.move(185, box.y + 20);
  await p.mouse.down();
  await p.mouse.move(185, box.y + 20 + y, { steps: 8 });
  await p.mouse.up();
  await p.waitForTimeout(500);
  assert.equal(await grip.getAttribute("aria-expanded"), String(y < 0));
}
for (const width of [320, 375, 402, 430]) {
  await p.setViewportSize({ width, height: 844 });
  const icon = await p.locator(".row em").first().boundingBox();
  assert.equal(icon.width, 44);
}
await p.setViewportSize({ width: 402, height: 874 });
await p.waitForTimeout(400);
for (const gesture of [
  async () => map.tap({ position: { x: 20, y: 20 } }),
  async () => p.locator(".leaflet-control-zoom-in").click(),
  async () => {
    await p.mouse.move(20, 120);
    await p.mouse.down();
    await p.mouse.move(130, 160, { steps: 10 });
    await p.mouse.up();
  },
  async () => p.getByLabel("Center Metro Manila").click(),
]) {
  await gesture();
  await p.waitForTimeout(550);
  assert.equal(await grip.getAttribute("aria-expanded"), "false");
  await grip.tap();
  await p.waitForTimeout(450);
}
await p.setViewportSize({ width: 320, height: 568 });
const results = p.locator("#results");
for (const section of ["Maps", "Events", "Clubs", "Maps"]) {
  await p.locator("nav").getByText(section, { exact: true }).click();
  assert.equal(await results.evaluate((el) => el.scrollTop), 0);
  const handle = await grip.locator("span").boundingBox();
  const find = await p.locator(".findAction").boundingBox();
  assert.ok(handle.x >= find.x + find.width + 4);
  await results.evaluate((el) => (el.scrollTop = 100));
  assert.ok((await results.evaluate((el) => el.scrollTop)) > 0);
}
await b.close();
