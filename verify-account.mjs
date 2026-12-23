import { chromium } from "@playwright/test";
import assert from "node:assert/strict";
const b = await chromium.launch({ channel: "chrome" });
const p = await b.newPage({
  viewport: { width: 390, height: 844 },
  hasTouch: true,
});
p.setDefaultTimeout(3500);
await p.goto("http://localhost:3188");
const d = p.locator("dialog");
const click = (name) => d.getByRole("button", { name, exact: true }).click();
async function snap(name) {
  await p.evaluate(() =>
    Promise.all([...document.images].map((i) => i.decode().catch(() => {}))),
  );
  await p.screenshot({ path: "test-results/" + name + ".png" });
}
await snap("welcome");
await click("Sign up");
await click("Back");
await click("Continue as guest");
await p.locator("nav").getByText("Maps").click();
await p.locator('.pin[title="Rally Point"]').click();
assert.equal(await d.getByLabel("Back").count(), 0);
await click("Close");
await p.reload();
await p.locator("nav").getByText("Maps").click();
await p.getByLabel("My profile").click();
await click("Sign in");
await snap("signin");
await click("Sign up");
await snap("signup");
await d.getByLabel("Display name").fill("Kai Player");
await p.setViewportSize({ width: 320, height: 390 });
await d.getByLabel("Email address").fill("player@example.com");
await snap("keyboard");
assert(await d.evaluate((el) => el.scrollWidth <= el.clientWidth));
assert(
  (await d.getByRole("button", { name: "Continue" }).boundingBox()).y < 350,
);
await click("Continue");
await d.getByLabel("Verification code").fill("000000");
await click("Sign up");
await d.getByRole("alert").waitFor();
await d.getByLabel("Verification code").fill("246810");
await click("Sign up");
await d.getByText("Kai Player", { exact: true }).waitFor();
await p.setViewportSize({ width: 390, height: 844 });
await click("Sign out");
await click("Sign up");
await click("Sign in");
await d.getByLabel("Email address").fill("test@example.com");
await click("Continue");
await d.getByLabel("Verification code").fill("246810");
await click("Sign in");
await p.getByLabel("My profile").click();
await click("Friends");
await d.locator(".friendEmpty").scrollIntoViewIfNeeded();
await snap("friendsArt");
await click("Find players");
await p.getByText("Courts", { exact: true }).first().click();
await p.getByPlaceholder("Search courts or cities").fill("zzzz");
await p.locator(".finderArt").waitFor();
await p.waitForTimeout(450);
await snap("courtFinderArt");
assert(
  !(await p.evaluate(() =>
    JSON.stringify(localStorage).includes("@example.com"),
  )),
);
await b.close();
