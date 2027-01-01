// Short synthesized cues stay available offline. Arm audio on a user gesture,
// never create an audio context in the timer's stop handler.
const melodies = {
  solve: [659.25, 880],
  record: [659.25, 830.61, 987.77, 1318.51],
  eight: [784],
  twelve: [988, 988],
};
let context: AudioContext | undefined;
export function armAudio() {
  try {
    context ??= new AudioContext();
    if (context.state === "suspended") context.resume().catch(() => {});
  } catch {
    /* Audio is optional on older WebViews. */
  }
}
export function cue(key: keyof typeof melodies) {
  if (!context || context.state === "closed" || document.hidden) return;
  try {
    const audio = context;
    const start = audio.currentTime;
    melodies[key].forEach((frequency, i) => {
      const at = start + i * 0.095;
      const wave = audio.createOscillator(),
        gain = audio.createGain();
      wave.frequency.value = frequency;
      gain.gain.setValueAtTime(0, at);
      gain.gain.linearRampToValueAtTime(0.085, at + 0.009);
      gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.28);
      wave.connect(gain).connect(audio.destination);
      wave.start(at);
      wave.stop(at + 0.29);
    });
  } catch {
    /* Never interrupt a solve if the audio output changes. */
  }
}
