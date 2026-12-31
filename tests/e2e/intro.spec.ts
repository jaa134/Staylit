import { expect, test } from "@playwright/test";
import { button } from "../support/staylit";
import { mockLock } from "../support/wake-lock";

test("the sunrise gives way to the timer without starting a session", async ({ page }) => {
  const lock = await mockLock(page);
  await page.goto("/");

  await expect(button(page, "Skip intro")).toBeVisible();
  await expect(page.getByRole("timer")).toBeHidden();

  await expect(page.getByRole("timer")).toHaveText("30:00");
  await expect(button(page, "Skip intro")).toHaveCount(0);
  expect(await lock.events()).toEqual([]);
});

for (const input of ["pointer", "keyboard"]) {
  test(`the ${input} can skip the sunrise`, async ({ page }) => {
    await page.goto("/");

    // Hold the animation so a natural finish cannot pass for a successful skip.
    await page.locator(".intro").evaluate((intro) => {
      for (const animation of intro.getAnimations()) animation.pause();
    });

    if (input === "keyboard") await page.keyboard.press("Escape");
    else await button(page, "Skip intro").click();

    await expect(page.locator(".intro")).toHaveCount(0);
    await expect(button(page, "Start session")).toBeVisible();
  });
}

test("a stalled lake image cannot block the timer", async ({ page }) => {
  // Keep the request pending until the page closes.
  await page.route("**/art/sunset*.png", () => {});
  await page.goto("/", { waitUntil: "domcontentloaded" });

  await expect(button(page, "Skip intro")).toBeVisible();
  await expect(page.getByRole("timer")).toBeVisible();
  await button(page, "15 min").click();
  await expect(page.getByRole("timer")).toHaveText("15:00");
});

test("reduced motion opens directly on the timer", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");

  expect(await button(page, "Skip intro").isVisible()).toBe(false);
  await expect(page.getByRole("timer")).toBeVisible();
});
