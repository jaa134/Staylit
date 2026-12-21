import { mkdir, readFile, writeFile } from "node:fs/promises";
import { chromium } from "@playwright/test";

const output = "public";
const iconDir = output + "/icons";
await mkdir(iconDir, { recursive: true });
const sun = await readFile(output + "/sun.svg", "utf8");

// Use a simpler, hand-aligned sprite for the smallest browser tabs.
const tinySun = `<svg class="tiny" width="32" height="32" viewBox="0 0 16 16" shape-rendering="crispEdges">
 <path fill="#ffcf5b" d="M7 1h2v2H7zM7 13h2v2H7zM1 7h2v2H1zM13 7h2v2h-2zM3 3h2v2H3zM11 3h2v2h-2zM3 11h2v2H3zM11 11h2v2h-2z"/>
 <path fill="#ffb845" d="M6 4h4v1h1v1h1v4h-1v1h-1v1H6v-1H5v-1H4V6h1V5h1z"/>
 <path fill="#ffe17e" d="M6 4h4v1h1v1h1v3h-1v1h-1v1H6v-1H5V9H4V6h1V5h1z"/>
 <path fill="#261c44" d="M6 7h1v2H6zM9 7h1v2H9zM7 9h2v1H7z"/>
 <path fill="#ff9661" d="M5 9h1v1H5zM10 9h1v1h-1z"/>
</svg>`;

// Adapt the SVG itself too, for browsers that prefer it to PNG fallbacks.
const favicon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32">
    <style>.tiny{display:none}@media(max-width:20px){.tiny{display:block}.full{display:none}}</style>
    <rect width="32" height="32" rx="7" fill="#201e55"/>
    ${tinySun}
    ${sun.replace("<svg ", '<svg class="full" x="2" y="2" width="28" height="28" ')}
  </svg>`;

function homeIcon(maskable = false) {
  const inset = maskable ? 13 : 9;
  return `<svg viewBox="0 0 100 100">
    <defs>
      <linearGradient id="sky" x2="0" y2="1">
        <stop stop-color="#10183f"/><stop offset=".52" stop-color="#333078"/><stop offset="1" stop-color="#9962a8"/>
      </linearGradient>
      <radialGradient id="light"><stop stop-color="#ffbe58" stop-opacity=".6"/><stop offset="1" stop-color="#ff9b66" stop-opacity="0"/></radialGradient>
      <path id="star" fill="#fff4bc" d="M-1 -3h2v2h2v2H1v2h-2V1h-2v-2h2z"/>
    </defs>
    <path fill="url(#sky)" d="M0 0h100v100H0z"/>
    <circle fill="url(#light)" cx="50" cy="50" r="49"/>
    <g shape-rendering="crispEdges">
      <use href="#star" x="13" y="33"/><use href="#star" x="67" y="13"/>
      <use href="#star" x="86" y="66"/><use href="#star" x="34" y="87"/>
      <path fill="#eee7ff" opacity=".86" d="M34 17h2v2h-2zM64 80h2v2h-2zM81 38h2v2h-2zM17 61h2v2h-2z"/>
    </g>
    ${sun.replace("<svg ", `<svg x="${inset}" y="${inset}" width="${100 - inset * 2}" height="${100 - inset * 2}" `)}
  </svg>`;
}

// Store each size as an independent PNG in the multi-resolution ICO directory.
function ico(images) {
  const header = Buffer.alloc(6 + 16 * images.length);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(images.length, 4);
  let offset = header.length;
  for (const [i, image] of images.entries()) {
    const start = 6 + i * 16;
    header[start] = image.readUInt32BE(16);
    header[start + 1] = image.readUInt32BE(20);
    header.writeUInt16LE(1, start + 4);
    header.writeUInt16LE(32, start + 6);
    header.writeUInt32LE(image.length, start + 8);
    header.writeUInt32LE(offset, start + 12);
    offset += image.length;
  }
  return Buffer.concat([header, ...images]);
}

async function dataURL(file, type) {
  const content = await readFile(file);
  return "data:" + type + ";base64," + content.toString("base64");
}

async function socialCard() {
  const font = await dataURL(
    "node_modules/@fontsource-variable/outfit/files/outfit-latin-wght-normal.woff2",
    "font/woff2",
  );

  const artwork = async (name) => dataURL(output + "/art/" + name + ".png", "image/png");
  return `<!doctype html><style>
 @font-face{font-family:Outfit;src:url(${font});font-weight:100 900}
 body{margin:0;position:relative;width:1200px;height:100vh;font-family:Outfit;color:#fffdf6;overflow:hidden}
 img, .float {position:absolute;image-rendering:pixelated}
 .lake{width:100%;height:114%;bottom:-6%}
 .pier{position:absolute;width:510px;right:0;bottom:-1.5%;height:210px}
 .dock{width:100%}
 .cat{left:196px;top:48px;width:104px}
 .float{background:linear-gradient(#ff4931 56%,#fffae2 56%);border:2px solid #34182f;width:10px;height:14px;left:30px;top:151px}
 .lamp{position:absolute;left:306px;top:57px;width:90px;height:90px;background:radial-gradient(#ffbb3490,transparent 68%)}
 header{position:absolute;top:13%;width:100%;text-align:center;text-shadow:0 4px 18px #1d184855}
 h1{display:flex;align-items:center;justify-content:center;gap:25px;margin:0;font:660 136px/1 Outfit;letter-spacing:-.027em}
 svg{width:128px;height:128px;filter:drop-shadow(0 2px 20px #ffc14126)}
 p{font-size:52px;letter-spacing:-.02em;margin:14px 0 0;font-weight:500}
 </style>
 <img class="lake" src="${await artwork("sunset")}">
 <div class="pier">
 <img class="dock" src="${await artwork("dock")}">
 <img class="cat" src="${await artwork("cat")}">
 <img class="cat" src="${await artwork("tail1")}">
 <div class="float"></div><div class="lamp"></div>
 </div>
 <header><h1>${sun} Staylit</h1><p>Keep your screen awake</p></header>`;
}

const browser = await chromium.launch();
try {
  const page = await browser.newPage();

  async function render(svg, size, file) {
    await page.setViewportSize({ width: size, height: size });
    await page.setContent(`<!doctype html><style>body{margin:0}body>svg{display:block;width:100%}</style>${svg}`);
    return page.screenshot({ path: output + "/" + file, omitBackground: true });
  }

  await writeFile(output + "/favicon.svg", favicon + "\n");

  const favicons = [];
  for (const size of [16, 32, 48]) {
    favicons.push(await render(favicon, size, `favicon-${size}x${size}.png`));
  }
  await writeFile(output + "/favicon.ico", ico(favicons));

  for (const size of [120, 152, 167, 180]) {
    await render(homeIcon(), size, size === 180 ? "apple-touch-icon.png" : `icons/apple-touch-icon-${size}.png`);
  }

  for (const size of [192, 512]) {
    await render(homeIcon(), size, `icons/icon-${size}.png`);
    await render(homeIcon(true), size, `icons/maskable-${size}.png`);
  }

  const card = await socialCard();
  for (const [height, name] of [
    [630, "social-preview"],
    [600, "twitter-card"],
  ]) {
    await page.setViewportSize({ width: 1200, height });
    await page.setContent(card);
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: output + "/" + name + ".png" });
  }
} finally {
  await browser.close();
}
