const KEY = "time-turn-local-mode";

/**
 * Free mode: the whole app runs inside this browser.
 * Nothing is read from or written to the server, so the database can stay
 * asleep and the workspace spends no credits.
 */
export function isLocalMode(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.localStorage.getItem(KEY) === "1";
  } catch {
    return false;
  }
}

export function setLocalMode(on: boolean) {
  if (typeof window === "undefined") return;
  try {
    if (on) window.localStorage.setItem(KEY, "1");
    else window.localStorage.removeItem(KEY);
  } catch {
    /* storage blocked — stay in the current mode */
  }
}

/** Leave free mode and go back to the login screen. */
export function leaveLocalMode() {
  setLocalMode(false);
  window.location.reload();
}
