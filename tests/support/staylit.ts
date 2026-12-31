import type { Page } from "@playwright/test";

export function button(page: Page, name: string) {
  return page.getByRole("button", { name, exact: true });
}

export async function openStaylit(page: Page) {
  await page.goto("/");
  await page.waitForFunction(() => "__vue_app__" in (document.querySelector("#__nuxt") ?? {}));

  if (await button(page, "Skip intro").isVisible()) await page.keyboard.press("Escape");
}
