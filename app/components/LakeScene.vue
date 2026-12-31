<script setup lang="ts">
  const props = defineProps<{ scene: LakeSceneName; line: FishingLine; still: boolean }>();

  const landscape = useTemplateRef("landscape");
  const showIntro = ref(true);
  const landscapeReady = ref(false);

  onMounted(async () => {
    // Wait for the saved scene and motion preference before decoding the image.
    await nextTick();

    if (props.still) {
      showIntro.value = false;
      return;
    }

    try {
      await landscape.value?.decode();
    } catch {
      // A missing image should not delay the timer.
    }

    landscapeReady.value = true;
  });

  // Fixed positions keep the first frame identical before and after hydration.
  const sparks = Array.from({ length: 36 }, (_, i) => ({
    left: ((i * 137.53) % 100) + "%",
    top: 76 + ((i * 13.37) % 23) + "%",
    animationDelay: -i * 0.89 + "s",
    animationDuration: 5 + (i % 5) + "s",
  }));

  const ripples = Array.from({ length: 32 }, (_, i) => ({
    left: 24 + ((i * 17.07) % 49) + "%",
    top: 72.5 + ((i * 3.73) % 25) + "%",
    width: 0.32 + ((i * 3.12) % 1.7) + "%",
    animationDelay: -i * 0.51 + "s",
    animationDuration: 1.8 + (i % 4) * 0.65 + "s",
  }));
</script>

<template>
  <div
    aria-hidden="true"
    class="scene"
    :class="{ still }"
  >
    <picture>
      <source
        media="(min-aspect-ratio: 29/10)"
        :srcset="'/art/' + scene + '-ultra.png'"
      />
      <source
        media="(min-aspect-ratio: 2/1)"
        :srcset="'/art/' + scene + '-wide.png'"
      />
      <source
        media="(max-aspect-ratio: 2/3)"
        :srcset="'/art/' + scene + '-mobile.png'"
      />
      <source
        media="(max-aspect-ratio: 10/9)"
        :srcset="'/art/' + scene + '-tablet.png'"
      />
      <img
        ref="landscape"
        class="landscape"
        :src="'/art/' + scene + '.png'"
        alt=""
        fetchpriority="high"
      />
    </picture>

    <i class="meteor"></i>
    <i class="smoke"></i>

    <i
      v-for="(style, i) in ripples"
      :key="i"
      class="ripple"
      :style="style"
    ></i>

    <div
      class="pier"
      :class="line"
    >
      <img
        alt=""
        class="dock"
        src="/art/dock.png"
      />

      <div class="cat">
        <img
          alt=""
          src="/art/cat.png"
        />
        <div class="tail"></div>
      </div>

      <div class="bobber"></div>
      <div class="lamp"></div>
      <div class="splash"></div>
    </div>

    <i
      v-for="(style, i) in sparks"
      :key="'spark' + i"
      class="firefly"
      :style="style"
    ></i>
  </div>

  <LakeIntro
    v-if="showIntro"
    :ready="landscapeReady"
    @dismiss="showIntro = false"
  />
</template>

<style scoped>
  .scene,
  .landscape {
    position: absolute;
    inset: 0;
    height: 100%;
    width: 100%;
    pointer-events: none;
    overflow: hidden;
    image-rendering: pixelated;
  }

  .scene {
    background: #151d4a;
    isolation: isolate;
  }

  .meteor {
    position: absolute;
    top: 12%;
    left: 33%;
    width: 6vmax;
    height: 2px;
    background: linear-gradient(90deg, #fffcdd, transparent);
    transform: rotate(-32deg);
    opacity: 0;
    animation: shoot 19s linear infinite 4s;
  }

  @keyframes shoot {
    1% {
      opacity: 1;
    }

    5%,
    100% {
      opacity: 0;
      transform: rotate(-32deg) translateX(-24vw);
    }
  }

  .smoke {
    position: absolute;
    left: 16.7%;
    top: 69%;
    width: 0.75%;
    height: 1%;
    background: #ffd4d5;
    box-shadow:
      0.35vw -0.8vh #ffe2df,
      1vw -1.3vh #ffe2df;
    opacity: 0;
    animation: rise 5s infinite;
  }

  @keyframes rise {
    25% {
      opacity: 0.22;
    }

    100% {
      transform: translate(2vw, -6vh) scale(2);
      opacity: 0;
    }
  }

  .ripple {
    position: absolute;
    background: #fffccc;
    height: max(1px, 0.25vh);
    animation: glimmer 3s ease-in-out infinite;
    opacity: 0;
  }

  @keyframes glimmer {
    0%,
    85%,
    100% {
      transform: translateX(-12px) scaleX(0.15);
      opacity: 0;
    }

    35% {
      opacity: 0.7;
      transform: translateX(0) scaleX(0.94);
    }

    68% {
      transform: translateX(7px) scaleX(0.15);
      opacity: 0;
    }
  }

  .pier {
    position: absolute;
    width: min(42vw, 72vh);
    aspect-ratio: 255 / 105;
    right: 0;
    top: 70%;
  }

  .dock,
  .cat img,
  .tail {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
  }

  .cat {
    position: absolute;
    left: 38.4%;
    top: 22.9%;
    width: 20.39%;
    height: 36.19%;
  }

  .tail {
    background: url(/art/tail0.png) center/100% 100%;
    animation: swish 5s steps(1) infinite;
  }

  @keyframes swish {
    0%,
    40%,
    100% {
      background-image: url(/art/tail0.png);
    }

    44%,
    85% {
      background-image: url(/art/tail1.png);
    }

    48%,
    81% {
      background-image: url(/art/tail2.png);
    }

    52% {
      background-image: url(/art/tail3.png);
    }
  }

  .lamp {
    position: absolute;
    left: 60.8%;
    top: 34%;
    width: 16%;
    aspect-ratio: 1;
    background: radial-gradient(circle, #ffb92a99, transparent 65%);
    animation: flicker 4s infinite;
  }

  @keyframes flicker {
    50% {
      opacity: 0.54;
    }
  }

  .bobber {
    position: absolute;
    left: 5.89%;
    top: 72%;
    width: 2.75%;
    aspect-ratio: 0.8;
    background: linear-gradient(#ff4931 56%, #fffae2 56%);
    border: 1px solid #34182f;
    clip-path: polygon(
      25% 0,
      75% 0,
      75% 20%,
      100% 20%,
      100% 85%,
      75% 85%,
      75% 100%,
      25% 100%,
      25% 85%,
      0 85%,
      0 20%,
      25% 20%
    );
    animation: bob 3s steps(3) infinite;
  }

  .splash {
    position: absolute;
    border: 2px solid #fffacc;
    border-radius: 50%;
    left: 3.1%;
    top: 78%;
    width: 8%;
    height: 4%;
    opacity: 0.55;
    animation: wave 3s infinite;
  }

  @keyframes wave {
    0% {
      opacity: 0;
      transform: scale(0.3);
    }

    20% {
      opacity: 0.68;
    }

    100% {
      opacity: 0;
      transform: scale(1.8);
    }
  }

  @keyframes bob {
    50% {
      transform: translateY(18%);
    }
  }

  .cast .splash {
    animation-duration: 1.3s;
  }

  .bite .bobber,
  .bite .splash {
    animation-duration: 0.38s;
  }

  .bite .cat {
    transform: translateY(-6%);
  }

  .firefly {
    position: absolute;
    width: clamp(2px, 0.23vw, 5px);
    aspect-ratio: 1;
    background: #fff79f;
    box-shadow: 0 0 6px 2px #ffbf3cbd;
    opacity: 0;
    animation: firefly ease-in-out infinite;
  }

  @keyframes firefly {
    0% {
      transform: translate(0, 8px);
    }

    38% {
      opacity: 0.96;
    }

    64% {
      opacity: 0.44;
      transform: translate(16px, -17px);
    }

    100% {
      opacity: 0;
      transform: translate(21px, -34px);
    }
  }

  @media (min-aspect-ratio: 19/10) {
    .pier {
      width: 75vh;
      top: 67%;
    }
  }

  @media (max-aspect-ratio: 7/5) {
    .landscape {
      width: 120%;
      left: -10%;
    }

    .smoke {
      left: 10%;
    }

    .pier {
      width: 53vw;
      right: -6%;
    }
  }

  @media (max-aspect-ratio: 10/9) {
    .landscape {
      width: 100%;
      left: 0;
    }

    .smoke {
      left: 14%;
      top: 70%;
    }

    .pier {
      width: 62vw;
      right: -11%;
    }
  }

  @media (max-aspect-ratio: 4/5) {
    .pier {
      width: 76vw;
      top: 72%;
      right: -24%;
    }
  }

  @media (max-aspect-ratio: 2/3) {
    .smoke {
      left: 13%;
      top: 70%;
    }

    .pier {
      width: 89vw;
      top: 74%;
      right: -33%;
    }
  }

  @media (max-height: 620px) and (min-width: 450px) {
    .pier {
      width: min(53vw, 65vh);
      top: 66%;
      right: 0;
    }
  }

  /* Keep the sunset below the controls and the dock above the footer. */
  @media (max-width: 449px) and (max-height: 475px) {
    .landscape {
      min-height: 392px;
    }

    .smoke {
      top: max(70%, 274px);
    }

    .pier {
      width: min(53vw, 60vh);
      top: max(66%, 222px);
      right: -5%;
    }
  }

  .still * {
    animation: none;
  }

  @media (prefers-reduced-motion: reduce) {
    * {
      animation: none !important;
    }
  }
</style>
