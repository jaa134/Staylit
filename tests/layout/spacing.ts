import { expect, test, type Page } from "@playwright/test";
import { openStaylit } from "../support/staylit";

export async function checkSpacing(page: Page) {
  const issues = await page.evaluate(() => {
    const errors: string[] = [];
    const root = document.documentElement;
    if (root.scrollWidth > innerWidth || root.scrollHeight > innerHeight)
      errors.push("The page overflows the viewport");
    const openDialog = document.querySelector("dialog[open]");
    const selectors = openDialog
      ? ["dialog[open] h2", "dialog[open] .close", "dialog[open] .fields", "dialog[open] .hint", "dialog[open] .cta"]
      : [
          ".brand",
          "nav",
          ".tool-error",
          "main > h1",
          ".time",
          ".durations",
          ".session-details",
          "main > .cta, .fishing .cta",
          ".collection",
          ".total",
          ".fishing [role=status]",
          ".game-timer",
          ".scene-controls",
          ".game-button",
          ".feedback p",
        ];
    // Only compare visible groups, not the full-width transparent header and footer.
    const boxes = selectors.flatMap((selector) => {
      const node = (openDialog ?? document).querySelector(selector);
      if (!node) return [];
      const box = node.getBoundingClientRect();
      if (!box.width || !box.height) return [];
      if (box.x < 6 || box.y < 6 || box.right > innerWidth - 6 || box.bottom > innerHeight - 6)
        errors.push(selector + " is clipped or flush against the screen");
      if (node.scrollWidth > node.clientWidth + 1) errors.push(selector + " has overflowing text");
      return [{ selector, box }];
    });
    for (const [index, { selector, box }] of boxes.entries()) {
      for (const other of boxes.slice(index + 1)) {
        const gap = Math.max(
          other.box.left - box.right,
          box.left - other.box.right,
          other.box.top - box.bottom,
          box.top - other.box.bottom,
        );
        if (gap < 1.5) errors.push(selector + " crowds " + other.selector + " (" + gap + "px)");
      }
    }
    const scope = openDialog ?? document;
    for (const control of scope.querySelectorAll("button,input")) {
      const box = control.getBoundingClientRect();
      if (!box.width) continue;
      const target = document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2);
      if (!control.contains(target))
        errors.push("Blocked control: " + (control.getAttribute("aria-label") ?? control.textContent));
    }
    return errors;
  });
  expect(issues).toEqual([]);
}

export function testSpacing(sizes: Array<[number, number]>) {
  for (const [width, height] of sizes) {
    test(`timer, custom input and fishing fit ${width}×${height}`, async ({ page, context, browserName }, info) => {
      await page.setViewportSize({ width, height });
      if (browserName === "chromium") await context.grantPermissions(["screen-wake-lock"]);
      await openStaylit(page);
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
      const button = (name: string) => page.getByRole("button", { name, exact: true });
      // The optimized stylesheet must still blur stars behind the duration controls.
      if (browserName === "chromium")
        await expect(page.getByRole("group", { name: "Session duration" })).toHaveCSS("backdrop-filter", /^blur/);
      await checkSpacing(page);
      await info.attach("Timer", { body: await page.screenshot(), contentType: "image/png" });
      await button("Custom").click();
      await expect(page.getByRole("dialog")).toBeVisible();
      await checkSpacing(page);
      await page.getByLabel("Hours").fill("10");
      await button("Set duration").click();
      await expect(page.getByRole("timer")).toHaveText("10:30:00");
      await checkSpacing(page);
      await button("Start session").click();
      await expect(page.getByRole("heading")).toHaveText("Screen awake");
      await checkSpacing(page);
      await button("Go fishing").click();
      await expect(button("Cast line")).toBeVisible();
      await page.evaluate(() => Promise.all(Array.from(document.images, (img) => img.decode())));
      await checkSpacing(page);
      await info.attach("Fishing", { body: await page.screenshot(), contentType: "image/png" });
      await button("Stop session").click();
      await button("Back to timer").click();
      await expect(button("Start session")).toBeVisible();
    });
  }
}
