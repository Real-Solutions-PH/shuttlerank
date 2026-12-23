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
const pinStyle = () =>
  p
    .locator(".pin b:not(.full)")
    .first()
    .evaluate((el) => [
      getComputedStyle(el).backgroundColor,
      getComputedStyle(el).color,
      getComputedStyle(el.querySelector("i")).backgroundColor,
    ]);
const courtStyle = await pinStyle();
await click("Events");
await p.locator(".pin sub").first().waitFor();
assert.deepEqual(await pinStyle(), courtStyle);
await snap("eventPins");
await p.waitForTimeout(400);
const box = await grip.boundingBox();
await p.mouse.move(190, box.y + 20);
await p.mouse.down();
await p.mouse.move(190, 65, { steps: 16 });
await p.mouse.up();
await p.waitForTimeout(500);
await snap("full");
assert.ok((await grip.boundingBox()).y < 80);
assert.ok(await p.locator(".sessionRow").count());
await grip.click();
await click("Create");
await d.locator("[name=name]").fill("Saturday rally");
await d.locator("[name=time]").fill("2030-01-01T16:00");
await d.locator("form button.cta").click();
await snap("organizer");
await click("Matchmaking");
assert.ok(await d.getByText("Add match").isDisabled());
await click("Simulate player joins");
await d.locator(".roleLine select").first().selectOption("Admin");
await d.getByLabel("Courts in use").selectOption("2");
await d.getByLabel("Preview as").selectOption({ index: 2 });
assert.equal(await d.getByText("Add match").count(), 0);
await d.getByLabel("Preview as").selectOption({ index: 1 });
assert.equal(await d.locator(".roleLine select").count(), 0);
await click("Add match");
await snap("emptyMatch");
await click("Suggest teams");
await snap("matchEditor");
await click("Save match");
await click("Add match");
await click("Singles");
await d.getByLabel("Court", { exact: true }).selectOption("1");
await d.locator("form").getByText("Round 2").waitFor();
await d.getByLabel("Court", { exact: true }).selectOption("2");
await click("Suggest teams");
await click("Save match");
await d.evaluate((el) => (el.scrollTop = 0));
await snap("matchPlan");
const grips = d.locator(".dragGrip");
const start = await grips.first().boundingBox(),
  end = await grips.last().boundingBox();
await p.mouse.move(start.x + 18, start.y + 18);
await p.mouse.down();
await p.mouse.move(end.x + 18, end.y + 20, { steps: 10 });
await p.mouse.up();
await d.locator(".fixture").first().getByText("Court 2 · Singles").waitFor();

await d.getByLabel("Preview as").selectOption("-1");
await d
  .getByRole("button", { name: "Record game", exact: true })
  .first()
  .click();
await d.getByText("Court 2").waitFor();
await d.locator(".scoreEntry select").first().selectOption("21");
await d.locator(".scoreEntry select").last().selectOption("16");
await click("Start");
await p.waitForTimeout(1150);
await click("Pause");
assert.notEqual(await d.getByRole("timer").innerText(), "00:00:00");
assert(await d.evaluate((el) => el.scrollWidth <= el.clientWidth + 1));

await snap("scoreTimer");
await click("Past match");
await d.getByLabel("Started").fill("2025-08-15T18:30");
await d.getByLabel("Finished").fill("2025-08-15T18:15");
await click("Save casual game");
await d.getByRole("alert").waitFor();
await d.getByLabel("Finished").fill("2025-08-15T19:05");
await d.evaluate((el) => (el.scrollTop = 0));
await snap("pastGame");
await click("Save casual game");
await d.getByText(/00:35:00/).waitFor();
await d.locator(".fixture strong").filter({ hasText: "21–16" }).waitFor();
await p.reload();
await p.locator("nav").getByText("Maps").click();
await p.getByLabel("My profile").click();
await click("Saturday rally");
await click("Matchmaking");
assert.equal(await d.locator(".fixture").count(), 2);
await d
  .locator(".fixture")
  .first()
  .locator(".matchActions")
  .getByText("21–16")
  .waitFor();
assert.equal(
  await d
    .locator(".fixture")
    .first()
    .getByRole("button", { name: "Record game" })
    .count(),
  0,
);
p.on("dialog", (dialog) => dialog.accept());
await d.getByRole("button", { name: "Remove", exact: true }).first().click();
await d.getByRole("button", { name: "Remove", exact: true }).first().click();
await d.getByLabel("Schedule").selectOption("1");
await click("Add match");
await click("Singles");
await d.getByLabel("Player 2").selectOption("-1");
await d.getByLabel("Player 1").selectOption({ index: 2 });
await click("Save match");
await click("Add match");
assert.ok(
  await d.locator('[aria-label="Player 1"] option[value="-1"]').isDisabled(),
);
await click("Cancel");
await d.getByRole("button", { name: "Edit", exact: true }).first().click();
await d.getByLabel("Court", { exact: true }).selectOption("2");
await d.getByLabel("Minutes").fill("30");
await click("Save match");
await d.locator(".fixture").getByText("Court 2 · Singles").waitFor();
await d.evaluate((el) => (el.scrollTop = 0));
await snap("timed");
await d
  .getByRole("button", { name: "Record game", exact: true })
  .first()
  .click();
await d.getByText(/Casual singles/).waitFor();
await d.locator(".scoreEntry select").first().selectOption("21");
await d.locator(".scoreEntry select").last().selectOption("13");
await click("Save casual game");
await d.locator(".rallyStats li b").first().getByText("21–13").waitFor();
await p.waitForFunction(() =>
  JSON.parse(localStorage.events).some((e) =>
    e.plan?.matches?.some(
      (m) =>
        m.result === "13–21" && m.report.log.at(-1).score.join("–") === "13–21",
    ),
  ),
);
await b.close();
