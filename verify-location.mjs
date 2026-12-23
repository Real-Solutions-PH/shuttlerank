import { chromium } from "@playwright/test";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome" });
const p = await browser.newPage({
  viewport: { width: 402, height: 874 },
  hasTouch: true,
  geolocation: { latitude: 14.588, longitude: 121.035, accuracy: 130 },
  permissions: ["geolocation"],
});
p.setDefaultTimeout(4000);
await p.goto("http://localhost:3188");
await p.getByRole("button", { name: "Continue as guest" }).click();
await p.locator("nav").getByText("Maps").click();
const btn = p.getByLabel("Center on my location");
const dot = p.locator(".positionDot");
const map = p.locator("#map");
const centered = async () => {
  await dot.waitFor();
  const a = await map.boundingBox(),
    b = await dot.boundingBox();
  return (
    Math.abs(a.x + a.width / 2 - b.x - 10) < 3 &&
    Math.abs(a.y + a.height / 2 - b.y - 10) < 3
  );
};
assert.equal(await dot.count(), 0);
await btn.tap();
assert(await centered());
await map.tap({ position: { x: 25, y: 50 } });
await p.waitForTimeout(900);
await btn.tap();
await p.waitForTimeout(500);
assert(await centered());
await p.screenshot({ path: "test-results/location.png" });
await p
  .context()
  .setGeolocation({ latitude: 14.589, longitude: 121.036, accuracy: 60 });
await p.waitForTimeout(300);
assert(!(await centered()));
await btn.tap();
await p.waitForTimeout(300);
assert(await centered());
await p.context().clearPermissions();
await p.reload();
await p.locator("nav").getByText("Maps").click();
await btn.tap();
await p.getByText(/Allow location access/).waitFor();
assert.equal(await dot.count(), 0);
await browser.close();
