import type { Page } from "@playwright/test";

// Headless Linux Firefox has no sound device. Render the real graph to memory on
// each close, so the test can check both the sound and its lifetime.
export async function captureAudio(page: Page) {
  await page.addInitScript(() => {
    const renders: Promise<boolean>[] = [];
    Object.assign(window, { renders });

    class MemoryAudio extends OfflineAudioContext {
      constructor() {
        super(1, 44100, 44100);
      }

      override async resume() {}

      async close() {
        renders.push(this.startRendering().then((buffer) => buffer.getChannelData(0).some((sample) => sample !== 0)));
      }
    }

    Object.defineProperty(window, "AudioContext", { value: MemoryAudio });
  });

  return () => page.evaluate(() => Promise.all((window as typeof window & { renders: Promise<boolean>[] }).renders));
}
