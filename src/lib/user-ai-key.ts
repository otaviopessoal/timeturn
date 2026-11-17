/** Each person's own OpenAI key, kept only in this browser (never synced to the account). */
const K = "time-turn-openai-key";
export function getUserAiKey(): string | undefined {
  if (typeof window === "undefined") return undefined;
  return window.localStorage.getItem(K)?.trim() || undefined;
}
export function setUserAiKey(v: string) {
  if (v.trim()) window.localStorage.setItem(K, v.trim());
  else window.localStorage.removeItem(K);
}
