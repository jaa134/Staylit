import assert from "node:assert/strict";
import { setTimeout as wait } from "node:timers/promises";

async function download(site, path, id, attempt, timeout) {
  const url = new URL(path, site);
  url.searchParams.set("release", id);
  url.searchParams.set("attempt", String(attempt));

  try {
    const response = await fetch(url, {
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(timeout),
    });

    if (!response.ok) throw new Error("HTTP " + response.status);
    return Buffer.from(await response.arrayBuffer());
  } catch (error) {
    throw new Error(url.pathname + " — " + (error.cause?.code ?? error.message), { cause: error });
  }
}

export async function verifyLive({ site, id, assets, read, retryMs = 10000, timeoutMs = 180000 }) {
  const root = new URL(site);
  assert(root.protocol === "https:" && root.href === root.origin + "/", "HOSTINGER_URL must be an HTTPS site root");

  // Hostinger pulls asynchronously. Recheck the build ID on every retry, then
  // resume at the first unverified asset without a burst of parallel downloads.
  const pending = new Set(assets);
  const deadline = Date.now() + timeoutMs;

  for (let attempt = 1; ; attempt++) {
    const get = (path) => download(root, path, id, attempt, Math.max(1, Math.min(15000, deadline - Date.now())));

    try {
      assert((await get("/")).includes(id), "The live homepage belongs to another build");

      for (const path of pending) {
        assert((await get(path)).equals(read(path)), "Live asset differs at /" + path);
        pending.delete(path);
      }
      return;
    } catch (error) {
      const remaining = deadline - Date.now();
      if (remaining <= 0) throw error;

      if (attempt === 3 && process.env.GITHUB_ACTIONS) {
        console.warn("::warning title=Waiting for Hostinger::" + error.message);
      }

      console.warn("Live verification attempt", attempt, error.message);
      await wait(Math.min(retryMs, remaining));
    }
  }
}
