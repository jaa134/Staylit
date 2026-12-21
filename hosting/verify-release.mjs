import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative, resolve } from "node:path";
import { verifyLive } from "./verify-live.mjs";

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
  const assets = [script, style, ...brandFiles, "sun.svg", "art/sunset.png", "art/cat.png", "art/dock.png"];

  try {
    await verifyLive({ site: process.env.HOSTINGER_URL, id, assets, read });
    console.log("Verified the live homepage, app files, icons and lake artwork.");
  } catch (error) {
    if (process.env.GITHUB_ACTIONS) console.error("::error title=Live release verification::" + error.message);
    throw error;
  }
}
