import { chromium } from "@playwright/test";
import assert from "node:assert/strict";
const b = await chromium.launch({ channel: "chrome" });
const p = await b.newPage({ viewport: { width: 402, height: 874 } });
p.setDefaultTimeout(3000);
await p.goto("http://localhost:3188");
await p.getByRole("button", { name: "Continue as guest" }).click();
await p.locator("nav").getByText("Maps").click();
const d = p.locator("dialog");
const click = (s) => p.getByText(s, { exact: true }).first().click();
const snap = (s) => p.screenshot({ path: "test-results/" + s + ".png" });
const grip = p.locator(".grip");
await p.waitForFunction(() => localStorage.events);
await p.evaluate(() => {
  const events = JSON.parse(localStorage.events);
  events[2].plan = { admins: [-1], matches: [], timed: false };
  events.push({
    ...events[0],
    host: true,
    name: "Saturday doubles",
    attending: 1,
    start: events[0].start.replace("18:00", "17:00"),
  });
  localStorage.events = JSON.stringify(events);
  localStorage.actions = JSON.stringify(["joined:2", "Weekend Smashers"]);
});
await p.reload();
await p.locator("nav").getByText("Maps").click();
await click("Events");
await click("After-work doubles");
assert.equal(await d.getByText("Join event", { exact: true }).count(), 0);
await d.getByText("Rally Point, Makati").waitFor();
await snap("groupGate");
await click("Join group");
assert.equal(await d.locator('[data-role="Joined"]').count(), 0);
await click("Join event");
await d.locator('[data-role="Joined"]').waitFor();
await d.getByLabel("Close").click();
await grip.press("ArrowUp");
await p.waitForTimeout(500);
const rows = p.locator(".list .eventRole");
assert.deepEqual((await rows.allTextContents()).sort(), [
  "Admin",
  "Creator",
  "Joined",
]);
await snap("roles");
await click("Evening rally");
await d.locator('[data-role="Admin"]').waitFor();
await snap("admin");
await click("Leave event");
assert.equal(await d.locator(".eventRole").count(), 0);
await d.getByLabel("Close").click();
await p.setViewportSize({ width: 320, height: 740 });
assert.ok(
  await p.locator(".list").evaluate((el) => el.scrollWidth <= el.clientWidth),
);
await b.close();
