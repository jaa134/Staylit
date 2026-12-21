type Phase = "ready" | "waiting" | "bite" | "early" | "late" | "caught";

const biteWindowMs = 3000;

export function useFishingGame(onLine: (line: FishingLine) => void, onCue: (cue: FishingCue) => void) {
  // The collection survives view switches. A cast belongs to this visit only.
  const collection = useState("fish-collection", () => ({
    total: 0,
    discovered: new Set<number>(),
  }));

  const lastCatch = ref("");
  const phase = ref<Phase>("ready");
  const canReel = computed(() => phase.value === "waiting" || phase.value === "bite");

  const hidden = usePageHidden();
  const dialog = useActiveDialog();
  const paused = computed(() => hidden.value || dialog.value !== null);

  let timeout: number | undefined;
  let deadline = 0;
  let remaining = 0;

  function schedule(ms: number) {
    deadline = performance.now() + ms;
    timeout = window.setTimeout(advance, ms);
  }

  function advance() {
    if (phase.value === "bite") return finish("late");

    phase.value = "bite";
    onLine("bite");
    onCue("bite");
    schedule(biteWindowMs);
  }

  // Both the wait and the bite window measure time the player can actually play.
  watch(
    paused,
    (isPaused) => {
      if (!canReel.value) return;

      if (isPaused) {
        window.clearTimeout(timeout);
        remaining = Math.max(0, deadline - performance.now());
      } else {
        schedule(remaining);
      }
    },
    { flush: "sync" },
  );

  function finish(result: "early" | "late" | "caught") {
    window.clearTimeout(timeout);
    phase.value = result;
    onLine("idle");

    if (result === "caught") {
      const index = pickFish(Math.random());
      lastCatch.value = fishSpecies[index]!.name;
      collection.value.total++;
      collection.value.discovered.add(index);
      onCue("caught");
    }
  }

  function reel() {
    if (paused.value) return;
    if (phase.value === "waiting") return finish("early");
    if (phase.value === "bite") return finish(performance.now() > deadline ? "late" : "caught");

    phase.value = "waiting";
    onLine("cast");
    schedule(1800 + Math.random() * 3400);
  }

  onBeforeUnmount(() => {
    window.clearTimeout(timeout);
    onLine("idle");
  });

  return { phase, canReel, lastCatch, collection, reel };
}
