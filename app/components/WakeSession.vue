<script setup lang="ts">
  import { Clock3, Infinity as InfinityIcon, Play, Plus, RefreshCw, Square } from "@lucide/vue";

  const props = defineProps<{ playing: boolean }>();
  const duration = defineModel<DurationChoice>({ required: true });
  const emit = defineEmits<{ end: [] }>();

  const { display, state, deadline, running, start, stop, retry, extend, unavailable } = useWakeTimer(duration, () =>
    emit("end"),
  );

  const headline = "Keep your screen awake";

  const labels = {
    idle: headline,
    requesting: "Requesting wake lock…",
    active: "Screen awake",
    hidden: "Wake lock paused",
    interrupted: "Screen may sleep",
    timeout: "Screen may sleep",
    finished: "Time’s up",
    denied: headline,
  };

  const status = computed(() => labels[state.value]);

  const endTime = computed(() =>
    deadline.value === null
      ? null
      : new Date(deadline.value).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" }),
  );

  const timerLabel = computed(() => {
    if (!duration.value.minutes) return running.value ? "Elapsed time" : "Until stopped";
    return running.value ? "Time remaining" : "Selected duration";
  });

  const feedback = computed(() => {
    if (props.playing) return state.value === "finished" ? "Time’s up. Your screen can sleep again." : "";

    if (state.value === "denied")
      return "Couldn’t keep the screen awake. Check power saving and browser permissions, then try again.";

    return unavailable.value;
  });

  const retryMessage = computed(() => {
    if (state.value === "timeout") return "Request timed out";
    if (state.value === "interrupted") return "Wake lock lost";
    return "";
  });

  const stopLabel = computed(() => (state.value === "requesting" ? "Cancel" : "Stop session"));

  useHead({
    title: () => {
      if (state.value === "finished") return "Time’s up – Staylit";
      if (!running.value) return "Staylit – " + headline;
      if (state.value === "hidden") return status.value + " – Staylit";
      return display.value + " · " + status.value + " – Staylit";
    },
  });
</script>

<template>
  <main :class="{ gaming: playing }">
    <template v-if="!playing">
      <h1 aria-live="polite">
        <i
          v-if="state === 'active'"
          class="live"
        />{{ status }}
      </h1>

      <div
        role="timer"
        :aria-label="timerLabel"
        class="time"
        :class="{ long: display.length > 5 }"
      >
        <InfinityIcon
          v-if="display === '∞'"
          :stroke-width="2.3"
        />
        <template v-else>
          <span
            v-for="(digit, i) in display"
            :key="i"
            :class="{ separator: digit === ':' }"
          >
            {{ digit }}
          </span>
        </template>
      </div>

      <DurationPicker
        v-if="!running"
        v-model="duration"
      />
      <div
        v-else
        class="session-details"
      >
        <div
          v-if="state === 'active'"
          class="session-summary glass"
        >
          <Clock3 v-if="endTime" />
          <InfinityIcon v-else />

          <div>
            <strong>{{ endTime ? "Ends at " + endTime : "Counting up" }}</strong>
            <span>Keep this tab visible</span>
          </div>

          <button
            v-if="endTime"
            aria-label="Add 5 minutes"
            class="small"
            @click="extend"
          >
            <Plus />
            5 minutes
          </button>
        </div>

        <div
          v-else-if="retryMessage"
          class="session-summary glass"
        >
          {{ retryMessage }}

          <button
            aria-label="Retry wake lock"
            class="small"
            @click="retry"
          >
            <RefreshCw />
            Retry
          </button>
        </div>
      </div>

      <button
        class="cta"
        :disabled="!!unavailable"
        @click="running ? stop() : start()"
      >
        <template v-if="running">
          <Square fill="currentColor" />
          {{ stopLabel }}
        </template>
        <template v-else>
          <Play fill="currentColor" />
          {{ state === "finished" ? "Start again" : "Start session" }}
        </template>
      </button>
    </template>

    <template v-else>
      <slot />

      <div
        v-if="running"
        class="game-timer glass"
      >
        <span aria-live="polite">
          <i
            v-if="state === 'active'"
            class="live"
          />{{ retryMessage || status }}
        </span>

        <button
          v-if="retryMessage"
          class="retry"
          aria-label="Retry wake lock"
          @click="retry"
        >
          <RefreshCw />
          Retry
        </button>
        <template v-else> · {{ display }}</template>

        <button
          :aria-label="stopLabel"
          :title="stopLabel"
          @click="stop"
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
</template>
