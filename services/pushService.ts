/**
 * Web Push: request permission, subscribe with VAPID key, optionally send test notification.
 */

const VAPID_PUBLIC_KEY = import.meta.env.VITE_VAPID_PUBLIC_KEY as string | undefined;

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

export function isSupported(): boolean {
  return typeof navigator !== 'undefined' && 'serviceWorker' in navigator && 'PushManager' in window && typeof Notification !== 'undefined';
}

export function getPermission(): NotificationPermission {
  return typeof Notification !== 'undefined' ? Notification.permission : 'denied';
}

export async function requestPermission(): Promise<NotificationPermission> {
  if (typeof Notification === 'undefined') return 'denied';
  return Notification.requestPermission();
}

export async function subscribe(): Promise<PushSubscription | null> {
  if (!VAPID_PUBLIC_KEY) {
    console.warn('VITE_VAPID_PUBLIC_KEY not set; push subscription skipped');
    return null;
  }
  const reg = await navigator.serviceWorker.ready;
  const sub = await reg.pushManager.subscribe({
    userVisibleOnly: true,
    applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC_KEY),
  });
  return sub;
}

export async function enableNotifications(uid?: string): Promise<{ ok: boolean; message: string }> {
  if (!isSupported()) {
    return { ok: false, message: 'Push notifications are not supported in this browser.' };
  }
  const permission = await requestPermission();
  if (permission !== 'granted') {
    return { ok: false, message: 'Permission denied or dismissed.' };
  }
  const subscription = await subscribe();
  if (!subscription) {
    return { ok: true, message: 'Notifications enabled (subscription not sent: no VAPID key).' };
  }
  try {
    const apiBase = import.meta.env.VITE_API_URL ? (import.meta.env.VITE_API_URL as string).replace(/\/$/, '') : window.location.origin;
    const res = await fetch(`${apiBase}/api/push-subscribe`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ subscription: subscription.toJSON(), uid: uid || undefined }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      return { ok: true, message: 'Subscribed. Backend save failed: ' + (err.error || res.statusText) };
    }
    return { ok: true, message: 'Notifications enabled! You’ll get alerts for trending events and friend activity.' };
  } catch (e) {
    return { ok: true, message: 'Subscribed locally. Backend unavailable to save subscription.' };
  }
}
