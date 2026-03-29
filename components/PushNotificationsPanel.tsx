"use client";

import { useCallback, useEffect, useState, useTransition } from "react";
import { updateNotifyPush } from "@/app/account/actions";
import { urlBase64ToUint8Array } from "@/lib/push/vapid-encoding";

type Props = {
  vapidPublicKey: string;
  initialNotifyPush: boolean;
};

function pushSupported() {
  return (
    typeof window !== "undefined" &&
    "serviceWorker" in navigator &&
    "PushManager" in window &&
    "Notification" in window
  );
}

export function PushNotificationsPanel({ vapidPublicKey, initialNotifyPush }: Props) {
  const [notifyPush, setNotifyPush] = useState(initialNotifyPush);
  const [subscribed, setSubscribed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [, startTransition] = useTransition();

  useEffect(() => {
    setNotifyPush(initialNotifyPush);
  }, [initialNotifyPush]);

  const refreshSubscription = useCallback(async () => {
    if (!pushSupported()) return;
    const reg = await navigator.serviceWorker.ready;
    const sub = await reg.pushManager.getSubscription();
    setSubscribed(!!sub);
  }, []);

  useEffect(() => {
    void refreshSubscription();
  }, [refreshSubscription]);

  const setPref = useCallback((v: boolean) => {
    setNotifyPush(v);
    startTransition(() => {
      void updateNotifyPush(v);
    });
  }, []);

  const enablePush = useCallback(async () => {
    setMsg(null);
    setBusy(true);
    try {
      if (!pushSupported()) {
        setMsg("Push is not supported in this browser.");
        setBusy(false);
        return;
      }
      const perm = await Notification.requestPermission();
      if (perm !== "granted") {
        setMsg("Notification permission was not granted.");
        setBusy(false);
        return;
      }
      const reg = await navigator.serviceWorker.register("/sw.js");
      await reg.update();
      const ready = await navigator.serviceWorker.ready;
      const sub = await ready.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(vapidPublicKey),
      });
      const json = sub.toJSON();
      if (!json.keys?.auth || !json.keys?.p256dh || !json.endpoint) {
        setMsg("Could not read push subscription.");
        setBusy(false);
        return;
      }
      const res = await fetch("/api/push/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          endpoint: json.endpoint,
          keys: { auth: json.keys.auth, p256dh: json.keys.p256dh },
        }),
      });
      if (!res.ok) {
        const t = await res.text();
        setMsg(t || "Could not save subscription.");
        setBusy(false);
        return;
      }
      setSubscribed(true);
      setNotifyPush(true);
      startTransition(() => {
        void updateNotifyPush(true);
      });
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "Push setup failed.");
    }
    setBusy(false);
  }, [vapidPublicKey, startTransition]);

  const disablePush = useCallback(async () => {
    setMsg(null);
    setBusy(true);
    try {
      const reg = await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.getSubscription();
      if (sub) {
        const json = sub.toJSON();
        await fetch("/api/push/subscribe", {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ endpoint: json.endpoint }),
        });
        await sub.unsubscribe();
      }
      setSubscribed(false);
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "Could not disable push.");
    }
    setBusy(false);
  }, []);

  if (!vapidPublicKey) {
    return (
      <p className="text-sm text-zinc-600">
        Browser push for Team hub is not configured on this deployment (missing VAPID keys).
      </p>
    );
  }

  const iosLimited =
    typeof navigator !== "undefined" &&
    /iPad|iPhone|iPod/.test(navigator.userAgent) &&
    !(navigator.userAgent.includes("Safari") && !navigator.userAgent.includes("CriOS"));

  return (
    <div className="space-y-3">
      <label className="flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          checked={notifyPush}
          disabled={busy}
          onChange={(e) => setPref(e.target.checked)}
        />
        Receive Team hub chat and comment alerts (when this device is subscribed)
      </label>
      <p className="text-xs text-zinc-600">
        Turn on the checkbox to allow alerts, then subscribe this browser. Staff and approved guardians who enable this
        get notified when someone posts in Team hub chat or comments on a shared item.
      </p>
      {iosLimited && (
        <p className="text-xs text-amber-800">
          On iPhone/iPad, Web Push usually works only after you add this site to your Home Screen (Share → Add to Home
          Screen), then open it from the icon.
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        <button type="button" disabled={busy} onClick={() => void enablePush()} className="btn-primary min-h-9 text-sm">
          {busy ? "Working…" : subscribed ? "Renew subscription" : "Subscribe this browser"}
        </button>
        {subscribed && (
          <button
            type="button"
            disabled={busy}
            onClick={() => void disablePush()}
            className="rounded border border-zinc-300 px-3 py-2 text-sm text-zinc-800"
          >
            Unsubscribe this browser
          </button>
        )}
      </div>
      {subscribed && <p className="text-xs text-emerald-800">This device is subscribed.</p>}
      {msg && <p className="text-xs text-red-600">{msg}</p>}
    </div>
  );
}
