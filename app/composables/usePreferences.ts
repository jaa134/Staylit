const storageKey = "staylit.preferences";

export function usePreferences() {
  const scene = ref<LakeSceneName>("sunset");
  const still = ref(false);
  const duration = ref<DurationChoice>({ minutes: 30, custom: false });

  onMounted(() => {
    try {
      const stored = localStorage.getItem(storageKey);

      if (stored) {
        const saved: Record<string, unknown> = JSON.parse(stored);
        const selected = lakeScenes.find(({ key }) => key === saved.scene);

        if (selected) scene.value = selected.key;
        if (typeof saved.still === "boolean") still.value = saved.still;
        if (isDurationChoice(saved.duration)) duration.value = saved.duration;
      }
    } catch {
      // Storage can be blocked or contain an invalid value. The defaults still work.
    }

    // Never restore a running session or start sound without a user action.
    watch([scene, still, duration], ([scene, still, duration]) => {
      try {
        localStorage.setItem(storageKey, JSON.stringify({ scene, still, duration }));
      } catch {
        // Keep the controls usable even when browser storage is full.
      }
    });
  });

  return { scene, still, duration };
}
