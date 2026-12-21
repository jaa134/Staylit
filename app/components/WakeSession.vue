<script setup lang="ts">
  import { Infinity as InfinityIcon, Play, Plus, Square } from "@lucide/vue";
  const props = defineProps<{ playing: boolean }>();
  const { minutes, display, state, status, running, start, stop, retry, extend, notice, unavailable, selectDuration } =
    useWakeTimer();
  const custom = ref(false);
  function select(value: number, isCustom: boolean) {
    selectDuration(value);
    custom.value = isCustom;
  }
  const feedback = computed(() => {
    if (props.playing && !running.value && state.value !== "finished") return "";
    return notice.value || unavailable.value;
  });

  useHead({
    title: () =>
      running.value ? display.value + " · " + status.value + " – Staylit" : "Staylit – Keep your screen awake",
  });
</script>

<template>
  <main :class="{ gaming: playing }">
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
      <DurationPicker
        v-if="!running"
        :minutes="minutes"
        :custom="custom"
        @select="select"
      />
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
      <slot />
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
</template>
