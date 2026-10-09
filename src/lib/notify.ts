import type { Priority } from "./types";

let ctx: AudioContext | null = null;
function ac() {
  if (typeof window === "undefined") return null;
  if (!ctx) ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
  if (ctx.state === "suspended") void ctx.resume();
  return ctx;
}

type Tone = { f: number; at: number; dur: number; type: OscillatorType };

/** Each urgency level has its own sound: soft → firm → insistent. */
const PATTERNS: Record<Priority | "checkin", Tone[]> = {
  checkin: [
    { f: 660, at: 0, dur: 0.5, type: "sine" },
    { f: 880, at: 0.25, dur: 0.7, type: "sine" },
  ],
  low: [{ f: 587, at: 0, dur: 0.8, type: "sine" }],
  medium: [
    { f: 523, at: 0, dur: 0.4, type: "triangle" },
    { f: 659, at: 0.2, dur: 0.4, type: "triangle" },
    { f: 784, at: 0.4, dur: 0.7, type: "triangle" },
  ],
  high: [0, 0.18, 0.36, 0.8, 0.98, 1.16].map((at, i) => ({
    f: i % 2 ? 988 : 1319,
    at,
    dur: 0.14,
    type: "square" as OscillatorType,
  })),
};

export function playUrgency(level: Priority | "checkin", volume: number) {
  const a = ac();
  if (!a) return;
  for (const n of PATTERNS[level]) {
    const o = a.createOscillator();
    const g = a.createGain();
    o.type = n.type;
    o.frequency.value = n.f;
    const t = a.currentTime + n.at;
    const peak = volume * (n.type === "square" ? 0.18 : 0.4);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(peak, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + n.dur);
    o.connect(g).connect(a.destination);
    o.start(t);
    o.stop(t + n.dur + 0.05);
  }
}

export function speak(text: string, lang: "en" | "pt") {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  const u = new SpeechSynthesisUtterance(text);
  u.lang = lang === "pt" ? "pt-BR" : "en-US";
  u.rate = 1;
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(u);
}

export const notifySupported = () => typeof window !== "undefined" && "Notification" in window;
export const notifyPermission = (): NotificationPermission | "unsupported" =>
  notifySupported() ? Notification.permission : "unsupported";

export async function requestNotifyPermission() {
  if (!notifySupported()) return "unsupported" as const;
  ac(); // unlock audio on this user gesture
  return Notification.requestPermission();
}

export function showSystemNotification(title: string, body: string, urgent: boolean) {
  if (!notifySupported() || Notification.permission !== "granted") return;
  try {
    new Notification(title, { body, icon: "/favicon.png", tag: title + body, requireInteraction: urgent });
  } catch {
    /* some mobile browsers only allow notifications via service worker */
  }
}

/** Fire-once memory so a reminder never repeats (kept for 2 days). */
const KEY = "time-turn-fired";
export function alreadyFired(id: string) {
  try {
    const m = JSON.parse(localStorage.getItem(KEY) || "{}") as Record<string, number>;
    return !!m[id];
  } catch {
    return false;
  }
}
export function markFired(id: string) {
  try {
    const m = JSON.parse(localStorage.getItem(KEY) || "{}") as Record<string, number>;
    const cutoff = Date.now() - 2 * 864e5;
    for (const k of Object.keys(m)) if (m[k]! < cutoff) delete m[k];
    m[id] = Date.now();
    localStorage.setItem(KEY, JSON.stringify(m));
  } catch {
    /* ignore */
  }
}
