<script setup lang="ts">
  import { Fish, RotateCcw } from "@lucide/vue";
  const emit = defineEmits<{
    cast: [value: boolean];
    bite: [value: boolean];
    catch: [index: number];
    cue: [success: boolean];
  }>();
  const props = defineProps<{ catches: number[] }>();
  const species = ["Ember perch", "Ripple trout", "Cherry salmon", "Twilight bass", "Leaf carp", "Golden koi"];
  const phase = ref<"ready" | "waiting" | "bite" | "early" | "late" | "caught">("ready");
  const last = computed(() => props.catches.at(-1) ?? 0);
  const title = computed(
    () =>
      ({
        ready: "Go fishing",
        waiting: "Watching the float…",
        bite: "You’ve got a bite!",
        early: "A little too soon!",
        late: "It got away!",
        caught: "Caught " + species[last.value] + "!",
      })[phase.value],
  );
  let timeout: number;
  let biteEnds = 0;
  function change(next: typeof phase.value) {
    phase.value = next;
    emit("cast", next === "waiting" || next === "bite");
    emit("bite", next === "bite");
  }
  function reel() {
    window.clearTimeout(timeout);
    if (phase.value === "waiting") {
      change("early");
    } else if (phase.value === "bite") {
      if (performance.now() > biteEnds) return change("late");
      const roll = Math.random();
      const index = [0.32, 0.56, 0.74, 0.87, 0.97, 1].findIndex((upper) => roll < upper);
      emit("catch", index);
      change("caught");
      emit("cue", true);
    } else {
      change("waiting");
      timeout = window.setTimeout(
        () => {
          change("bite");
          biteEnds = performance.now() + 3000;
          emit("cue", false);
          timeout = window.setTimeout(() => change("late"), 3000);
        },
        1800 + Math.random() * 3400,
      );
    }
  }
  onBeforeUnmount(() => {
    window.clearTimeout(timeout);
    change("ready");
  });
</script>

<template>
  <section class="fishing">
    <div
      class="collection"
      aria-label="Fish collection"
    >
      <img
        v-for="(fish, i) in species"
        :key="fish"
        :src="'/art/fish-' + i + '.png'"
        :class="{ unknown: !catches.includes(i) }"
        :title="catches.includes(i) ? fish : 'Undiscovered fish'"
        :alt="catches.includes(i) ? fish : 'Undiscovered fish'"
      />
    </div>
    <p class="total">{{ catches.length }} caught · {{ new Set(catches).size }} of 6 species</p>
    <div role="status">
      <h1>{{ title }}</h1>
      <p v-if="phase === 'bite'">Reel in before the fish escapes.</p>
      <p v-else-if="phase === 'waiting'">Wait for a bite before you reel in.</p>
      <p v-else>Cast your line, then reel in when a fish bites.</p>
    </div>
    <button
      class="cta"
      :class="{ hook: phase === 'bite' }"
      @click="reel"
    >
      <RotateCcw v-if="phase === 'waiting' || phase === 'bite'" /><Fish v-else />
      {{
        phase === "waiting" ? "Reel in" : phase === "bite" ? "Reel in!" : phase === "ready" ? "Cast line" : "Cast again"
      }}
    </button>
  </section>
</template>
<style scoped>
  .fishing {
    display: flex;
    align-items: center;
    flex-direction: column;
    gap: 1rem;
    text-align: center;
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
    margin: 0;
    text-wrap: balance;
  }
  .hook {
    background: #89ffd3;
    box-shadow:
      0 4px #3eb795,
      0 8px 35px #68ffb5a6;
  }
</style>
