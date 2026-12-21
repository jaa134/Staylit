<script setup lang="ts">
  import { Fish, RotateCcw } from "@lucide/vue";

  const emit = defineEmits<{
    line: [state: FishingLine];
    cue: [event: FishingCue];
  }>();

  const actionButton = useTemplateRef<HTMLButtonElement>("actionButton");

  const { phase, canReel, lastCatch, collection, reel } = useFishingGame(
    (line) => emit("line", line),
    (cue) => emit("cue", cue),
  );

  const title = computed(() => {
    switch (phase.value) {
      case "waiting":
        return "Watching the float…";
      case "bite":
        return "You’ve got a bite!";
      case "early":
        return "A little too soon!";
      case "late":
        return "It got away!";
      case "caught":
        return "Caught " + lastCatch.value + "!";
      default:
        return "Go fishing";
    }
  });

  const actionLabel = computed(() => {
    if (phase.value === "waiting") return "Reel in";
    if (phase.value === "bite") return "Reel in!";
    return phase.value === "ready" ? "Cast line" : "Cast again";
  });

  onMounted(() => actionButton.value?.focus({ preventScroll: true }));
</script>

<template>
  <section class="fishing">
    <div
      class="collection"
      aria-label="Fish collection"
    >
      <img
        v-for="(fish, i) in fishSpecies"
        :key="fish.name"
        :src="'/art/fish-' + i + '.png'"
        :class="{ unknown: !collection.discovered.has(i) }"
        :title="collection.discovered.has(i) ? fish.name : 'Undiscovered fish'"
        :alt="collection.discovered.has(i) ? fish.name : 'Undiscovered fish'"
      />
    </div>

    <p class="total">
      {{ collection.total }} caught · {{ collection.discovered.size }} of {{ fishSpecies.length }} species
    </p>

    <div role="status">
      <h1>{{ title }}</h1>
      <p v-if="phase === 'bite'">Reel in before the fish escapes.</p>
      <p v-else-if="phase === 'waiting'">Wait for a bite before you reel in.</p>
      <p v-else>Cast your line, then reel in when a fish bites.</p>
    </div>

    <button
      ref="actionButton"
      class="cta"
      :class="{ hook: phase === 'bite' }"
      @click="reel"
    >
      <RotateCcw v-if="canReel" />
      <Fish v-else />
      {{ actionLabel }}
    </button>
  </section>
</template>

<style scoped>
  .fishing {
    display: flex;
    align-items: center;
    flex-direction: column;
    gap: 1rem;
  }

  .collection {
    display: flex;
    gap: 8px;
    align-items: center;
  }

  .collection img {
    width: clamp(36px, 11vw, 56px);
    aspect-ratio: 26 / 16;
    image-rendering: pixelated;
  }

  .unknown {
    filter: brightness(0) invert(1);
    opacity: 0.35;
  }

  .total {
    font-size: 0.9rem;
    font-weight: 600;
  }

  .fishing h1 {
    font-size: clamp(1.65rem, 4vw, 2.5rem);
    margin: 0.25em 0;
  }

  .fishing p {
    text-wrap: balance;
  }

  .hook {
    background: #89ffd3;
    box-shadow:
      0 4px #3eb795,
      0 8px 35px #68ffb5a6;
  }
</style>
