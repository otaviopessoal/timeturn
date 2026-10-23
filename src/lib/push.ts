import { supabase } from "@/integrations/supabase/client";

export const VAPID_PUBLIC_KEY =
  "BAQRNtjIuDACOVpqW8zP9FD_oqxrqDQqCVzKc0VKle7-8Dw5efUjrnUPcG2EmBHYERR0ulEZKc5ogiyBgcQd1Tk";

export const pushSupported = () =>
  typeof window !== "undefined" && "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;

export const isIOS = () => typeof navigator !== "undefined" && /iphone|ipad|ipod/i.test(navigator.userAgent);
export const isStandalone = () =>
  typeof window !== "undefined" &&
  (window.matchMedia("(display-mode: standalone)").matches || (navigator as any).standalone === true);

function urlB64(b: string) {
  const pad = "=".repeat((4 - (b.length % 4)) % 4);
  const raw = atob((b + pad).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}

export async function currentPushSub() {
  if (!pushSupported()) return null;
  const reg = await navigator.serviceWorker.getRegistration("/push-sw.js");
  return (await reg?.pushManager.getSubscription()) ?? null;
}

/** Ask permission, subscribe this device and save it to the account. */
export async function enablePush(): Promise<"ok" | "denied" | "unsupported" | "error"> {
  if (!pushSupported()) return "unsupported";
  const perm = await Notification.requestPermission();
  if (perm !== "granted") return "denied";
  try {
    const reg = await navigator.serviceWorker.register("/push-sw.js", { scope: "/" });
    await navigator.serviceWorker.ready;
    const sub =
      (await reg.pushManager.getSubscription()) ??
      (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: urlB64(VAPID_PUBLIC_KEY) }));
    const j = sub.toJSON();
    const { data: u } = await supabase.auth.getUser();
    if (!u.user || !j.keys) return "error";
    const { error } = await supabase.from("push_subscriptions").upsert(
      {
        user_id: u.user.id,
        endpoint: sub.endpoint,
        p256dh: j.keys["p256dh"]!,
        auth: j.keys["auth"]!,
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || "America/Sao_Paulo",
      },
      { onConflict: "endpoint" },
    );
    return error ? "error" : "ok";
  } catch (e) {
    console.error(e);
    return "error";
  }
}

export async function disablePush() {
  const sub = await currentPushSub();
  if (!sub) return;
  await supabase.from("push_subscriptions").delete().eq("endpoint", sub.endpoint);
  await sub.unsubscribe();
}
