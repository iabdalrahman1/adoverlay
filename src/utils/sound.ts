// Real Web Audio API synthesizer for alert previews, fireworks sounds, and ambient music playback
// Zero broken external MP3 dependencies!

let audioCtx: AudioContext | null = null;
let musicInterval: number | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) {
    audioCtx = new Ctx();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function playAlertSound(type: 'chime' | 'pop' | 'fanfare' | 'sparkle' | 'none', volume = 0.4): void {
  if (type === 'none') return;
  const ctx = getCtx();
  if (!ctx) return;

  const now = ctx.currentTime;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.001, now);
  gain.gain.exponentialRampToValueAtTime(Math.max(0.01, Math.min(1, volume)) * 0.25, now + 0.02);
  gain.connect(ctx.destination);

  if (type === 'chime') {
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(523.25, now);
    osc.frequency.exponentialRampToValueAtTime(783.99, now + 0.14);
    osc.connect(gain);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.55);
    osc.start(now);
    osc.stop(now + 0.56);
    return;
  }

  if (type === 'pop') {
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(320, now);
    osc.frequency.exponentialRampToValueAtTime(640, now + 0.08);
    osc.connect(gain);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
    osc.start(now);
    osc.stop(now + 0.21);
    return;
  }

  if (type === 'fanfare') {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const noteGain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + idx * 0.09);
      noteGain.gain.setValueAtTime(0.001, now + idx * 0.09);
      noteGain.gain.exponentialRampToValueAtTime(volume * 0.16, now + idx * 0.09 + 0.02);
      noteGain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.09 + 0.35);
      osc.connect(noteGain);
      noteGain.connect(ctx.destination);
      osc.start(now + idx * 0.09);
      osc.stop(now + idx * 0.09 + 0.36);
    });
    return;
  }

  // sparkle
  const sparkleNotes = [880, 1174.66, 1396.91, 1760];
  sparkleNotes.forEach((freq, idx) => {
    const osc = ctx.createOscillator();
    const noteGain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now + idx * 0.055);
    noteGain.gain.setValueAtTime(0.001, now + idx * 0.055);
    noteGain.gain.exponentialRampToValueAtTime(volume * 0.12, now + idx * 0.055 + 0.015);
    noteGain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.055 + 0.28);
    osc.connect(noteGain);
    noteGain.connect(ctx.destination);
    osc.start(now + idx * 0.055);
    osc.stop(now + idx * 0.055 + 0.29);
  });
}

export function startAmbientSynth(baseFreq: number, bpm: number, volume = 0.25): void {
  stopAmbientSynth();
  const ctx = getCtx();
  if (!ctx) return;

  const chords = [
    [1, 1.2, 1.5],
    [0.89, 1.12, 1.33],
    [0.8, 1, 1.2],
    [0.75, 0.94, 1.12],
  ];
  let step = 0;
  const intervalMs = Math.max(600, Math.round((60 / Math.max(60, bpm)) * 2000));

  const playChord = () => {
    if (!ctx) return;
    const now = ctx.currentTime;
    const ratioSet = chords[step % chords.length];
    step += 1;
    ratioSet.forEach((ratio) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(baseFreq * ratio, now);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(volume * 0.04, now + 0.45);
      g.gain.exponentialRampToValueAtTime(0.0001, now + intervalMs / 1000);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + intervalMs / 1000 + 0.05);
    });
  };

  playChord();
  musicInterval = window.setInterval(playChord, intervalMs);
}

export function stopAmbientSynth(): void {
  if (musicInterval !== null) {
    window.clearInterval(musicInterval);
    musicInterval = null;
  }
}

export function speakTextTTS(
  text: string,
  options: { lang?: string; rate?: number; pitch?: number; volume?: number; voiceURI?: string } = {},
  onEnd?: () => void
): boolean {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return false;
  }
  window.speechSynthesis.cancel();
  const utter = new SpeechSynthesisUtterance(text);
  utter.lang = options.lang || 'ar-SA';
  utter.rate = options.rate ?? 1;
  utter.pitch = options.pitch ?? 1;
  utter.volume = options.volume ?? 0.9;
  if (options.voiceURI) {
    const match = window.speechSynthesis.getVoices().find((v) => v.voiceURI === options.voiceURI);
    if (match) utter.voice = match;
  }
  utter.onend = () => onEnd?.();
  utter.onerror = () => onEnd?.();
  window.speechSynthesis.speak(utter);
  return true;
}
