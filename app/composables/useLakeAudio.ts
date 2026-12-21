// A low-pass filtered noise bed swells at two different rates like water lapping.
export function useLakeAudio() {
  let context: AudioContext | undefined;
  const sound = ref(false);
  const failed = ref(false);

  function close() {
    void context?.close();
    context = undefined;
    sound.value = false;
  }

  async function toggleSound() {
    failed.value = false;
    if (context) return close();
    try {
      const ctx = (context = new AudioContext());
      await ctx.resume();
      if (ctx !== context) return;
      const buffer = ctx.createBuffer(1, ctx.sampleRate * 6, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      const noise = ctx.createBufferSource();
      noise.buffer = buffer;
      noise.loop = true;
      const filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.value = 560;
      const gain = ctx.createGain();
      gain.gain.value = 0;
      gain.gain.linearRampToValueAtTime(0.19, ctx.currentTime + 1.2);
      for (const frequency of [0.133, 0.256]) {
        const wave = ctx.createOscillator();
        wave.frequency.value = frequency;
        const swell = ctx.createGain();
        swell.gain.value = 0.063;
        wave.connect(swell).connect(gain.gain);
        wave.start();
      }
      noise.connect(filter).connect(gain).connect(ctx.destination);
      noise.start();
      sound.value = true;
    } catch {
      close();
      failed.value = true;
    }
  }

  function cue(success: boolean) {
    const ctx = context;
    if (!ctx || !sound.value) return;
    const notes = success ? [523, 659, 784] : [660, 880];
    notes.forEach((frequency, i) => {
      const tone = ctx.createOscillator();
      tone.frequency.value = frequency;
      const amp = ctx.createGain();
      const time = ctx.currentTime + i * 0.12;
      amp.gain.value = 0.065;
      amp.gain.exponentialRampToValueAtTime(0.0001, time + 0.62);
      tone.connect(amp).connect(ctx.destination);
      tone.start(time);
      tone.stop(time + 0.65);
    });
  }
  onBeforeUnmount(close);
  return { sound, toggleSound, cue, failed };
}
