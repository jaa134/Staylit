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
  <div
    ref="intro"
    class="intro"
    :class="{ ready }"
    @animationend.self="dismiss"
    @animationcancel.self="dismiss"
  >
    <div
      class="intro-mark"
      aria-hidden="true"
    >
      <div class="sunrise">
        <img
          src="/sun.svg"
          alt=""
        />

        <svg
          viewBox="0 0 128 44"
          fill="none"
          shape-rendering="crispEdges"
        >
          <g class="clouds">
            <path
              fill="#a478ba"
              d="M1 35h5v-3h7v-4h4v-3h9v3h4v4h5v2h6v3H1zM91 31h7v-3h4v-4h9v2h4v4h6v3h6v2H91z"
            />
            <path
              fill="#f59caa"
              d="M7 35h7v-3h7v-2h7v3h6v2h7v2H7zM91 32h9v-3h5v-2h6v2h3v3h7v2H91z"
            />
            <path
              fill="#ffcf91"
              d="M18 35h10v-2h6v2h9v2H18zM85 33h11v-2h8v2h5v2H85z"
            />
            <path
              fill="#de88b3"
              d="M28 40h11v1H28zM5 30h6v1H5zM104 39h10v1h-10zM80 37h16v1H80z"
            />
          </g>

          <path
            class="glint"
            fill="#fff2bd"
            d="M32 9h2v3h3v2h-3v3h-2v-3h-3v-2h3zM100 6h1v2h2v1h-2v2h-1V9h-2V8h2z"
          />
          <path
            class="glint"
            fill="#ffcc84"
            d="M91 13h2v3h3v2h-3v3h-2v-3h-3v-2h3zM15 16h1v2h2v1h-2v2h-1v-2h-2v-1h2z"
          />
        </svg>
      </div>

      <span>Staylit</span>

      <div class="light-trail">
        <i
          v-for="n in 12"
          :key="n"
          :style="{ animationDelay: n * 65 + 'ms' }"
        ></i>
      </div>
    </div>

    <button
      type="button"
      aria-label="Skip intro"
      @click="dismiss"
    ></button>
  </div>
</template>

<style scoped>
  .intro {
    position: fixed;
    inset: 0;
    z-index: 3;
    overflow: hidden;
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

  .intro button {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    border-radius: 0;
    outline-offset: -4px;
    transform: none;
  }

  .intro button:not(:focus-visible) {
    opacity: 0;
  }

  .intro-mark {
    position: absolute;
    top: 33%;
    left: 50%;
    transform: translate(-50%, -50%);
    font-size: min(18vw, 11vh, 128px);
    text-align: center;
  }

  .intro-mark::before {
    content: "";
    position: absolute;
    top: 0;
    left: 100%;
    width: 1.3em;
    height: 2px;
    background: linear-gradient(90deg, #fffac6, transparent);
    animation: comet 1s ease-out both;
  }

  .sunrise {
    position: relative;
    width: 4.8em;
    aspect-ratio: 128 / 44;
    background: radial-gradient(ellipse closest-side, #fdad5552, transparent);
  }

  .sunrise img {
    position: absolute;
    top: 10%;
    left: 31.25%;
    width: 37.5%;
    height: 90%;
    filter: drop-shadow(0 0 0.13em #ffb23980);
    animation: rise-in 760ms cubic-bezier(0.2, 0.82, 0.3, 1) both;
  }

  .sunrise svg {
    position: relative;
    width: 100%;
    height: 100%;
  }

  .clouds {
    transform-origin: 50% 80%;
    animation: part 960ms ease-out both;
  }

  .glint {
    animation: glint 840ms steps(3) infinite alternate;
  }

  .glint:last-child {
    animation-delay: -600ms;
  }

  .intro-mark span {
    display: block;
    font: 720 1em/1.04 var(--display);
    letter-spacing: -0.04em;
    text-shadow:
      0 0.045em #9b6da4,
      0 0.085em #392758,
      0 0.12em 0.25em #181337;
  }

  .light-trail {
    display: flex;
    gap: 0.045em;
    justify-content: center;
    margin-top: 0.42em;
  }

  .light-trail i {
    width: 0.12em;
    height: 0.075em;
    background: #fff3;
    animation: light 200ms ease-out forwards;
  }

  @keyframes comet {
    from {
      transform: rotate(-28deg) translateX(0.45em);
      opacity: 0;
    }

    28% {
      opacity: 1;
    }

    to {
      transform: rotate(-28deg) translateX(-2.15em);
      opacity: 0;
    }
  }

  @keyframes rise-in {
    from {
      transform: translateY(19%) scale(0.62) rotate(-16deg);
      opacity: 0.5;
    }

    72% {
      transform: translateY(-6%) scale(1.04) rotate(4deg);
    }
  }

  @keyframes part {
    from {
      transform: scaleX(0.7);
      opacity: 0;
    }
  }

  @keyframes glint {
    from {
      opacity: 0.2;
    }
  }

  @keyframes light {
    50% {
      background: #fffade;
      transform: translateY(-0.05em);
    }

    to {
      background: #ffda77;
      box-shadow: 0 0 0.1em #ffac46a6;
    }
  }
</style>
