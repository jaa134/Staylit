import { expect, test, type Page } from "@playwright/test";

function button(page: Page, name: string) {
  return page.getByRole("button", { name, exact: true });
}

async function open(page: Page) {
  await page.goto("/");
  await page.waitForFunction(() => "__vue_app__" in (document.querySelector("#__nuxt") ?? {}));
}

async function mockLock(page: Page, deferred = false) {
  await page.addInitScript((deferred) => {
    const api = {
      history: [] as string[],
      resolve: () => {},
      interrupt: () => {},
      visibility(hidden: boolean) {
        Object.defineProperty(document, "hidden", { value: hidden, configurable: true });
        document.dispatchEvent(new Event("visibilitychange"));
      },
      async request(kind: string) {
        this.history.push(kind);
        if (deferred) await new Promise<void>((done) => (this.resolve = done));
        const lock = Object.assign(new EventTarget(), {
          released: false,
          release: async () => {
            api.history.push("release");
            lock.released = true;
            lock.dispatchEvent(new Event("release"));
          },
        });
        this.interrupt = lock.release;
        return lock;
      },
    };
    Object.defineProperty(navigator, "wakeLock", { value: api });
  }, deferred);
}

function events(page: Page) {
  return page.evaluate(() => (navigator.wakeLock as unknown as { history: string[] }).history);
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
  await mockLock(page);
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
  expect(await events(page)).toEqual(["screen", "release"]);
});

test("switching tabs reacquires the lock without resetting the deadline", async ({ page }) => {
  await mockLock(page);
  await page.clock.install();
  await open(page);
  await button(page, "Start session").click();
  const hide = (hidden: boolean) =>
    page.evaluate(
      (hidden) => (navigator.wakeLock as unknown as { visibility: (hidden: boolean) => void }).visibility(hidden),
      hidden,
    );
  await hide(true);
  await page.clock.fastForward(900000);
  await hide(false);
  await expect(page.getByRole("timer")).toHaveText(/15:00|14:5\d/);
  expect(await events(page)).toEqual(["screen", "release", "screen"]);
  await hide(true);
  await page.clock.fastForward(910000);
  await hide(false);
  await expect(page.getByText(/Time’s up/)).toBeVisible();
  expect(await events(page)).toEqual(["screen", "release", "screen", "release"]);
});

test("a canceled request cannot leave a lock behind", async ({ page }) => {
  await mockLock(page, true);
  await open(page);
  await button(page, "Start session").click();
  await button(page, "Cancel").click();
  await page.evaluate(() => (navigator.wakeLock as unknown as { resolve: () => void }).resolve());
  expect(await events(page)).toEqual(["screen", "release"]);
  await expect(button(page, "Start session")).toBeVisible();
});

test("open-ended sessions count up and expose unexpected releases", async ({ page }) => {
  await mockLock(page);
  await page.clock.install();
  await open(page);
  await button(page, "Until stopped").click();
  await button(page, "Start session").click();
  await page.clock.fastForward(65000);
  await expect(page.getByRole("timer")).toHaveText(/01:0[56]/);
  await page.evaluate(() => (navigator.wakeLock as unknown as { interrupt: () => void }).interrupt());
  await expect(page.getByText(/Wake lock lost/)).toBeVisible();
  await button(page, "Retry wake lock").click();
  await expect(page.getByRole("heading")).toHaveText("Screen awake");
  await button(page, "Stop session").click();
  expect(await events(page)).toEqual(["screen", "release", "screen", "release"]);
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
  await mockLock(page);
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
  expect(await events(page)).toEqual(["screen"]);
  await button(page, "Go fishing").click();
  await expect(page.getByText(/1 caught/)).toBeVisible();
  await button(page, "Stop session").click();
  expect(await events(page)).toEqual(["screen", "release"]);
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
  await mockLock(page, true);
  await page.clock.install();
  await open(page);
  await button(page, "Start session").click();
  await page.evaluate(() => {
    const mock = navigator.wakeLock as unknown as { resolve: () => void };
    mock.resolve();
  });
  await expect(page.getByRole("heading")).toHaveText("Screen awake");
  await page.evaluate(() => {
    const mock = navigator.wakeLock as unknown as { visibility: (hidden: boolean) => void };
    mock.visibility(true);
    mock.visibility(false);
  });
  await page.clock.fastForward(31 * 60 * 1000);
  await page.evaluate(() => (navigator.wakeLock as unknown as { resolve: () => void }).resolve());
  await expect(page.getByText(/Time’s up/)).toBeVisible();
  expect(await events(page)).toEqual(["screen", "release", "screen", "release"]);
});
