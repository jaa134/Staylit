<script setup lang="ts">
  const { sound, toggleSound, stopSound, cue } = useLakeAudio();
  const { scene, still, duration } = usePreferences();

  const sceneReady = ref(false);
  const showIntro = ref(true);

  onMounted(() => {
    if (still.value) showIntro.value = false;
  });

  const playing = ref(false);
  const line = ref<FishingLine>("idle");
</script>

<template>
  <div class="app">
    <LakeScene
      :scene="scene"
      :line="line"
      :still="still"
      @ready="sceneReady = true"
    />

    <LakeIntro
      v-if="showIntro"
      :ready="sceneReady"
      @dismiss="showIntro = false"
    />

    <AppHeader
      v-model:still="still"
      :sound="sound"
      @toggle-sound="toggleSound"
    />

    <WakeSession
      v-model="duration"
      :playing="playing"
      @end="stopSound"
    >
      <FishingGame
        @line="line = $event"
        @cue="cue"
      />
    </WakeSession>

    <AppFooter
      v-model:playing="playing"
      v-model:scene="scene"
    />
  </div>
</template>
