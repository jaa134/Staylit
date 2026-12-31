import { expect, type Page } from "@playwright/test";
import { button } from "./staylit";

export async function checkIntroSpacing(page: Page, width: number, height: number) {
  const mark = await page.locator(".intro-mark").boundingBox();
  if (!mark) throw new Error("The sunrise is missing");

  expect(mark.x).toBeGreaterThanOrEqual(8);
  expect(mark.y).toBeGreaterThanOrEqual(8);
  expect(Math.abs(mark.x + mark.width / 2 - width / 2)).toBeLessThan(1);

  // Leave the sun on the horizon clear of the loading bar.
  expect(mark.y + mark.height).toBeLessThan(height * 0.56);

  const skip = await button(page, "Skip intro").boundingBox();
  expect(skip).toEqual({ x: 0, y: 0, width, height });
}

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
