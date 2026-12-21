import assert from "node:assert/strict";
import test from "node:test";
import { verifyLive } from "../../hosting/verify-live.mjs";

const release = {
  site: "https://example.com/",
  id: "build42",
  assets: ["app.js", "art/lake.png"],
  read: (path) => Buffer.from(path),
  retryMs: 0,
};

test("live checks wait for the homepage, retry stale files, and keep verified work", async (t) => {
  const requests = [];

  t.mock.method(globalThis, "fetch", async (url) => {
    requests.push(url.pathname + " " + url.searchParams.get("attempt"));
    if (requests.length === 1) return new Response("build41");
    if (requests.length === 4) return new Response("previous image");
    return new Response(url.pathname === "/" ? release.id : url.pathname.slice(1));
  });

  await verifyLive(release);
  assert.deepEqual(requests, ["/ 1", "/ 2", "/app.js 2", "/art/lake.png 2", "/ 3", "/art/lake.png 3"]);
});

test("a failed deployment identifies the file and HTTP status", async (t) => {
  t.mock.method(globalThis, "fetch", async (url) =>
    url.pathname === "/" ? new Response(release.id) : new Response(null, { status: 503 }),
  );

  await assert.rejects(verifyLive({ ...release, timeoutMs: 0 }), /app\.js.*HTTP 503/);
});

test("a timeout cannot turn a stale homepage into a successful release", async (t) => {
  t.mock.method(globalThis, "fetch", async () => new Response("old build"));
  await assert.rejects(verifyLive({ ...release, timeoutMs: 0 }), /another build/);
});
