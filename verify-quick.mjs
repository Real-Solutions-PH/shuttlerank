import { chromium } from "@playwright/test";
const browser = await chromium.launch({ channel: "chrome" });
const p = await browser.newPage({ viewport: { width: 390, height: 844 } });
p.setDefaultTimeout(4000);
p.on("pageerror", console.error);
await p.goto("http://localhost:3188");
await p.getByRole("button", { name: "Continue as guest" }).click();
await p.locator("nav").getByText("Maps").click();
const d = p.locator("dialog");
const click = (s) => d.getByText(s, { exact: true }).first().click();
const snap = (name) => p.screenshot({ path: "test-results/" + name + ".png" });
await p.getByText("Players", { exact: true }).first().click();
await p.getByText("Ana Reyes", { exact: true }).first().click();
await click("Plan a game");
await p.waitForTimeout(300);
await snap("quick");
await d.locator("button.cta").click();
await d.getByText(/Invitation ready for Ana/).waitFor();
await p.reload();
await p.locator("nav").getByText("Maps").click();
await p.setViewportSize({ width: 320, height: 568 });
await p.getByRole("button", { name: "Create event", exact: true }).click();
await d.locator(".slotList button").nth(1).click();
await snap("quick-small");
await d.locator("summary").click();
await d.locator("[name=fee]").fill("250");
await d.locator("[name=capacity]").fill("6");
await d.locator("summary").click();
await d.getByText(/₱250 each · 6 players/).waitFor();
await d.locator("button.cta").click();
await d
  .getByText(/5 spots left/)
  .first()
  .waitFor();
await browser.close();
