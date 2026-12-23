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
// G-X-102 applies on the second step of both account flows.
const code = d.getByRole("textbox", { name: "Verification code" });
const cells = d.locator(".codeBoxes > span");
async function checkCodeEntry(action) {
  await code.waitFor();
  assert.equal(await d.getByRole("textbox").count(), 1);
  assert.equal(await code.getAttribute("inputmode"), "numeric");
  assert.equal(await code.getAttribute("autocomplete"), "one-time-code");
  assert.equal(await code.inputValue(), "");
  assert(await code.evaluate((el) => document.activeElement === el));
  const submit = d.getByRole("button", { name: action, exact: true });
  assert(await submit.isDisabled());
  const boxes = await cells.evaluateAll((nodes) =>
    nodes.map((el) => {
      const { x, y, width, height } = el.getBoundingClientRect();
      const style = getComputedStyle(el);
      return {
        x,
        y,
        width,
        height,
        visible:
          style.visibility === "visible" &&
          +style.opacity > 0 &&
          parseFloat(style.borderWidth) > 0,
      };
    }),
  );
  assert.equal(boxes.length, 6);
  boxes.forEach(({ x, y, width, height, visible }, i) => {
    assert(visible && width >= 38 && height >= 44);
    assert.equal(y, boxes[0].y);
    assert(x >= 0 && x + width <= p.viewportSize().width);
    if (i > 0) assert(x > boxes[i - 1].x + boxes[i - 1].width);
  });
  const button = await submit.boundingBox();
  assert(
    button.y >= boxes[0].y + boxes[0].height &&
      button.y + button.height <= p.viewportSize().height,
  );
  await code.pressSequentially("0a3-5");
  assert.equal(await code.inputValue(), "035");
  assert.deepEqual(await cells.allTextContents(), ["0", "3", "5", "", "", ""]);
  assert.equal(await cells.nth(3).getAttribute("data-active"), "true");
  assert(await submit.isDisabled());
  await code.press("Backspace");
  assert.equal(await code.inputValue(), "03");
}
async function pasteCode(text) {
  await code.evaluate((el, t) => {
    const data = new DataTransfer();
    data.setData("text/plain", t);
    el.dispatchEvent(
      new ClipboardEvent("paste", {
        clipboardData: data,
        bubbles: true,
        cancelable: true,
      }),
    );
  }, text);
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
await checkCodeEntry("Sign up");
await snap("verifySignupSmall");
await p.setViewportSize({ width: 390, height: 844 });
await d.locator(".authProgress").waitFor();
await pasteCode("000 000");
assert.equal(await code.inputValue(), "000000");
await snap("verifySignup");
await click("Sign up");
await d.getByRole("alert").waitFor();
assert.equal(await code.getAttribute("aria-invalid"), "true");
assert(
  await cells
    .first()
    .evaluate((el) => getComputedStyle(el).boxShadow === "none"),
);
await snap("verifyError");
await pasteCode("246-810");
assert.equal(await code.inputValue(), "246810");
assert.equal(await d.getByRole("alert").count(), 0);
await click("Sign up");
await d.getByText("Kai Player", { exact: true }).waitFor();
await p.setViewportSize({ width: 390, height: 844 });
await click("Sign out");
await click("Sign up");
await click("Sign in");
await d.getByLabel("Email address").fill("test@example.com");
await click("Continue");
await checkCodeEntry("Sign in");
await click("Change email");
await click("Continue");
assert.equal(await code.inputValue(), "");
await snap("verifySigninEmpty");
await code.pressSequentially("246");
await snap("verifySignin");
await code.fill("246010");
assert.deepEqual(await cells.allTextContents(), ["2", "4", "6", "0", "1", "0"]);
const fourth = await cells.nth(3).boundingBox();
await p.touchscreen.tap(
  fourth.x + fourth.width / 2,
  fourth.y + fourth.height / 2,
);
await p.keyboard.type("8");
assert.equal(await code.inputValue(), "246810");
await snap("verifyReady");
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
