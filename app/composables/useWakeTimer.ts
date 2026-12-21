type State = "idle" | "requesting" | "active" | "hidden" | "interrupted" | "finished" | "denied";
type Clock = { startedAt: number; deadline: number | null };

const minuteMs = 60_000;

export function useWakeTimer(duration: Readonly<Ref<DurationChoice>>, onEnd: () => void) {
  const state = ref<State>("idle");
  const clock = shallowRef<Clock | null>(null);
  const seconds = ref(0);
  const unavailable = ref("");
  const running = computed(() => !["idle", "finished", "denied"].includes(state.value));
  const deadline = computed(() => clock.value?.deadline ?? null);
  const display = computed(() => {
    if (running.value) return formatTime(seconds.value);
    const { minutes } = duration.value;
    return minutes ? formatTime(minutes * 60) : "∞";
  });

  let tick: number | undefined;
  let lock: WakeLockSentinel | null = null;
  let generation = 0;

  watch(duration, () => {
    if (!running.value) state.value = "idle";
  });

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
    state.value = next;
    const started = clock.value !== null;
    clock.value = null;
    if (started) onEnd();
  }

  function stop() {
    end("idle");
  }

  function sync() {
    window.clearTimeout(tick);
    if (!clock.value) return;
    const now = Date.now();
    const { startedAt, deadline } = clock.value;
    seconds.value = sessionSeconds(startedAt, deadline, now);
    if (deadline !== null && seconds.value === 0) return end("finished");

    // A hidden tab only needs an expiry alarm. Recalculate from wall time on return.
    if (document.hidden) {
      if (deadline !== null) tick = window.setTimeout(sync, deadline - now);
      return;
    }
    tick = window.setTimeout(sync, 1000 - ((now - startedAt) % 1000));
  }

  function extend() {
    if (!clock.value || clock.value.deadline === null || state.value !== "active") return;
    if (clock.value.deadline <= Date.now()) return end("finished");
    clock.value = { ...clock.value, deadline: clock.value.deadline + 5 * minuteMs };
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
    if (!clock.value) {
      const startedAt = Date.now();
      const { minutes } = duration.value;
      clock.value = { startedAt, deadline: minutes ? startedAt + minutes * minuteMs : null };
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
      if (ticket === generation) state.value = clock.value ? "interrupted" : "denied";
    }
  }

  function start() {
    if (unavailable.value || running.value) return;
    seconds.value = duration.value.minutes * 60;
    void acquire();
  }

  function retry() {
    if (state.value !== "interrupted") return;
    sync();
    if (running.value) void acquire();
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
    state: readonly(state),
    display,
    deadline,
    running,
    unavailable: readonly(unavailable),
    start,
    stop,
    retry,
    extend,
  };
}
