import { useEffect, useState } from 'react';
import { Bell, BellOff } from 'lucide-react';
import { useSite } from '../context/SiteContext.tsx';
import { apiRequest } from '../lib/api.ts';
import { urlBase64ToUint8Array } from '../lib/format.ts';

export function PushSubscribeControl() {
  const { settings } = useSite();
  const [supported, setSupported] = useState(false);
  const [subscribed, setSubscribed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    if (
      typeof window !== 'undefined' &&
      'serviceWorker' in navigator &&
      'PushManager' in window &&
      settings.push_configured
    ) {
      setSupported(true);
      navigator.serviceWorker
        .getRegistration('/sw.js')
        .then((reg) => reg?.pushManager.getSubscription())
        .then((sub) => setSubscribed(Boolean(sub)))
        .catch(() => {});
    }
  }, [settings.push_configured]);

  // If VAPID keys are not configured on the server, keep the feature honestly disabled
  if (!settings.push_configured || !settings.vapid_public_key || !supported) {
    return null;
  }

  async function handleToggle() {
    setBusy(true);
    setFeedback(null);
    try {
      const reg = await navigator.serviceWorker.register('/sw.js');
      const existing = await reg.pushManager.getSubscription();
      if (existing) {
        await apiRequest('/api/public/push/unsubscribe', {
          method: 'POST',
          body: { endpoint: existing.endpoint },
        });
        await existing.unsubscribe();
        setSubscribed(false);
        setFeedback('Post notifications turned off.');
      } else {
        const permission = await Notification.requestPermission();
        if (permission !== 'granted') {
          setFeedback('Browser notification permission was not granted.');
          return;
        }
        const rawKey = urlBase64ToUint8Array(settings.vapid_public_key!);
        const appKey = new Uint8Array(rawKey.length);
        appKey.set(rawKey);
        const sub = await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: appKey.buffer as ArrayBuffer,
        });
        const json = sub.toJSON();
        await apiRequest('/api/public/push/subscribe', {
          method: 'POST',
          body: {
            endpoint: json.endpoint,
            keys: json.keys,
          },
        });
        setSubscribed(true);
        setFeedback('You are subscribed to new ministry post alerts.');
      }
    } catch (err) {
      setFeedback(
        err instanceof Error ? err.message : 'Unable to update notification preference.'
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mt-5">
      <button
        type="button"
        disabled={busy}
        onClick={() => void handleToggle()}
        className="inline-flex min-h-[40px] items-center gap-2 border border-[#E8F2FF]/30 px-3.5 py-2 text-xs font-medium text-[#F8F7F2] transition-colors hover:border-[#D6A83D] hover:text-[#D6A83D] disabled:opacity-60"
      >
        {subscribed ? <BellOff className="h-3.5 w-3.5" /> : <Bell className="h-3.5 w-3.5" />}
        <span>{subscribed ? 'Disable Post Notifications' : 'Get Post Notifications'}</span>
      </button>
      {feedback && <p className="mt-2 text-xs text-[#E8F2FF]/80">{feedback}</p>}
    </div>
  );
}
