import { expect, test } from "@playwright/test";
import { checkIntroSpacing, checkSpacing } from "../support/spacing";
import { button, openPausedIntro, openStaylit } from "../support/staylit";

export function testViewports(sizes: Array<[number, number]>) {
  test("the sunrise stays centered above the lake at every size", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await openPausedIntro(page);

    for (const [width, height] of sizes) {
      await test.step(`${width}×${height}`, async () => {
        await page.setViewportSize({ width, height });

        await checkIntroSpacing(page, width, height);
      });
    }
  });

  for (const [width, height] of sizes) {
    test(`timer, custom input and fishing fit ${width}×${height}`, async ({ page, context, browserName }, info) => {
      await page.setViewportSize({ width, height });
      if (browserName === "chromium") await context.grantPermissions(["screen-wake-lock"]);

      // Freeze the displayed countdown while keeping browser events and timers live.
      await page.clock.setFixedTime(new Date("2026-05-01T12:00:00Z"));
      await openStaylit(page);

      async function capture(view: "Timer" | "Fishing") {
        if (process.env.CI || process.env.PLAYWRIGHT_VISUAL === "1") {
          const file = `${view.toLowerCase()}-${width}x${height}.png`;

          // Let Playwright retry a transient frame. ARM and x86 Chromium can
          // still rasterize a single mountain-edge pixel differently.
          await expect.soft(page).toHaveScreenshot([browserName, file], {
            animations: "disabled",
            maxDiffPixels: 1,
          });
        }

        const body = await page.screenshot({ animations: "disabled" });
        await info.attach(view, { body, contentType: "image/png" });
      }

      await page.evaluate(async () => {
        await document.fonts.ready;
        const lake = document.querySelector<HTMLImageElement>(".landscape");
        if (!lake) throw new Error("Scene is missing");
        await lake.decode();

        // A stretched desktop image turns the sun into an oval on wide monitors.
        if (innerWidth >= 2 * innerHeight) {
          const stretch = lake.clientWidth / lake.clientHeight / (lake.naturalWidth / lake.naturalHeight);
          if (Math.abs(stretch - 1) > 0.15) throw new Error("Scene is stretched");
        }
      });

      // The optimized stylesheet must still blur stars behind the duration controls.
      if (browserName === "chromium")
        await expect(page.getByRole("group", { name: "Session duration" })).toHaveCSS("backdrop-filter", /^blur/);

      await checkSpacing(page);
      await capture("Timer");

      await button(page, "Custom").click();
      await expect(page.getByRole("dialog")).toBeVisible();
      await checkSpacing(page);

      await page.getByLabel("Hours").fill("10");
      await button(page, "Set duration").click();
      await expect(page.getByRole("timer")).toHaveText("10:30:00");
      await checkSpacing(page);

      await button(page, "Start session").click();
      await expect(page.getByRole("heading")).toHaveText("Screen awake");
      await checkSpacing(page);

      await button(page, "Go fishing").click();
      await expect(button(page, "Cast line")).toBeVisible();
      await page.evaluate(() => Promise.all(Array.from(document.images, (img) => img.decode())));
      await checkSpacing(page);
      await capture("Fishing");

      await button(page, "Stop session").click();
      await button(page, "Back to timer").click();
      await expect(button(page, "Start session")).toBeVisible();
    });
  }
}
