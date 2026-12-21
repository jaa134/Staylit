<script setup lang="ts">
  import {
    ArrowLeft,
    ChevronLeft,
    ChevronRight,
    Clock3,
    Gamepad2,
    Info,
    Infinity as InfinityIcon,
    Maximize,
    Minimize,
    MoonStar,
    Play,
    Plus,
    Square,
    Sunrise,
    Sunset,
    Volume2,
    VolumeX,
    X,
  } from "@lucide/vue";

  const { minutes, display, state, running, start, stop, retry, extend, notice, unavailable } = useWakeTimer();
  const { sound, toggleSound, cue, failed } = useLakeAudio();
  const choices = [
    { value: 15, label: "15 min" },
    { value: 30, label: "30 min" },
    { value: 60, label: "1 hr" },
    { value: 120, label: "2 hr" },
    { value: 0, label: "Until stopped" },
  ];
  const custom = ref(false);
  const hours = ref<number | string>(0);
  const mins = ref<number | string>(30);
  const total = computed(() => toMinutes(hours.value, mins.value));
  const durationDialog = ref<HTMLDialogElement>();
  const infoDialog = ref<HTMLDialogElement>();
  const still = ref(false);

  const scenes = [
    { key: "sunset", name: "Sunset Lake", icon: Sunset },
    { key: "moonrise", name: "Aurora Lake", icon: MoonStar },
    { key: "daybreak", name: "Morning Lake", icon: Sunrise },
  ] as const;
  const sceneIndex = ref(0);
  const scene = computed(() => scenes[sceneIndex.value] ?? scenes[0]);
  function cycle(direction: number) {
    sceneIndex.value = (sceneIndex.value + direction + scenes.length) % scenes.length;
  }

  const playing = ref(false);
  const cast = ref(false);
  const bite = ref(false);
  const catches = ref<number[]>([]);
  const gameButton = ref<HTMLButtonElement>();
  const stage = ref<HTMLElement>();
  async function toggleGame() {
    playing.value = !playing.value;
    await nextTick();
    if (playing.value) stage.value?.querySelector("button")?.focus({ preventScroll: true });
    else gameButton.value?.focus({ preventScroll: true });
  }
  function onKey(event: KeyboardEvent) {
    if (event.key === "Escape" && playing.value && !document.querySelector("dialog[open]")) void toggleGame();
  }

  const feedback = computed(() => {
    if (playing.value && !running.value && state.value !== "finished") return "";
    return notice.value || unavailable.value;
  });
  const status = computed(
    () =>
      ({
        idle: "Keep your screen awake",
        requesting: "Requesting wake lock…",
        active: "Screen awake",
        hidden: "Wake lock paused",
        interrupted: "Screen may sleep",
        finished: "Keep your screen awake",
      })[state.value],
  );

  useHead({
    title: () =>
      running.value ? display.value + " · " + status.value + " – Staylit" : "Staylit – Keep your screen awake",
  });

  function select(value: number, isCustom = false) {
    minutes.value = value;
    custom.value = isCustom;
    notice.value = "";
  }
  function openCustom() {
    hours.value = Math.floor(minutes.value / 60);
    mins.value = minutes.value % 60;
    durationDialog.value?.showModal();
  }
  function applyCustom() {
    if (total.value === null) return;
    select(total.value, true);
    durationDialog.value?.close();
  }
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
    document.addEventListener("keydown", onKey);
  });
  onBeforeUnmount(() => {
    document.removeEventListener("fullscreenchange", syncScreen);
    document.removeEventListener("keydown", onKey);
  });
</script>

<template>
  <div class="app">
    <LakeScene
      :scene="scene.key"
      :cast="cast"
      :bite="bite"
      :still="still"
    />
    <header>
      <div class="brand">
        <img
          src="/sun.svg"
          width="38"
          height="38"
          alt=""
        />Staylit
      </div>
      <nav aria-label="Display and sound">
        <button
          class="round glass"
          :aria-label="sound ? 'Mute lake sounds' : 'Play lake sounds'"
          :title="sound ? 'Mute lake sounds' : 'Play lake sounds'"
          @click="toggleSound"
        >
          <Volume2 v-if="sound" /><VolumeX v-else />
        </button>
        <button
          v-if="canExpand"
          class="round glass"
          :aria-label="fullscreen ? 'Exit fullscreen' : 'Enter fullscreen'"
          :title="fullscreen ? 'Exit fullscreen' : 'Enter fullscreen'"
          @click="toggleScreen"
        >
          <Minimize v-if="fullscreen" /><Maximize v-else />
        </button>
        <button
          class="round glass"
          aria-label="How Staylit works"
          title="How Staylit works"
          @click="infoDialog?.showModal()"
        >
          <Info />
        </button>
      </nav>
      <span
        v-if="screenError || failed"
        role="alert"
        class="tool-error"
        >{{ failed ? "Audio is unavailable." : "Fullscreen is unavailable." }}</span
      >
    </header>

    <main
      ref="stage"
      :class="{ gaming: playing }"
    >
      <template v-if="!playing">
        <h1 aria-live="polite">
          <i
            v-if="state === 'active'"
            class="live"
          ></i
          >{{ status }}
        </h1>
        <div
          role="timer"
          :aria-label="minutes ? 'Time remaining' : running ? 'Elapsed time' : 'Until stopped'"
          class="time"
          :class="{ long: display.length > 5 }"
        >
          <InfinityIcon
            v-if="display === '∞'"
            :stroke-width="2.3"
          />
          <template v-else
            ><span
              v-for="(digit, i) in display"
              :key="i"
              :class="{ separator: digit === ':' }"
              >{{ digit }}</span
            ></template
          >
        </div>
        <div
          v-if="!running"
          class="durations glass"
          role="group"
          aria-label="Session duration"
        >
          <button
            v-for="option in choices"
            :key="option.value"
            :aria-label="option.label"
            :aria-pressed="!custom && minutes === option.value"
            :title="option.value === 0 ? option.label : undefined"
            @click="select(option.value)"
          >
            <template v-if="option.value">{{ option.label }}</template><InfinityIcon v-else />
          </button>
          <button
            :aria-pressed="custom"
            aria-haspopup="dialog"
            @click="openCustom"
          >
            <Clock3 />Custom
          </button>
        </div>
        <div
          v-else
          class="session-details"
        >
          <template v-if="state === 'interrupted'">
            <button
              class="glass small"
              @click="retry"
            >
              Retry wake lock
            </button>
          </template>
          <template v-else-if="state === 'active'">
            <span>{{ minutes ? "Keep this tab visible" : "Counting up · Keep this tab visible" }}</span>
            <button
              v-if="minutes"
              aria-label="Add 5 minutes"
              class="glass small"
              @click="extend"
            >
              <Plus />5 min
            </button>
          </template>
        </div>
        <button
          v-if="!running"
          class="cta"
          :disabled="!!unavailable"
          @click="start"
        >
          <Play fill="currentColor" /> Start session
        </button>
        <button
          v-else
          class="cta"
          @click="stop()"
        >
          <Square fill="currentColor" />{{ state === "requesting" ? "Cancel" : "Stop session" }}
        </button>
      </template>
      <template v-else>
        <FishingGame
          :catches="catches"
          @cast="cast = $event"
          @bite="bite = $event"
          @catch="catches.push($event)"
          @cue="cue"
        />
        <div
          v-if="running"
          class="game-timer glass"
        >
          <i
            v-if="state === 'active'"
            class="live"
          ></i
          >{{ status }} · {{ display }}
          <button
            aria-label="Stop session"
            @click="stop()"
          >
            <Square fill="currentColor" />
          </button>
        </div>
      </template>
      <div
        role="status"
        class="feedback"
      >
        <p v-if="feedback">{{ feedback }}</p>
      </div>
    </main>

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
        <span aria-live="polite"><component :is="scene.icon" />{{ scene.name }}</span>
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

    <dialog
      ref="durationDialog"
      aria-labelledby="custom-title"
    >
      <button
        class="round close"
        aria-label="Close"
        @click="durationDialog?.close()"
      >
        <X />
      </button>
      <h2 id="custom-title">Custom duration</h2>
      <form @submit.prevent="applyCustom">
        <div class="fields">
          <label
            >Hours<input
              v-model.number="hours"
              type="number"
              min="0"
              max="24"
              inputmode="numeric"
              required
              autofocus
              @focus="($event.target as HTMLInputElement).select()"
          /></label>
          <label
            >Minutes<input
              v-model.number="mins"
              type="number"
              min="0"
              max="59"
              inputmode="numeric"
              required
              @focus="($event.target as HTMLInputElement).select()"
          /></label>
        </div>
        <p
          class="hint"
          :class="{ invalid: total === null }"
        >
          Choose between 1 minute and 24 hours.
        </p>
        <button
          type="submit"
          class="cta"
          :disabled="total === null"
        >
          Set duration
        </button>
      </form>
    </dialog>

    <dialog
      ref="infoDialog"
      aria-labelledby="help-title"
    >
      <button
        class="round close"
        aria-label="Close"
        @click="infoDialog?.close()"
      >
        <X />
      </button>
      <h2 id="help-title">How Staylit works</h2>
      <p>Pick a duration and start a session. Choose ∞ to keep your screen awake until you stop.</p>
      <p>
        <strong>Keep this tab visible.</strong> Switching tabs or minimizing the window releases the wake lock. The
        timer keeps counting, and Staylit requests the lock again when you return.
      </p>
      <p>
        Your device can still sleep if you close the lid, lock it, or enter power saving mode. Keeping the screen on
        uses more battery.
      </p>
      <p>Try fishing while you wait. Your catch stays with you until you reload the page.</p>
      <label class="motion"
        ><input
          v-model="still"
          type="checkbox"
        />Pause scenery animations</label
      >
    </dialog>
  </div>
</template>
