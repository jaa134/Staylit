type State = "idle" | "requesting" | "active" | "hidden" | "interrupted" | "finished";

export function useWakeTimer() {
  // Zero minutes means an open-ended session.
  const minutes = ref(30);
  const state = ref<State>("idle");
  const notice = ref("");
  const unavailable = ref("");
  const running = computed(() => state.value !== "idle" && state.value !== "finished");
  const seconds = ref(0);
  const display = computed(() => {
    if (!running.value) return minutes.value ? formatTime(minutes.value * 60) : "∞";
    return formatTime(seconds.value);
  });

  let lock: WakeLockSentinel | null = null;
  let startedAt: number | null = null;
  let deadline: number | null = null;
  let tick: number | undefined;
  let generation = 0;

  function release() {
    // A request may still resolve after Stop, a tab switch or a new session.
    generation++;
    const current = lock;
    lock = null;
    if (current) void current.release().catch(() => {});
  }

  function stop(finished = false) {
    window.clearTimeout(tick);
    release();
    deadline = null;
    startedAt = null;
    state.value = finished ? "finished" : "idle";
    notice.value = finished ? "Time’s up. Your screen can sleep again." : "";
  }

  function sync() {
    window.clearTimeout(tick);
    if (startedAt === null) return;
    const now = Date.now();
    seconds.value = sessionSeconds(startedAt, deadline, now);
    if (deadline !== null && seconds.value === 0) {
      stop(true);
      return;
    }
    const delay = 1000 - ((now - startedAt) % 1000);
    tick = window.setTimeout(sync, delay);
  }

  function interrupt() {
    state.value = "interrupted";
    notice.value = "Wake lock lost. Your screen may sleep.";
  }

  async function acquire() {
    const ticket = ++generation;
    state.value = "requesting";
    notice.value = "";
    try {
      const acquired = await navigator.wakeLock.request("screen");
      sync();
      if (ticket !== generation) {
        await acquired.release();
        return;
      }
      if (acquired.released) {
        interrupt();
        return;
      }
      lock = acquired;
      acquired.addEventListener(
        "release",
        () => {
          if (lock !== acquired) return;
          lock = null;
          if (document.hidden) state.value = "hidden";
          else interrupt();
        },
        { once: true },
      );
      if (startedAt === null) {
        startedAt = Date.now();
        deadline = minutes.value ? startedAt + minutes.value * 60000 : null;
        sync();
      }
      state.value = "active";
    } catch {
      if (ticket !== generation) return;
      if (startedAt !== null) interrupt();
      else {
        state.value = "idle";
        notice.value = "Couldn’t keep the screen awake. Check power saving and browser permissions, then try again.";
      }
    }
  }

  function start() {
    if (unavailable.value || running.value) return;
    seconds.value = minutes.value * 60;
    void acquire();
  }

  function extend() {
    if (deadline === null) return;
    deadline += 5 * 60000;
    sync();
  }

  function visibilityChanged() {
    sync();
    if (!running.value) return;
    if (document.hidden) {
      release();
      state.value = "hidden";
    } else if (state.value === "hidden") {
      void acquire();
    }
  }

  function leave() {
    stop();
  }
  onMounted(() => {
    if (!window.isSecureContext) unavailable.value = "Open Staylit over HTTPS or localhost to keep your screen awake.";
    else if (!navigator.wakeLock?.request)
      unavailable.value = "This browser doesn’t support screen wake locks. Try an up-to-date browser.";
    document.addEventListener("visibilitychange", visibilityChanged);
    window.addEventListener("pagehide", leave);
  });

  onBeforeUnmount(() => {
    document.removeEventListener("visibilitychange", visibilityChanged);
    window.removeEventListener("pagehide", leave);
    stop();
  });

  return { minutes, state, display, running, start, retry: acquire, extend, stop, notice, unavailable };
}
