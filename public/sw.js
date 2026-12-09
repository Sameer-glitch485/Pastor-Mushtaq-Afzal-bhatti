// Service worker for optional JUGNOO A RAY OF HOPE web push notifications.
// Only activates notification subscriptions when server VAPID credentials are configured
// and the visitor explicitly grants browser permission.

self.addEventListener('push', (event) => {
  if (!event.data) return;
  let payload = {
    title: 'JUGNOO A RAY OF HOPE',
    body: 'A new ministry post has been published.',
    url: '/updates/',
  };
  try {
    const parsed = event.data.json();
    if (parsed && typeof parsed.title === 'string') {
      payload = {
        title: parsed.title,
        body: typeof parsed.body === 'string' ? parsed.body : payload.body,
        url: typeof parsed.url === 'string' && parsed.url.startsWith('/') ? parsed.url : '/',
      };
    }
  } catch {
    // Use default safe payload
  }

  event.waitUntil(
    self.registration.showNotification(payload.title, {
      body: payload.body,
      data: { url: payload.url },
    })
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const targetUrl =
    event.notification.data &&
    typeof event.notification.data.url === 'string' &&
    event.notification.data.url.startsWith('/')
      ? event.notification.data.url
      : '/';

  event.waitUntil(self.clients.openWindow(targetUrl));
});
