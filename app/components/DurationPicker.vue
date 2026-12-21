<script setup lang="ts">
  import { Clock3, Infinity as InfinityIcon } from "@lucide/vue";

  const duration = defineModel<DurationChoice>({ required: true });

  const hours = ref<number | string>(0);
  const mins = ref<number | string>(30);
  const total = computed(() => toMinutes(hours.value, mins.value));

  const durationDialog = useTemplateRef("durationDialog");

  function openCustom() {
    hours.value = Math.floor(duration.value.minutes / 60);
    mins.value = duration.value.minutes % 60;
    durationDialog.value?.open();
  }

  function applyCustom() {
    if (total.value === null) return;

    duration.value = { minutes: total.value, custom: true };
    durationDialog.value?.close();
  }
</script>

<template>
  <div
    class="durations glass"
    role="group"
    aria-label="Session duration"
  >
    <button
      v-for="option in durationPresets"
      :key="option.value"
      :aria-label="option.label"
      :aria-pressed="!duration.custom && duration.minutes === option.value"
      :title="option.value === 0 ? option.label : undefined"
      @click="duration = { minutes: option.value, custom: false }"
    >
      <template v-if="option.value">{{ option.label }}</template>
      <InfinityIcon v-else />
    </button>

    <button
      :aria-pressed="duration.custom"
      aria-haspopup="dialog"
      @click="openCustom"
    >
      <Clock3 />
      Custom
    </button>
  </div>

  <SiteDialog
    ref="durationDialog"
    title="Custom duration"
  >
    <form @submit.prevent="applyCustom">
      <div class="fields">
        <label>
          Hours
          <input
            v-model.number="hours"
            type="number"
            min="0"
            max="24"
            inputmode="numeric"
            required
            autofocus
            @focus="($event.target as HTMLInputElement).select()"
          />
        </label>

        <label>
          Minutes
          <input
            v-model.number="mins"
            type="number"
            min="0"
            max="59"
            inputmode="numeric"
            required
            @focus="($event.target as HTMLInputElement).select()"
          />
        </label>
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
  </SiteDialog>
</template>
