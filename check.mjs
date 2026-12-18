import { chromium } from "@playwright/test";
const b = await chromium.launch({ channel: "chrome" });
const p = await b.newPage();
p.setDefaultTimeout(3000);
p.on("pageerror", console.error);
await p.goto("http://localhost:3188");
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
  "Events & groups",
  "After-work doubles",
  "Join event",
  "Check in & view queue",
  "Record game",
])
  await p.getByText(s, { exact: true }).first().click();
await p.locator("form input").first().fill("21");
await p.locator("form input").last().fill("16");
await p.locator("form input").last().fill("20");
await p.getByText("Submit for confirmation").click();
await p.getByRole("alert").waitFor();
await p.locator("form input").last().fill("16");
await p.getByText("Submit for confirmation").click();
await p.getByText("Balanced", { exact: true }).click();
await p.getByText(/Feedback saved/).waitFor();
await p.getByText("My progress").click();
await p.getByText("Confirm score").click();
await p.getByText("1,527 doubles").waitFor();
await p.keyboard.press("Escape");
await p.getByText("Players", { exact: true }).click();
await p.getByText("Ana Reyes").first().click();
await p.getByText("Connect", { exact: true }).click();
await p.getByText("Plan a game").click();
await p.locator("[name=name]").fill("Sunday rally");
await p.locator("[name=time]").fill("2030-01-01T16:00");
await p.locator("form button").click();
await p.getByText("Sunday rally").first().waitFor();
await p.reload();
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
for (const s of ["Join event", "Check in & view queue", "Record game"])
  await p.getByText(s, { exact: true }).click();
await p.locator("form input").first().fill("21");
await p.locator("form input").last().fill("10");
await p.getByText("Save casual game").click();
await p.getByText(/Plan another game with/).click();
if ((await p.locator("select[name=friend]").inputValue()) === "")
  throw Error("Missing partner");
await b.close();
