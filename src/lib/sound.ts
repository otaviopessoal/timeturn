let ctx: AudioContext | null = null;
let noiseNode: AudioBufferSourceNode | null = null;
let gainNode: GainNode | null = null;
let currentSound: string | null = null;

function ac() {
  if (typeof window === "undefined") return null;
  if (!ctx) ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
  if (ctx.state === "suspended") void ctx.resume();
  return ctx;
}

export const SOUNDS = [
  { id: "white", label: "White Noise" },
  { id: "brown", label: "Brown Noise" },
  { id: "rain", label: "Rain" },
  { id: "forest", label: "Forest Air" },
  { id: "focus", label: "Focus Drone" },
] as const;

function makeNoiseBuffer(a: AudioContext, kind: string) {
  const len = a.sampleRate * 4;
  const buf = a.createBuffer(1, len, a.sampleRate);
  const d = buf.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) {
    const w = Math.random() * 2 - 1;
    if (kind === "brown") {
      last = (last + 0.02 * w) / 1.02;
      d[i] = last * 3.5;
    } else {
      d[i] = w;
    }
  }
  return buf;
}

export function playAmbient(id: string, volume: number) {
  const a = ac();
  if (!a) return;
  stopAmbient();
  currentSound = id;
  const src = a.createBufferSource();
  src.buffer = makeNoiseBuffer(a, id === "brown" ? "brown" : "white");
  src.loop = true;
  const filter = a.createBiquadFilter();
  if (id === "rain") {
    filter.type = "bandpass";
    filter.frequency.value = 1200;
    filter.Q.value = 0.6;
  } else if (id === "forest") {
    filter.type = "lowpass";
    filter.frequency.value = 700;
  } else if (id === "focus") {
    filter.type = "lowpass";
    filter.frequency.value = 240;
  } else if (id === "brown") {
    filter.type = "lowpass";
    filter.frequency.value = 1000;
  } else {
    filter.type = "highpass";
    filter.frequency.value = 200;
  }
  const g = a.createGain();
  g.gain.value = volume * 0.35;
  src.connect(filter).connect(g).connect(a.destination);
  src.start();
  noiseNode = src;
  gainNode = g;
}

export function stopAmbient() {
  try {
    noiseNode?.stop();
  } catch {
    /* already stopped */
  }
  noiseNode?.disconnect();
  gainNode?.disconnect();
  noiseNode = null;
  gainNode = null;
  currentSound = null;
}

export function setAmbientVolume(v: number) {
  if (gainNode) gainNode.gain.value = v * 0.35;
}

export const activeSound = () => currentSound;

export function playAlert(kind: "chime" | "beep" | "bell", volume: number) {
  const a = ac();
  if (!a) return;
  const notes = kind === "beep" ? [880, 880] : kind === "bell" ? [1320, 990, 660] : [523, 659, 784];
  notes.forEach((f, i) => {
    const o = a.createOscillator();
    const g = a.createGain();
    o.type = kind === "beep" ? "square" : "sine";
    o.frequency.value = f;
    const t = a.currentTime + i * 0.22;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(volume * 0.4, t + 0.03);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.6);
    o.connect(g).connect(a.destination);
    o.start(t);
    o.stop(t + 0.7);
  });
}
