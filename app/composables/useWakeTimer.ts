type Clock = { startedAt: number; deadline: number | null };

const minuteMs = 60_000;

export function useWakeTimer(duration: Readonly<Ref<DurationChoice>>, onEnd: () => void) {
  const lock = useScreenWakeLock();
  const hidden = usePageHidden();

  const finished = ref(false);
  const clock = shallowRef<Clock | null>(null);
  const seconds = ref(0);

  const state = computed(() => {
    if (finished.value) return "finished";
    if (lock.state.value === "denied" && clock.value) return "interrupted";
    return lock.state.value;
  });

  const running = computed(() => !["idle", "finished", "denied"].includes(state.value));
  const deadline = computed(() => clock.value?.deadline ?? null);

  const display = computed(() => {
    if (running.value) return formatTime(seconds.value);

    const { minutes } = duration.value;
    return minutes ? formatTime(minutes * 60) : "∞";
  });

  let tick: number | undefined;

  watch(duration, () => {
    if (!running.value) {
      finished.value = false;
      lock.release();
    }
  });

  function end(next: "idle" | "finished") {
    window.clearTimeout(tick);
    lock.release();
    finished.value = next === "finished";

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
    if (hidden.value) {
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

  // Only the first grant starts the clock. Reacquiring keeps the same deadline.
  watch(lock.state, (next) => {
    if (next !== "active") return;

    if (!clock.value) {
      const startedAt = Date.now();
      const { minutes } = duration.value;
      clock.value = { startedAt, deadline: minutes ? startedAt + minutes * minuteMs : null };
    }

    sync();
  });

  function start() {
    if (lock.unavailable.value || running.value || hidden.value) return;

    finished.value = false;
    seconds.value = duration.value.minutes * 60;
    void lock.request();
  }

  function retry() {
    if (state.value !== "interrupted" && state.value !== "timeout") return;

    sync();
    if (running.value && !hidden.value) void lock.request();
  }

  watch(
    hidden,
    (isHidden) => {
      sync();
      if (!running.value) return;

      if (isHidden) lock.release("hidden");
      else if (state.value === "hidden") void lock.request();
    },
    { flush: "sync" },
  );

  onMounted(() => window.addEventListener("pagehide", stop));

  onBeforeUnmount(() => {
    window.removeEventListener("pagehide", stop);
    stop();
  });

  return {
    state,
    display,
    deadline,
    running,
    unavailable: lock.unavailable,
    start,
    stop,
    retry,
    extend,
  };
}
