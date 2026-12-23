import assert from "node:assert/strict";
import { chromium } from "@playwright/test";
const b = await chromium.launch({ channel: "chrome" });
const p = await b.newPage();
p.setDefaultTimeout(3000);
p.on("pageerror", console.error);
await p.goto("http://localhost:3188");
await p.getByRole("button", { name: "Continue as guest" }).click();
await p.locator("nav").getByText("Maps").click();
for (const [width, height] of [
  [1350, 850],
  [820, 1024],
  [390, 844],
]) {
  await p.setViewportSize({ width, height });
  await p.waitForTimeout(1300);
  console.log(
    width,
    await p.locator(".row").count(),
    await p.locator(".leaflet-tile-loaded").count(),
  );
  await p.screenshot({ path: "test-results/" + width + ".png" });
}
for (const s of [
  "Events",
  "After-work doubles",
  "Join group",
  "Join event",
  "Check in & view queue",
  "Record game",
])
  await p.getByText(s, { exact: true }).first().click();
const scoreRows = p.locator("dialog tbody tr");
if ((await scoreRows.count()) !== 4) throw Error("Missing doubles players");
const service = p.locator(".service button");
async function expectServe(name, court) {
  assert.equal(await p.locator(".servingPlayer").innerText(), name);
  assert.ok((await service.innerText()).includes(court));
}
const rally = (index, kind) =>
  p.locator(".rallyActions").nth(index).getByText(kind).click();
const undo = () => p.getByRole("button", { name: "Undo", exact: true }).click();
await expectServe("You", "Right");
await rally(1, "Point");
await expectServe("You", "Left");
await p.locator(".rallyActions").nth(3).getByText("Fault").click();
if (
  (await scoreRows.nth(1).locator("td").nth(1).innerText()) !== "1" ||
  (await scoreRows.nth(3).locator("td").nth(2).innerText()) !== "1"
)
  throw Error("Incorrect rally attribution");
await expectServe("You", "Right");
await p.screenshot({ path: "test-results/doublesBoard.png" });
// Full change-of-service cycle after the serving pair won two rallies.
await rally(2, "Point");
await expectServe("Carlo", "Left");
await rally(3, "Fault");
await expectServe("Ana", "Left");
await p.screenshot({ path: "test-results/serveDoubles.png" });
await rally(3, "Point");
await expectServe("Ben", "Right");
await rally(0, "Point");
await expectServe("You", "Right");
for (let i = 0; i < 4; i++) await undo();
await expectServe("You", "Right");
await p.setViewportSize({ width: 320, height: 568 });
await service.click();
assert.ok(
  await p.locator("dialog").evaluate((el) => el.scrollWidth <= el.clientWidth),
);
await p.screenshot({ path: "test-results/servePicker.png" });
await p.setViewportSize({ width: 390, height: 844 });
await p.locator(".service select").first().selectOption("Ana");
await p.locator(".service select").last().selectOption("Carlo");
await service.click();
await rally(1, "Fault");
await expectServe("Ben", "Left");
await undo();
await expectServe("Ana", "Right");
await p.locator(".scoreEntry select").first().selectOption("5");
await expectServe("Ana", "Left");
await undo();
await expectServe("Ana", "Right");

await p.locator(".scoreEntry select").first().selectOption("21");
await p.locator(".scoreEntry select").last().selectOption("16");
await p.locator(".scoreEntry select").last().selectOption("20");
await p.getByText("Submit for confirmation").click();
await p.getByRole("alert").waitFor();
await p.locator(".scoreEntry select").last().selectOption("16");
await p.getByText("Submit for confirmation").click();
await p.getByText("Balanced", { exact: true }).click();
await p.getByText(/Feedback saved/).waitFor();
await p.getByText("My progress").click();
await p.locator(".awards summary").click();
await p.locator(".milestone").getByText("7 / 10", { exact: true }).waitFor();
await p.locator(".stats").getByText("57.1%").waitFor();
await p.getByText("Confirm score").click();
await p.locator(".stats").getByText("62.5%").waitFor();
await p.locator(".milestone").getByText("8 / 10", { exact: true }).waitFor();
await p.locator(".stats").getByText("1,527").waitFor();
await p.keyboard.press("Escape");
await p.locator("nav").getByText("Maps").click();
await p.getByText("Players", { exact: true }).click();
await p.getByText("Ana Reyes").first().click();
await p.getByText("Connect", { exact: true }).click();
const connected = p.getByRole("button", { name: "Connected", exact: true });
await p.screenshot({ path: "test-results/connected.png" });
await connected.click();
await p.getByText("Remove connection").waitFor();
await p.screenshot({ path: "test-results/connectionMenu.png" });
await p.keyboard.press("Escape");
await connected.click();
await p.getByText("Remove connection").click();
await p.getByText("Connect", { exact: true }).click();
await p.getByText("Plan a game").click();
await p.locator("[name=time]").fill("2030-01-01T16:00");
for (const width of [320, 402]) {
  await p.setViewportSize({ width, height: 844 });
  const widths = await p
    .locator("[name=name],[name=time]")
    .evaluateAll((els) => els.map((e) => e.offsetWidth));
  await p.locator(".eventTime").evaluate((el) => {
    const css = getComputedStyle(el);
    if (
      Math.abs(
        parseFloat(css.paddingTop) * 2 +
          parseFloat(css.lineHeight) -
          el.clientHeight,
      ) > 1
    )
      throw Error("Start time alignment");
  });
  await p.screenshot({ path: "test-results/start-time-" + width + ".png" });
  if (widths.length !== 2 || widths[0] !== widths[1])
    throw Error("Event field overflow");
}
await p.locator("[name=name]").fill("Sunday rally");
await p.locator("form button.cta").click();
await p.getByText("Sunday rally").first().waitFor();
await p.reload();
await p.locator("nav").getByText("Maps").click();
await p.getByLabel("Search", { exact: true }).fill("San Juan");
await p.getByText("Net Play", { exact: true }).waitFor();
await p.getByLabel("Clear", { exact: true }).click();
await p.getByLabel("Center Metro Manila").click();
await p.waitForTimeout(500);
await p.getByText("Find my game").click();
await p.getByRole("button", { name: "Beginner", exact: true }).click();
await p.getByRole("button", { name: "Casual", exact: true }).click();
await p.getByLabel("Max fee per player").selectOption("250");
const rows = await p.locator("dialog .row").allTextContents();
if (
  !rows.length ||
  rows.some(
    (r) =>
      !r.includes("Beginner · Casual") ||
      !r.includes("Solo welcome") ||
      !r.includes("₱250 each"),
  )
)
  throw Error("Finder returned a non-matching game");
await p.screenshot({ path: "test-results/finder.png" });
await p.getByText("Beginner social", { exact: true }).click();
await p.screenshot({ path: "test-results/solo.png" });
for (const s of [
  "Join group",
  "Join event",
  "Check in & view queue",
  "Record game",
])
  await p.getByText(s, { exact: true }).click();
await p.locator(".scoreEntry select").first().selectOption("21");
await p.locator(".scoreEntry select").last().selectOption("10");
await p.getByText("Save casual game").click();
await p.getByText(/Plan another game with/).click();
if ((await p.locator("select[name=friend]").inputValue()) === "")
  throw Error("Missing partner");
await b.close();
