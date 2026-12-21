type LockState = "idle" | "requesting" | "active" | "hidden" | "interrupted" | "denied" | "timeout";

const requestTimeoutMs = 10_000;

export function useScreenWakeLock() {
  const state = ref<LockState>("idle");
  const unavailable = ref("");

  let lock: WakeLockSentinel | null = null;
  let timeout: number | undefined;
  let generation = 0;

  onMounted(() => {
    if (!window.isSecureContext) unavailable.value = "Open Staylit over HTTPS or localhost to keep your screen awake.";
    else if (!navigator.wakeLock?.request)
      unavailable.value = "This browser doesn’t support screen wake locks. Try an up-to-date browser.";
  });

  function release(next: "idle" | "hidden" | "timeout" = "idle") {
    // The browser cannot cancel a pending request. Invalidate it before a retry.
    generation++;
    window.clearTimeout(timeout);

    const current = lock;
    lock = null;
    state.value = next;

    if (current) void current.release().catch(() => {});
  }

  async function request() {
    if (unavailable.value || lock || state.value === "requesting") return;

    const ticket = ++generation;
    state.value = "requesting";
    timeout = window.setTimeout(() => release("timeout"), requestTimeoutMs);

    let acquired: WakeLockSentinel;
    try {
      acquired = await navigator.wakeLock.request("screen");
    } catch {
      if (ticket !== generation) return;

      window.clearTimeout(timeout);
      state.value = "denied";
      return;
    }

    if (ticket !== generation) {
      void acquired.release().catch(() => {});
      return;
    }

    window.clearTimeout(timeout);

    if (acquired.released) {
      state.value = "interrupted";
      return;
    }

    lock = acquired;

    acquired.addEventListener(
      "release",
      () => {
        if (lock !== acquired) return;
        lock = null;
        state.value = "interrupted";
      },
      { once: true },
    );

    state.value = "active";
  }

  return { state: readonly(state), unavailable: readonly(unavailable), request, release };
}
