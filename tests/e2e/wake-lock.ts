import type { Page } from "@playwright/test";

interface MockWakeLock extends WakeLock {
  history: string[];
  visibility(hidden: boolean): void;
  interrupt(): void;
  resolve(): void;
}

export async function mockLock(page: Page, { deferred = false } = {}) {
  await page.addInitScript((deferred) => {
    const api = {
      history: [] as string[],
      resolve: () => {},
      interrupt: () => {},
      visibility(hidden: boolean) {
        Object.defineProperty(document, "hidden", { value: hidden, configurable: true });
        document.dispatchEvent(new Event("visibilitychange"));
      },
      async request(kind: string) {
        this.history.push(kind);
        if (deferred) await new Promise<void>((done) => (this.resolve = done));
        const lock = Object.assign(new EventTarget(), {
          released: false,
          release: async () => {
            api.history.push("release");
            lock.released = true;
            lock.dispatchEvent(new Event("release"));
          },
        });
        this.interrupt = lock.release;
        return lock;
      },
    };
    Object.defineProperty(navigator, "wakeLock", { value: api });
  }, deferred);

  return {
    events: () => page.evaluate(() => (navigator.wakeLock as MockWakeLock).history),
    interrupt: () => page.evaluate(() => (navigator.wakeLock as MockWakeLock).interrupt()),
    grant: () => page.evaluate(() => (navigator.wakeLock as MockWakeLock).resolve()),
    setHidden: (hidden: boolean) =>
      page.evaluate((hidden) => (navigator.wakeLock as MockWakeLock).visibility(hidden), hidden),
  };
}
