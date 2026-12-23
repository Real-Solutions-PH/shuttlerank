import { chromium } from "@playwright/test";
const browser = await chromium.launch({ channel: "chrome" });
const p = await browser.newPage({ viewport: { width: 390, height: 844 } });
p.setDefaultTimeout(4000);
p.on("pageerror", console.error);
await p.goto("http://localhost:3188");
await p.getByRole("button", { name: "Continue as guest" }).click();
import assert from "node:assert/strict";
const nav = (name) => p.locator("nav").getByText(name, { exact: true }).click();
const shot = (name) => p.screenshot({ path: "test-results/" + name + ".png" });
const d = p.locator("dialog");
assert.equal(await p.locator("nav .active").innerText(), "Profile");
await shot("profileTab");
await p.getByRole("button", { name: "View full profile" }).click();
await d.getByText("Jamie Reyes", { exact: true }).waitFor();
await shot("fullProfile");
await p.keyboard.press("Escape");
await p.getByRole("button", { name: "Find a game" }).click();
await d.locator(".sessionRow").first().waitFor();
await d.getByText("Beginner", { exact: true }).click();
const heading = await d.locator(".finderSummary h3").boundingBox();
assert.ok(heading.width > 145 && heading.height < 54);
await d.getByText("Reset filters").click();
assert.equal(
  await d.getByText("Any level").getAttribute("aria-pressed"),
  "true",
);
await p.keyboard.press("Escape");
await p.getByRole("button", { name: "Play a duel" }).click();
const search = p.getByLabel("Find an opponent");
await search.fill("Taguig");
await p.locator(".opponentList").getByText("Ben Santos").click();
assert.equal(
  await p.getByLabel("Opponent", { exact: true }).inputValue(),
  "Ben Santos",
);
await search.fill("no-result");
await p.getByText(/No players found/).waitFor();
await p.getByLabel("Clear search").click();
await p.getByRole("combobox", { name: "Opponent" }).selectOption({ index: 1 });
assert.equal(
  await p.locator(".opponentList [aria-pressed=true] strong").innerText(),
  "Ana Reyes",
);
await shot("duel");
await p.getByText("Start duel").click();
const server = d.locator(".servingPlayer");
assert.equal(await server.innerText(), "You");
await d.getByLabel("Point for You").click();
assert.match(await d.locator(".service button").innerText(), /Left/);

await d.getByLabel("Fault by Ana Reyes").click();
await d.getByLabel("Fault by You").click();
assert.equal(await server.innerText(), "Ana Reyes");
await shot("serveSingles");
await d.evaluate((el) => (el.scrollTop = el.scrollHeight));
const header = await d.locator(".top").boundingBox();
const dock = await d.locator(".scoreDock").boundingBox();
assert.ok(Math.abs(dock.y - header.y - header.height) < 2);
await shot("scoringHistory");
await d.evaluate((el) => (el.scrollTop = 0));
await d.getByText("Undo").click();
assert.equal(await server.innerText(), "You");
assert.match(await d.locator(".service button").innerText(), /Right/);
assert.deepEqual(await d.locator("tbody td").allTextContents(), [
  "You",
  "1",
  "0",
  "Ana Reyes",
  "0",
  "1",
]);
assert.equal(await d.locator(".scoreEntry select").first().inputValue(), "2");
await shot("rallies");
await d.locator(".scoreEntry select").first().selectOption("21");
assert.equal(await server.count(), 0);
await d.getByLabel("Winner").waitFor();
await shot("finalScore");
assert.equal(await d.locator(".rallyActions").count(), 0);
await d.getByText("Undo").click();
assert.equal(await server.innerText(), "You");
const [a, b] = await d.locator(".scoreEntry select").all();
await a.selectOption("20");
await d.getByText("Game point", { exact: true }).waitFor();
await b.selectOption("20");
await d.getByText("Deuce", { exact: true }).waitFor();
await a.selectOption("29");
await b.selectOption("29");
await d.getByText("Decider", { exact: true }).waitFor();
await d.getByLabel("Point for You").click();
await d.getByText("Final", { exact: true }).waitFor();
await d.getByText("Undo").click();
await d.getByText("Decider", { exact: true }).waitFor();
await a.selectOption("21");
await b.selectOption("0");
await d.getByText("Save duel").click();
await p.reload();
await p.getByText(/Duel vs Ana/).click();
await p.locator(".tabBody").getByText("Fault · Ana Reyes").waitFor();
await nav("Duel");
await p.getByRole("combobox", { name: "Opponent" }).selectOption({ index: 1 });
await p
  .getByRole("combobox", { name: "Location (optional)" })
  .selectOption({ index: 1 });
await p.getByText("Start duel").click();
await d.getByText(/Rally Point/).waitFor();
await d.locator(".service button").click();
await d.locator(".service select").selectOption("Ana Reyes");
await d.getByLabel("Fault by Ana Reyes").click();
assert.equal(await server.innerText(), "You");
await p.keyboard.press("Escape");
await nav("Clubs");
await p.locator(".clubEntry").first().getByText("After-work doubles").waitFor();
await shot("clubs");
await browser.close();
