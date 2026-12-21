<script setup lang="ts">
  import { ArrowLeft, ChevronLeft, ChevronRight, Gamepad2, MoonStar, Sunrise, Sunset } from "@lucide/vue";

  const playing = defineModel<boolean>("playing", { required: true });
  const sceneKey = defineModel<LakeSceneName>("scene", { required: true });
  const gameButton = useTemplateRef<HTMLButtonElement>("gameButton");
  const scenes = [
    { key: "sunset", name: "Sunset Lake", icon: Sunset },
    { key: "moonrise", name: "Aurora Lake", icon: MoonStar },
    { key: "daybreak", name: "Morning Lake", icon: Sunrise },
  ] as const;

  const sceneIndex = computed(() => scenes.findIndex((scene) => scene.key === sceneKey.value));
  const currentScene = computed(() => scenes[sceneIndex.value] ?? scenes[0]);
  function cycle(direction: -1 | 1) {
    const index = (sceneIndex.value + direction + scenes.length) % scenes.length;
    sceneKey.value = scenes[index]!.key;
  }
  function toggleGame() {
    if (playing.value) gameButton.value?.focus({ preventScroll: true });
    playing.value = !playing.value;
  }
  function onKey(event: KeyboardEvent) {
    if (event.key === "Escape" && playing.value && !document.querySelector("dialog[open]")) toggleGame();
  }
  onMounted(() => document.addEventListener("keydown", onKey));
  onBeforeUnmount(() => document.removeEventListener("keydown", onKey));
</script>

<template>
  <footer>
    <div
      class="scene-controls glass"
      role="group"
      aria-label="Lake scene"
    >
      <button
        type="button"
        aria-label="Previous scene"
        @click="cycle(-1)"
      >
        <ChevronLeft />
      </button>
      <span aria-live="polite"><component :is="currentScene.icon" />{{ currentScene.name }}</span>
      <button
        type="button"
        aria-label="Next scene"
        @click="cycle(1)"
      >
        <ChevronRight />
      </button>
    </div>
    <button
      ref="gameButton"
      class="glass game-button"
      @click="toggleGame"
    >
      <template v-if="playing"><ArrowLeft />Back to timer</template>
      <template v-else><Gamepad2 />Go fishing</template>
    </button>
  </footer>
</template>
