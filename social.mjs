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
await p.locator('.pin[title="Rally Point"]').click();
await p.waitForTimeout(500);
await snap("court");
await d.locator(".hourReadout").getByText("0.33 events").waitFor();
if (await d.locator(".traffic select").count())
  throw Error("Date picker still present");
await d.locator(".traffic").scrollIntoViewIfNeeded();
await snap("averageDemand");
await d.locator(".scoreLink").click();
await snap("reviews");
await click("Write a review");
await d.getByLabel("4 stars").click();
await d.locator("textarea").fill("Clean floors");
await click("Save review");
await d.getByText("Clean floors").waitFor();
await d.getByText("Court leaderboard").evaluate((el) => el.scrollIntoView());
await snap("rank");
if (
  !(await d
    .locator(".board")
    .evaluate(
      (el) =>
        getComputedStyle(el).boxShadow === "none" &&
        parseFloat(getComputedStyle(el).paddingTop) >= 20 &&
        el.scrollWidth <= el.clientWidth + 1,
    ))
)
  throw Error("Leaderboard layout");
await d.locator(".myStanding").click();
await d.locator(".identity").getByText("Jamie Reyes").waitFor();
await d.getByLabel("Back").click();
const scroll = await d.evaluate((el) => el.scrollTop);
await d.locator("button.standing").first().click();
await click("Help");
await d.getByText("Doubles ratings").waitFor();
await d.getByLabel("Back").click();
await snap("profile");
await click("Hotspots");
await snap("hotspots");
await d.locator(".row").first().click();
await d.getByLabel("Back").click();
await click("Friends");
await d.getByLabel("Back").click();

if (Math.abs((await d.evaluate((el) => el.scrollTop)) - scroll) > 4)
  throw Error("Court scroll position lost");
await click("After-work doubles");
await d.getByText(/^People/).click();
await click("Ana Reyes");
await d.getByLabel("Back").click();
await d.getByText("Ana Reyes", { exact: true }).waitFor();
await click("Chat");
await d.locator("textarea").fill("Meet at the entrance?");
await d.locator("input[type=file]").setInputFiles("test-results/court.png");
await d.getByText("Remove photo").waitFor();
await d.getByLabel("Send message").click();
const threadHeight = () =>
  d.locator(".thread").evaluate((el) => el.scrollHeight);
const before = await threadHeight();
await d.getByLabel("React", { exact: true }).last().click();
await d.locator(".reactions").waitFor();
if ((await threadHeight()) !== before)
  throw Error("Reaction picker shifted chat");
await d.locator(".reactions").getByText("🏸").click();
await d.locator(".reactions").waitFor({ state: "hidden" });
await d.locator(".tools").getByText("🏸").waitFor();
await snap("thread");
await d.getByLabel("Back").click();
await d.locator(".row").nth(1).click();
await click("Chat");
if (await d.getByText("Meet at the entrance?").count())
  throw Error("Cross-event comment");
await p.reload();
await p.locator("nav").getByText("Maps").click();
await p.getByText("Rally Point", { exact: true }).first().click();
await click("After-work doubles");
await click("Chat");
await d.getByText("Meet at the entrance?").waitFor();
await d.locator(".posted").waitFor();
p.once("dialog", (dialog) => dialog.accept());
await d.getByLabel("Delete message").click();
await browser.close();
