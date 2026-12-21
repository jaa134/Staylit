import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { button, openStaylit } from "../support/staylit";

test("the timer, keyboard dialogs and game have no automated accessibility violations", async ({ page, context }) => {
  await context.grantPermissions(["screen-wake-lock"]);
  await openStaylit(page);

  const scan = async () => {
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations).toEqual([]);
  };

  await scan();

  const custom = button(page, "Custom");
  await custom.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("dialog")).toBeVisible();
  await scan();
  await page.keyboard.press("Escape");
  await expect(custom).toBeFocused();

  await button(page, "How Staylit works").click();
  await page.getByLabel("Pause scenery animations").check();
  await page.keyboard.press("Escape");
  await expect(page.locator(".firefly").first()).toHaveCSS("animation-name", "none");

  await button(page, "Start session").click();
  await expect(page.getByRole("heading")).toHaveText("Screen awake");
  await scan();

  await button(page, "Go fishing").click();
  await expect(button(page, "Cast line")).toBeFocused();
  await scan();
  await page.keyboard.press("Escape");
  await expect(button(page, "Go fishing")).toBeFocused();
});
