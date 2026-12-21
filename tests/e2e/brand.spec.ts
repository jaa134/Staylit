import { expect, test, type Page } from "@playwright/test";

// Inspect the generated HTML as a link crawler would, without hydrating Vue.
test.use({ javaScriptEnabled: false });

async function checkPng(page: Page, path: string, width: number, height = width) {
  const response = await page.request.get(path);
  expect(response.ok(), path).toBeTruthy();

  const data = await response.body();
  expect(data.subarray(1, 4).toString(), path).toBe("PNG");
  expect([data.readUInt32BE(16), data.readUInt32BE(20)], path).toEqual([width, height]);

  return data;
}

test("link previews use absolute, matching URLs and correctly sized artwork", async ({ page }) => {
  await page.goto("/");

  const canonical = await page.locator('link[rel="canonical"]').getAttribute("href");
  expect(canonical).toMatch(/^https:\/\/[^/]+\/$/);

  const meta = (name: string) => page.locator(`meta[name="${name}"],meta[property="${name}"]`);
  await expect(meta("og:url")).toHaveAttribute("content", canonical!);
  await expect(meta("og:image:width")).toHaveAttribute("content", "1200");
  await expect(meta("og:image:height")).toHaveAttribute("content", "630");
  await expect(meta("twitter:card")).toHaveAttribute("content", "summary_large_image");

  for (const [prefix, file, height] of [
    ["og", "social-preview.png", 630],
    ["twitter", "twitter-card.png", 600],
  ] as const) {
    await expect(meta(prefix + ":title")).toHaveAttribute("content", await page.title());
    await expect(meta(prefix + ":image")).toHaveAttribute("content", canonical + file);
    await expect(meta(prefix + ":image:alt")).toHaveAttribute("content", /Staylit/);
    await checkPng(page, "/" + file, 1200, height);
  }
});

test("the manifest, browser icons and Apple shortcuts reference the shipped assets", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator('link[rel="manifest"]')).toHaveAttribute("href", "/site.webmanifest");

  const manifest = await (await page.request.get("/site.webmanifest")).json();
  expect(manifest).toMatchObject({ name: "Staylit", start_url: "/", scope: "/", display: "standalone" });
  await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute("content", manifest.theme_color);

  for (const size of [192, 512]) {
    for (const purpose of ["any", "maskable"]) {
      const src = `/icons/${purpose === "any" ? "icon" : "maskable"}-${size}.png`;
      expect(manifest.icons).toContainEqual({ src, purpose, type: "image/png", sizes: size + "x" + size });
      await checkPng(page, src, size);
    }
  }

  for (const size of [120, 152, 167, 180]) {
    const src = size === 180 ? "/apple-touch-icon.png" : `/icons/apple-touch-icon-${size}.png`;
    await expect(page.locator(`link[rel="apple-touch-icon"][sizes="${size}x${size}"]`)).toHaveAttribute("href", src);
    const icon = await checkPng(page, src, size);
    expect(icon[25], "Apple icon should be opaque RGB").toBe(2);
  }

  await expect(page.locator('link[rel="icon"][type="image/svg+xml"]')).toHaveAttribute("href", "/favicon.svg");
  await expect(page.locator('link[rel="mask-icon"]')).toHaveAttribute("href", "/icons/pinned-tab.svg");

  const ico = await (await page.request.get("/favicon.ico")).body();
  expect(ico.readUInt16LE(4)).toBe(3);

  for (const [index, size] of [16, 32, 48].entries()) {
    const file = `/favicon-${size}x${size}.png`;
    const png = await checkPng(page, file, size);

    const entry = 6 + index * 16;
    expect([ico[entry], ico[entry + 1]]).toEqual([size, size]);
    const start = ico.readUInt32LE(entry + 12);
    expect(ico.subarray(start, start + ico.readUInt32LE(entry + 8)).equals(png)).toBeTruthy();
  }
});
