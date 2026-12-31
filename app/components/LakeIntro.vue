<script setup lang="ts">
  defineProps<{ ready: boolean }>();

  const emit = defineEmits<{ dismiss: [] }>();
  const intro = useTemplateRef("intro");

  function dismiss() {
    emit("dismiss");
  }

  onMounted(() => {
    // CSS may have skipped the intro or finished before Vue attached its listeners.
    const playing = intro.value?.getAnimations().some((animation) => animation.playState !== "finished");
    if (!playing) return dismiss();

    window.addEventListener("keydown", dismiss);
  });

  onBeforeUnmount(() => window.removeEventListener("keydown", dismiss));
</script>

<template>
  <button
    ref="intro"
    type="button"
    class="intro"
    :class="{ ready }"
    aria-label="Skip intro"
    @click="dismiss"
    @animationend.self="dismiss"
    @animationcancel.self="dismiss"
  >
    <SunriseMark />
  </button>
</template>

<style>
  /* Keep the timer visible by default, including when scripts are disabled. */
  .intro {
    display: none;
    position: fixed;
    inset: 0;
    z-index: 3;
    width: 100%;
    height: 100%;
    overflow: hidden;
    border-radius: 0;
    outline-offset: -4px;
    background:
      radial-gradient(ellipse at 50% 37%, #4a328d40, transparent 52%),
      linear-gradient(#080d2e80, #13103d88 45%, #20133c55 76%, #0e103235);
  }

  /* The pier and cat can arrive before the rest of the landscape. */
  .intro::before {
    content: "";
    position: absolute;
    inset: 0;
    background:
      radial-gradient(ellipse at 50% 75%, #efa27985, transparent 46%),
      linear-gradient(#0d1338, #342564 44%, #764475 72%, #151439);
    transition: opacity 520ms ease-out;
  }

  .intro.ready::before {
    opacity: 0;
  }

  @media (scripting: enabled) and (prefers-reduced-motion: no-preference) {
    /* A stalled image must never hold the timer behind the intro. */
    .intro,
    .intro ~ :is(header, main, footer) {
      animation: intro-reveal 460ms ease-out 3s both;
    }

    .intro.ready,
    .intro.ready ~ :is(header, main, footer) {
      animation-delay: 1.1s;
    }

    .intro {
      display: block;
      animation-direction: reverse;
    }
  }

  /* Fade out the wordmark before the timer appears in the same space. */
  @keyframes intro-reveal {
    0%,
    45% {
      opacity: 0;
      visibility: hidden;
    }

    to {
      opacity: 1;
      visibility: visible;
    }
  }
</style>
