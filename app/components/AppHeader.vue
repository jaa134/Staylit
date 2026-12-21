<script setup lang="ts">
  import { Hourglass, Info, Maximize, Minimize, Volume2, VolumeX } from "@lucide/vue";

  const props = defineProps<{ sound: AudioState }>();
  const emit = defineEmits<{ toggleSound: [] }>();
  const still = defineModel<boolean>("still", { required: true });

  const infoDialog = useTemplateRef("infoDialog");

  const soundLabel = computed(() => {
    if (props.sound === "starting") return "Cancel lake sounds";
    return props.sound === "playing" ? "Mute lake sounds" : "Play lake sounds";
  });

  const fullscreenLabel = computed(() => (fullscreen.value ? "Exit fullscreen" : "Enter fullscreen"));

  const fullscreen = ref(false);
  const canExpand = ref(true);
  const screenError = ref(false);

  function syncScreen() {
    fullscreen.value = !!document.fullscreenElement;
  }

  async function toggleScreen() {
    screenError.value = false;

    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch {
      screenError.value = true;
    }
  }

  onMounted(() => {
    canExpand.value = !!document.fullscreenEnabled;
    document.addEventListener("fullscreenchange", syncScreen);
  });

  onBeforeUnmount(() => {
    document.removeEventListener("fullscreenchange", syncScreen);
  });
</script>

<template>
  <header>
    <div class="brand">
      <img
        src="/sun.svg"
        width="38"
        height="38"
        alt=""
      />
      Staylit
    </div>

    <nav aria-label="Display and sound">
      <button
        class="round glass"
        :aria-label="soundLabel"
        :title="soundLabel"
        @click="emit('toggleSound')"
      >
        <Hourglass v-if="sound === 'starting'" />
        <Volume2 v-else-if="sound === 'playing'" />
        <VolumeX v-else />
      </button>

      <button
        v-if="canExpand"
        class="round glass"
        :aria-label="fullscreenLabel"
        :title="fullscreenLabel"
        @click="toggleScreen"
      >
        <Minimize v-if="fullscreen" />
        <Maximize v-else />
      </button>

      <button
        class="round glass"
        aria-label="How Staylit works"
        title="How Staylit works"
        @click="infoDialog?.open()"
      >
        <Info />
      </button>
    </nav>

    <span
      v-if="screenError || sound === 'failed'"
      role="alert"
      class="tool-error"
    >
      {{ sound === "failed" ? "Audio is unavailable." : "Fullscreen is unavailable." }}
    </span>
  </header>

  <SiteDialog
    ref="infoDialog"
    title="How Staylit works"
  >
    <p>Pick a duration and start a session. Choose ∞ to keep your screen awake until you stop.</p>

    <p>
      <strong>Keep this tab visible.</strong> Switching tabs or minimizing the window releases the wake lock. The timer
      keeps counting, and Staylit requests the lock again when you return.
    </p>

    <p>
      Your device can still sleep if you close the lid, lock it, or enter power saving mode. Keeping the screen on uses
      more battery.
    </p>

    <p>Fish while you wait. The timer keeps running, and lake sounds stop when the session ends.</p>

    <label class="motion">
      <input
        v-model="still"
        type="checkbox"
      />
      Pause scenery animations
    </label>
  </SiteDialog>
</template>
