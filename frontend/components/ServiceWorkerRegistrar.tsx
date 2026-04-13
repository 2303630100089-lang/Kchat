'use client';

import { useEffect } from 'react';

/**
 * Silently registers the service worker for PWA / offline support.
 * Renders nothing — pure side-effect component placed in the root layout.
 */
export default function ServiceWorkerRegistrar() {
  useEffect(() => {
    if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return;

    // In development, we might want to skip SW to avoid 503 errors from stale caches
    if (process.env.NODE_ENV === 'development') {
      navigator.serviceWorker.getRegistrations().then(registrations => {
        for (let registration of registrations) {
          registration.unregister();
        }
      });
      return;
    }

    navigator.serviceWorker
      .register('/sw.js', { scope: '/' })
      .then((registration) => {
        // Check for updates on every page load
        registration.update().catch(() => null);
      })
      .catch((err) => {
        // Non-critical — app still works without SW
        console.warn('[SW] Registration failed:', err);
      });
  }, []);

  return null;
}
