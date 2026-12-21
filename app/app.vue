<script setup lang="ts">
  const { sound, toggleSound, stopSound, cue, failed } = useLakeAudio();
  const { scene, still, duration } = usePreferences();
  const playing = ref(false);
  const line = ref<FishingLine>("idle");
  const catches = ref<number[]>([]);
</script>

<template>
  <div class="app">
    <LakeScene
      :scene="scene"
      :line="line"
      :still="still"
    />
    <AppHeader
      v-model:still="still"
      :sound="sound"
      :audio-error="failed"
      @toggle-sound="toggleSound"
    />
    <WakeSession
      v-model="duration"
      :playing="playing"
      @end="stopSound"
    >
      <FishingGame
        :catches="catches"
        @line="line = $event"
        @catch="catches.push($event)"
        @cue="cue"
      />
    </WakeSession>
    <AppFooter
      v-model:playing="playing"
      v-model:scene="scene"
    />
  </div>
</template>
