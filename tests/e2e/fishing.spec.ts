import { expect, test, type Page } from "@playwright/test";
import { button, openStaylit } from "../support/staylit";
import { mockLock } from "../support/wake-lock";

async function openLake(page: Page) {
  const lock = await mockLock(page);
  await page.clock.install({ time: new Date("2026-05-01T12:00:00Z") });
  await openStaylit(page);

  // Only explicit advances should consume a cast or the three-second bite window.
  await page.clock.pauseAt(new Date("2026-05-01T12:01:00Z"));

  // A fixed roll gives a 3.5-second wait and the same species on each cast.
  await page.evaluate(() => {
    Math.random = () => 0.5;
  });

  return lock;
}

test("repeat catches count once per species and survive view changes", async ({ page }) => {
  const lock = await openLake(page);
  await button(page, "Start session").click();

  await button(page, "Next scene").click();
  await expect(page.getByText("Aurora Lake")).toBeVisible();
  await button(page, "Previous scene").click();
  await button(page, "Go fishing").click();

  for (const action of ["Cast line", "Cast again"]) {
    await button(page, action).click();
    await page.clock.fastForward(3500);
    await button(page, "Reel in!").click();
    await expect(page.getByRole("heading")).toHaveText("Caught Ripple trout!");
  }
  await expect(page.getByText("2 caught · 1 of 6 species")).toBeVisible();

  await button(page, "Back to timer").click();
  await expect(page.getByRole("heading")).toHaveText("Screen awake");
  await expect(page.getByRole("timer")).toHaveText(/^29:/);

  await button(page, "Go fishing").click();
  await expect(page.getByText("2 caught · 1 of 6 species")).toBeVisible();
  expect(await lock.events()).toEqual(["screen"]);

  await button(page, "Stop session").click();
  expect(await lock.events()).toEqual(["screen", "release"]);
  await expect(button(page, "Stop session")).toHaveCount(0);

  await page.clock.resume();
  await openStaylit(page);
  await button(page, "Go fishing").click();
  await expect(page.getByText("0 caught · 0 of 6 species")).toBeVisible();
});

test("a missed bite or a cancelled cast leaves the line ready for another try", async ({ page }) => {
  await openLake(page);
  await button(page, "Go fishing").click();

  await button(page, "Cast line").click();
  await button(page, "Reel in").click();
  await expect(page.getByText("A little too soon!")).toBeVisible();

  await button(page, "Cast again").click();
  await page.clock.fastForward(3500);
  await expect(button(page, "Reel in!")).toBeVisible();
  await page.clock.fastForward(3100);
  await expect(page.getByText("It got away!")).toBeVisible();

  await button(page, "Cast again").click();
  await button(page, "Back to timer").click();
  await page.clock.fastForward(3500);

  await button(page, "Go fishing").click();
  await expect(button(page, "Cast line")).toBeVisible();
  await expect(page.getByText("0 caught · 0 of 6 species")).toBeVisible();
});

test("help pauses the wait for a bite while the wake timer keeps counting", async ({ page }) => {
  await openLake(page);
  await button(page, "Start session").click();
  await button(page, "Go fishing").click();

  await button(page, "Cast line").click();
  await page.clock.fastForward(2000);

  await button(page, "How Staylit works").click();
  await page.clock.fastForward(60_000);
  await page.keyboard.press("Escape");
  await expect(button(page, "Reel in")).toBeVisible();
  await expect(page.locator(".game-timer")).toContainText("28:58");

  await page.clock.fastForward(1499);
  await expect(button(page, "Reel in")).toBeVisible();
  await page.clock.fastForward(1);
  await expect(button(page, "Reel in!")).toBeVisible();

  await button(page, "How Staylit works").click();
  await page.clock.fastForward(5000);
  await button(page, "Close").click();

  await button(page, "Reel in!").click();
  await expect(page.getByText("Caught Ripple trout!")).toBeVisible();
});

test("an active bite resumes only when both the tab and the game are visible", async ({ page }) => {
  const lock = await openLake(page);
  await button(page, "Go fishing").click();

  await button(page, "Cast line").click();
  await page.clock.fastForward(3500);
  await expect(button(page, "Reel in!")).toBeVisible();
  await page.clock.fastForward(1500);

  await button(page, "How Staylit works").click();
  await lock.setHidden(true);
  await button(page, "Close").click();
  await page.clock.fastForward(10_000);
  await lock.setHidden(false);

  await page.clock.fastForward(1499);
  await expect(button(page, "Reel in!")).toBeVisible();
  await page.clock.fastForward(1);
  await expect(page.getByText("It got away!")).toBeVisible();
});
