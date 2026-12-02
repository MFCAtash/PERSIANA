'use client';
import { useEffect } from 'react';

/** Starts the MSW service worker in the browser when NEXT_PUBLIC_API_MOCKING=enabled (dev). No-op in production builds. */
export function MswBoot() {
  useEffect(() => {
    if (process.env.NEXT_PUBLIC_API_MOCKING !== 'enabled') return;
    void import('@persiana/api-client/mocks/browser').then(({ createMockWorker }) =>
      createMockWorker(process.env.NEXT_PUBLIC_API_BASE_URL).start({ onUnhandledRequest: 'bypass', serviceWorker: { url: '/mockServiceWorker.js' } }),
    );
  }, []);
  return null;
}
