/// <reference types="vite/client" />
/**
 * Browser DevTools Console Shield:
 * - Displays a prominent Self-XSS STOP! warning when DevTools is opened.
 * - Suppresses noisy debug logs in production builds so internal state isn't exposed.
 */
export function initConsoleShield(): void {
  if (typeof window === 'undefined') return;

  try {
    // Print Self-XSS warning in DevTools Console
    // eslint-disable-next-line no-console
    console.log(
      '%cSTOP!',
      'color: #DC2626; font-size: 42px; font-weight: 900; -webkit-text-stroke: 1px #7F1D1D;'
    );
    // eslint-disable-next-line no-console
    console.log(
      '%cThis is a browser feature intended for developers. Do not enter or paste code which you do not understand — it may allow attackers to steal your session token or impersonate you.',
      'color: #1E293B; font-size: 14px; font-weight: 600;'
    );

    if (import.meta.env.PROD) {
      const noop = () => {};
      // eslint-disable-next-line no-console
      console.debug = noop;
      // eslint-disable-next-line no-console
      console.info = noop;
    }
  } catch {
    // Ignore console restrictions in headless/restricted browsers
  }
}
