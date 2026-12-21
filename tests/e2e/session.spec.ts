import { expect, test, type Page } from "@playwright/test";
import { checkSpacing } from "../layout/spacing";
import { captureAudio } from "./audio";
import { mockLock } from "./wake-lock";

function button(page: Page, name: string) {
  return page.getByRole("button", { name, exact: true });
}

async function open(page: Page) {
  await page.goto("/");
  await page.waitForFunction(() => "__vue_app__" in (document.querySelector("#__nuxt") ?? {}));
}

test("native screen wake lock can start, extend and stop", async ({ page, browserName, context }) => {
  // The Chromium headless shell prompts for this permission by default.
  if (browserName === "chromium") await context.grantPermissions(["screen-wake-lock"]);
  await open(page);
  await expect(page.getByRole("timer")).toHaveText("30:00");
  await button(page, "15 min").click();
  await button(page, "Start session").click();
  await expect(page.getByRole("heading")).toHaveText("Screen awake");
  await button(page, "Add 5 minutes").click();
  await expect(page.getByRole("timer")).toHaveText(/20:00|19:5\d/);
  await button(page, "Stop session").click();
  await expect(page.getByRole("timer")).toHaveText("15:00");
});

test("custom length is validated and the deadline releases the screen", async ({ page }) => {
  const lock = await mockLock(page);
  await page.clock.install();
  await open(page);
  await button(page, "Custom").click();
  await page.getByLabel("Hours").fill("24");
  await expect(button(page, "Set duration")).toBeDisabled();
  await page.getByLabel("Hours").fill("0");
  await page.getByLabel("Minutes").fill("0");
  await expect(button(page, "Set duration")).toBeDisabled();
  await page.getByLabel("Minutes").fill("1");
  await button(page, "Set duration").click();
  await expect(page.getByRole("timer")).toHaveText("01:00");
  await button(page, "Start session").click();
  await page.clock.fastForward(61000);
  await expect(page.getByText(/Time’s up/)).toBeVisible();
  expect(await lock.events()).toEqual(["screen", "release"]);
});

test("switching tabs reacquires the lock without resetting the deadline", async ({ page }) => {
  const lock = await mockLock(page);
  await page.clock.install();
  await open(page);
  await button(page, "Start session").click();
  await lock.setHidden(true);
  await page.clock.fastForward(900000);
  await lock.setHidden(false);
  await expect(page.getByRole("timer")).toHaveText(/15:00|14:5\d/);
  expect(await lock.events()).toEqual(["screen", "release", "screen"]);
  await lock.setHidden(true);
  await page.clock.fastForward(910000);
  await lock.setHidden(false);
  await expect(page.getByText(/Time’s up/)).toBeVisible();
  expect(await lock.events()).toEqual(["screen", "release", "screen", "release"]);
});

test("a canceled request cannot leave a lock behind", async ({ page }) => {
  const lock = await mockLock(page, { deferred: true });
  await open(page);
  await button(page, "Start session").click();
  await button(page, "Cancel").click();
  await lock.grant();
  expect(await lock.events()).toEqual(["screen", "release"]);
  await expect(button(page, "Start session")).toBeVisible();
});

test("open-ended sessions count up and expose unexpected releases", async ({ page }) => {
  const lock = await mockLock(page);
  await page.clock.install();
  await open(page);
  await button(page, "Until stopped").click();
  await button(page, "Start session").click();
  await page.clock.fastForward(65000);
  await expect(page.getByRole("timer")).toHaveText(/01:0[56]/);
  await lock.interrupt();
  await expect(page.getByText(/Wake lock lost/)).toBeVisible();
  await button(page, "Retry wake lock").click();
  await expect(page.getByRole("heading")).toHaveText("Screen awake");
  await button(page, "Stop session").click();
  expect(await lock.events()).toEqual(["screen", "release", "screen", "release"]);
});

test("an unavailable API prevents a session from starting", async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(navigator, "wakeLock", { value: undefined }));
  await open(page);
  await expect(button(page, "Start session")).toBeDisabled();
  await expect(page.getByText(/doesn’t support screen wake locks/)).toBeVisible();
});

test("denial leaves the timer ready to retry", async ({ page }) => {
  await page.addInitScript(() =>
    Object.defineProperty(navigator, "wakeLock", {
      value: {
        request: async () => {
          throw new Error("denied");
        },
      },
    }),
  );
  await open(page);
  await button(page, "Start session").click();
  await expect(button(page, "Start session")).toBeEnabled();
  await expect(page.getByText(/Couldn’t keep/)).toBeVisible();
});

test("fish, switch scenes and return to the live session", async ({ page }) => {
  const lock = await mockLock(page);
  await open(page);
  await button(page, "Start session").click();
  await button(page, "Next scene").click();
  await expect(page.getByText("Aurora Lake")).toBeVisible();
  await button(page, "Previous scene").click();
  await button(page, "Go fishing").click();
  await button(page, "Cast line").click();
  await button(page, "Reel in").click();
  await expect(page.getByText("A little too soon!")).toBeVisible();
  await button(page, "Cast again").click();
  await button(page, "Reel in!").click();
  await expect(page.getByText(/1 caught/)).toBeVisible();
  await button(page, "Back to timer").click();
  await expect(page.getByRole("heading")).toHaveText("Screen awake");
  expect(await lock.events()).toEqual(["screen"]);
  await button(page, "Go fishing").click();
  await expect(page.getByText(/1 caught/)).toBeVisible();
  await button(page, "Stop session").click();
  expect(await lock.events()).toEqual(["screen", "release"]);
});

test("switching views preserves custom selection, duration and dialog focus", async ({ page }) => {
  await mockLock(page);
  await open(page);
  await button(page, "Custom").click();
  await page.getByLabel("Minutes").fill("15");
  await button(page, "Set duration").click();
  await button(page, "Start session").click();
  await button(page, "Add 5 minutes").click();
  await button(page, "Go fishing").click();
  await button(page, "How Staylit works").click();
  await page.keyboard.press("Escape");
  await expect(button(page, "Cast line")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(button(page, "Go fishing")).toBeFocused();
  await button(page, "Stop session").click();
  await expect(button(page, "Custom")).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByRole("timer")).toHaveText("15:00");
});

test("finishing while a returning tab waits for a grant releases the late lock", async ({ page }) => {
  const lock = await mockLock(page, { deferred: true });
  await page.clock.install();
  await open(page);
  await button(page, "Start session").click();
  await lock.grant();
  await expect(page.getByRole("heading")).toHaveText("Screen awake");
  await lock.setHidden(true);
  await lock.setHidden(false);
  await page.clock.fastForward(31 * 60 * 1000);
  await lock.grant();
  await expect(page.getByText(/Time’s up/)).toBeVisible();
  expect(await lock.events()).toEqual(["screen", "release", "screen", "release"]);
});

test.describe("local finish time", () => {
  test.use({ locale: "en-US", timezoneId: "Asia/Kolkata" });
  test("an extension changes the end time, replay uses the original duration", async ({ page }) => {
    const lock = await mockLock(page);
    await page.clock.install({ time: new Date("2026-05-01T22:45:00Z") });
    await open(page);
    // 22:45 UTC is 04:15 the next day in Kolkata.
    await button(page, "Start session").focus();
    await page.keyboard.press("Enter");
    await expect(button(page, "Stop session")).toBeFocused();
    await expect(page.getByText("Ends at 4:45 AM")).toBeVisible();
    await button(page, "Add 5 minutes").click();
    await expect(page.getByText("Ends at 4:50 AM")).toBeVisible();
    await page.clock.fastForward(35 * 60000);
    await expect(page.getByRole("heading")).toHaveText("Time’s up");
    await expect(page).toHaveTitle(/Time’s up/);
    await button(page, "Start again").click();
    await expect(page.getByRole("timer")).toHaveText(/30:00|29:5\d/);
    expect(await lock.events()).toEqual(["screen", "release", "screen"]);
  });
});

test("retry from fishing keeps the catch screen and the original deadline", async ({ page }) => {
  const lock = await mockLock(page);
  await page.clock.install();
  await open(page);
  await button(page, "Start session").click();
  await button(page, "Go fishing").click();
  await page.clock.fastForward(10 * 60000);
  await lock.interrupt();
  await expect(page.getByText("Wake lock lost")).toBeVisible();
  await button(page, "Retry wake lock").click();
  await expect(page.locator(".game-timer")).toContainText(/20:00|19:5\d/);
  await expect(button(page, "Cast line")).toBeVisible();
  await page.clock.fastForward(20 * 60000);
  await expect(page.getByText(/Time’s up/)).toBeVisible();
  await expect(button(page, "Stop session")).toHaveCount(0);
  expect(await lock.events()).toEqual(["screen", "release", "screen", "release"]);
});

test("lake audio ends with a session, including automatic expiry", async ({ page, browserName }) => {
  await mockLock(page);
  const rendered = browserName === "firefox" && process.platform === "linux" ? await captureAudio(page) : null;
  await page.clock.install();
  await open(page);
  for (const manual of [true, false]) {
    await button(page, "Play lake sounds").click();
    await expect(button(page, "Mute lake sounds")).toBeVisible();
    await button(page, "Start session").click();
    if (manual) await button(page, "Stop session").click();
    else await page.clock.fastForward(31 * 60000);
    await expect(button(page, "Play lake sounds")).toBeVisible();
  }
  if (rendered) expect(await rendered()).toEqual([true, true]);
});

test("stalled audio can be cancelled or retried without stopping the timer", async ({ page }) => {
  await mockLock(page);
  await page.addInitScript(() => {
    AudioContext.prototype.resume = () => new Promise<void>(() => {});
  });
  await page.clock.install();
  await open(page);
  await button(page, "Start session").click();
  await button(page, "Play lake sounds").click();
  await button(page, "Cancel lake sounds").click();
  await page.clock.fastForward(6000);
  await expect(page.getByRole("alert")).toHaveCount(0);
  await button(page, "Play lake sounds").click();
  await page.clock.fastForward(6000);
  await expect(page.getByRole("alert")).toHaveText("Audio is unavailable.");
  await page.setViewportSize({ width: 320, height: 480 });
  await checkSpacing(page);
  await expect(button(page, "Play lake sounds")).toBeEnabled();
  await expect(page.getByRole("heading")).toHaveText("Screen awake");
});

test("only the chosen duration, scene and motion preference survive a reload", async ({ page }) => {
  const lock = await mockLock(page);
  await open(page);
  await button(page, "Next scene").click();
  await button(page, "How Staylit works").click();
  await page.getByLabel("Pause scenery animations").check();
  await button(page, "Close").click();
  await button(page, "Custom").click();
  await page.getByLabel("Minutes").fill("21");
  await button(page, "Set duration").click();
  await button(page, "Start session").click();
  await button(page, "Add 5 minutes").click();
  await page.reload();
  await expect(page.getByRole("timer")).toHaveText("21:00");
  await expect(button(page, "Custom")).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByText("Aurora Lake")).toBeVisible();
  await expect(page.locator(".firefly").first()).toHaveCSS("animation-name", "none");
  await expect(button(page, "Start session")).toBeEnabled();
  expect(await lock.events()).toEqual([]);
});

test("when storage is blocked a session still works", async ({ page }) => {
  const lock = await mockLock(page);
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.addInitScript(() => {
    Object.defineProperty(window, "localStorage", {
      get() {
        throw new Error("Storage unavailable");
      },
    });
  });
  await open(page);
  await button(page, "Until stopped").click();
  await button(page, "Start session").click();
  await expect(page.getByText("Counting up")).toBeVisible();
  await expect(button(page, "Add 5 minutes")).toHaveCount(0);
  await button(page, "Stop session").click();
  expect(errors).toEqual([]);
  expect(await lock.events()).toEqual(["screen", "release"]);
});
