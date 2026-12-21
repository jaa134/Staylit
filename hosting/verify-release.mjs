import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative, resolve } from "node:path";
import { setTimeout as wait } from "node:timers/promises";

const release = resolve(process.argv.slice(2).find((arg) => !arg.startsWith("--")) ?? ".output/public");
const read = (path) => readFileSync(join(release, path));
const pages = ["index.html", "200.html", "404.html"];
const brandFiles = [
  "favicon.svg",
  "favicon.ico",
  "favicon-16x16.png",
  "favicon-32x32.png",
  "favicon-48x48.png",
  "apple-touch-icon.png",
  "icons/apple-touch-icon-120.png",
  "icons/apple-touch-icon-152.png",
  "icons/apple-touch-icon-167.png",
  "icons/pinned-tab.svg",
  "icons/icon-192.png",
  "icons/icon-512.png",
  "icons/maskable-192.png",
  "icons/maskable-512.png",
  "social-preview.png",
  "twitter-card.png",
  "site.webmanifest",
];
const staticFiles = new Set([...pages, ...brandFiles, "notices.txt", "sun.svg"]);
const files = new Set();

// The downloadable site and the production branch must contain only public assets.
for (const entry of readdirSync(release, { recursive: true, withFileTypes: true })) {
  const path = relative(release, join(entry.parentPath, entry.name)).replaceAll("\\", "/");
  assert(!entry.isSymbolicLink() && !entry.name.startsWith("."), `Unsafe release path ${path}`);
  if (entry.isDirectory()) continue;
  const generated = /^_nuxt\/[\w/-]+[\w.-]*\.(?:js|css|json|woff2)$/;
  const artwork = /^art\/[\w-]+\.png$/;
  assert(
    entry.isFile() && (generated.test(path) || artwork.test(path) || staticFiles.has(path)),
    `Unexpected release file ${path}`,
  );
  assert(statSync(join(release, path)).size, `Empty release file ${path}`);
  files.add(path);
}

for (const path of [...pages, "sun.svg", "notices.txt", ...readdirSync("public", { recursive: true })]) {
  if (statSync(join("public", path), { throwIfNoEntry: false })?.isDirectory()) continue;
  assert(files.has(path.replaceAll("\\", "/")), `Missing release file ${path}`);
}

const home = read("index.html").toString();
const { id } = JSON.parse(read("_nuxt/builds/latest.json"));
assert(id && home.includes(`buildId:"${id}"`), "Homepage and Nuxt manifest disagree");
assert(files.has(`_nuxt/builds/meta/${id}.json`), "Missing Nuxt build metadata");
assert.match(home, /Keep your screen awake/, "The timer was not prerendered");
for (const [, path] of home.matchAll(/(?:src|href)="\/([^"?#]+)/g)) {
  assert(files.has(path), `Missing homepage asset ${path}`);
}

const script = home.match(/<script[^>]+src="\/(_nuxt\/[\w.-]+\.js)"/)?.[1];
const style = home.match(/href="\/(_nuxt\/[\w.-]+\.css)"/)?.[1];
assert(script && style, "Missing the app script or stylesheet");
console.log(`Verified ${files.size} files for Staylit build ${id}.`);

if (process.argv.includes("--live")) {
  const site = new URL(process.env.HOSTINGER_URL);
  assert(site.protocol === "https:" && site.href === site.origin + "/", "HOSTINGER_URL must be an HTTPS site root");

  async function download(path) {
    const url = new URL(path, site);
    url.searchParams.set("release", id);
    const response = await fetch(url, { redirect: "error", signal: AbortSignal.timeout(15000) });
    assert(response.ok, `${url.pathname} returned HTTP ${response.status}`);
    return Buffer.from(await response.arrayBuffer());
  }

  // Hostinger pulls from Git asynchronously.
  const deadline = Date.now() + 180_000;
  for (;;) {
    try {
      assert((await download("/")).includes(id), "The live homepage belongs to another build");
      const assets = [script, style, ...brandFiles, "sun.svg", "art/sunset.png", "art/cat.png", "art/dock.png"];
      await Promise.all(
        assets.map(async (path) => {
          assert((await download(path)).equals(read(path)), `Live asset differs at ${path}`);
        }),
      );
      console.log("Verified the live homepage, app files, icon and lake artwork.");
      break;
    } catch (error) {
      if (Date.now() >= deadline) throw error;
      console.warn(error.message, "Retrying in 10 seconds.");
      await wait(10000);
    }
  }
}
