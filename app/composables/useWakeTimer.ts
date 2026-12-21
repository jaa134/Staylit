type State = "idle" | "requesting" | "active" | "hidden" | "interrupted" | "finished" | "denied";
type Clock = { startedAt: number; deadline: number | null };

const minuteMs = 60_000;
const activeLabels: Partial<Record<State, string>> = {
  requesting: "Requesting wake lock…",
  active: "Screen awake",
  hidden: "Wake lock paused",
  interrupted: "Screen may sleep",
};
const messages: Partial<Record<State, string>> = {
  finished: "Time’s up. Your screen can sleep again.",
  interrupted: "Wake lock lost. Your screen may sleep.",
  denied: "Couldn’t keep the screen awake. Check power saving and browser permissions, then try again.",
};

export function useWakeTimer() {
  // Zero minutes is open-ended. The configured duration survives an extension.
  const minutes = ref(30);
  const state = ref<State>("idle");
  const seconds = ref(0);
  const unavailable = ref("");
  const notice = computed(() => messages[state.value] ?? "");
  const running = computed(() => activeLabels[state.value] !== undefined);
  const status = computed(() => activeLabels[state.value] ?? "Keep your screen awake");
  const display = computed(() => {
    if (running.value) return formatTime(seconds.value);
    return minutes.value ? formatTime(minutes.value * 60) : "∞";
  });

  let clock: Clock | null = null;
  let tick: number | undefined;
  let lock: WakeLockSentinel | null = null;
  let generation = 0;

  function selectDuration(value: number) {
    if (running.value) return;
    minutes.value = value;
    state.value = "idle";
  }

  function release() {
    // Invalidate pending requests before releasing the current lock.
    generation++;
    const current = lock;
    lock = null;
    if (current) void current.release().catch(() => {});
  }

  function end(next: "idle" | "finished") {
    window.clearTimeout(tick);
    release();
    clock = null;
    state.value = next;
  }
  function stop() {
    end("idle");
  }

  function sync() {
    window.clearTimeout(tick);
    if (!clock) return;
    const now = Date.now();
    const { startedAt, deadline } = clock;
    seconds.value = sessionSeconds(startedAt, deadline, now);
    if (deadline !== null && seconds.value === 0) return end("finished");
    tick = window.setTimeout(sync, 1000 - ((now - startedAt) % 1000));
  }

  function extend() {
    if (!clock || clock.deadline === null) return;
    clock.deadline += 5 * minuteMs;
    sync();
  }

  function activate(acquired: WakeLockSentinel) {
    lock = acquired;
    acquired.addEventListener(
      "release",
      () => {
        if (lock !== acquired) return;
        lock = null;
        state.value = document.hidden ? "hidden" : "interrupted";
      },
      { once: true },
    );
    // Start on the first grant only. A returning tab keeps the original deadline.
    if (!clock) {
      const startedAt = Date.now();
      clock = { startedAt, deadline: minutes.value ? startedAt + minutes.value * minuteMs : null };
    }
    state.value = "active";
    sync();
  }

  async function acquire() {
    const ticket = ++generation;
    state.value = "requesting";
    try {
      const acquired = await navigator.wakeLock.request("screen");
      if (ticket !== generation) {
        await acquired.release();
        return;
      }
      if (acquired.released) state.value = "interrupted";
      else activate(acquired);
    } catch {
      if (ticket === generation) state.value = clock ? "interrupted" : "denied";
    }
  }

  function start() {
    if (unavailable.value || running.value) return;
    seconds.value = minutes.value * 60;
    void acquire();
  }
  function retry() {
    if (state.value === "interrupted") void acquire();
  }

  function visibilityChanged() {
    sync();
    if (!running.value) return;
    if (document.hidden) {
      release();
      state.value = "hidden";
    } else if (state.value === "hidden") void acquire();
  }

  onMounted(() => {
    if (!window.isSecureContext) unavailable.value = "Open Staylit over HTTPS or localhost to keep your screen awake.";
    else if (!navigator.wakeLock?.request)
      unavailable.value = "This browser doesn’t support screen wake locks. Try an up-to-date browser.";
    document.addEventListener("visibilitychange", visibilityChanged);
    window.addEventListener("pagehide", stop);
  });
  onBeforeUnmount(() => {
    document.removeEventListener("visibilitychange", visibilityChanged);
    window.removeEventListener("pagehide", stop);
    stop();
  });

  return {
    minutes: readonly(minutes),
    state: readonly(state),
    display,
    status,
    running,
    notice,
    unavailable: readonly(unavailable),
    selectDuration,
    start,
    stop,
    retry,
    extend,
  };
}
