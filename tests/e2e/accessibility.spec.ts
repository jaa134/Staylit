import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { openStaylit } from "../support/staylit";

test("the timer, keyboard dialogs and game have no automated accessibility violations", async ({ page, context }) => {
  await context.grantPermissions(["screen-wake-lock"]);
  await openStaylit(page);
  const scan = async () => {
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations).toEqual([]);
  };
  await scan();
  const custom = page.getByRole("button", { name: "Custom" });
  await custom.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("dialog")).toBeVisible();
  await scan();
  await page.keyboard.press("Escape");
  await expect(custom).toBeFocused();
  await page.getByRole("button", { name: "How Staylit works" }).click();
  await page.getByLabel("Pause scenery animations").check();
  await page.keyboard.press("Escape");
  await expect(page.locator(".firefly").first()).toHaveCSS("animation-name", "none");
  await page.getByRole("button", { name: "Start session" }).click();
  await expect(page.getByRole("heading")).toHaveText("Screen awake");
  await scan();
  await page.getByRole("button", { name: "Go fishing" }).click();
  await expect(page.getByRole("button", { name: "Cast line" })).toBeFocused();
  await scan();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("button", { name: "Go fishing" })).toBeFocused();
});
