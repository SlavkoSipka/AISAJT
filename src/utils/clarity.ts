/**
 * Microsoft Clarity — snimci sesija i heatmape, samo na /izrada-sajta-detalji
 * (pali ga useMetaPixel zajedno sa Pixelom). Svrha: videti dokle posetioci sa
 * reklama skroluju i gde odustaju, pre nego što menjamo stranicu.
 *
 * Ista pravila kao Pixel: radi za sve osim onih koji su na baneru kliknuli
 * "Odbij" (tada se odmah gasi, vidi CookieConsentBanner), i ne radi na
 * localhostu, da lokalni rad ne završi u snimcima.
 */
import { getStoredConsent } from './consent';

const CLARITY_PROJECT_ID = 'zu0iqb1vje';

type ClarityFn = ((...args: unknown[]) => void) & { q?: unknown[][] };

declare global {
  interface Window {
    clarity?: ClarityFn;
  }
}

export function loadClarity(): void {
  if (typeof window === 'undefined') return;
  const h = window.location.hostname;
  if (h === 'localhost' || h === '127.0.0.1' || h === '[::1]') return;
  if (getStoredConsent() === 'rejected') return;
  if (window.clarity) return; // već učitan

  /* Zvanični Clarity snippet, samo raspisan: red čeka dok skripta ne stigne. */
  const stub: ClarityFn = (...args: unknown[]) => {
    (stub.q = stub.q || []).push(args);
  };
  window.clarity = stub;
  const s = document.createElement('script');
  s.async = true;
  s.src = `https://www.clarity.ms/tag/${CLARITY_PROJECT_ID}`;
  document.head.appendChild(s);
}

/** Posetilac je kliknuo "Odbij": Clarity prestaje da snima odmah. */
export function stopClarity(): void {
  window.clarity?.('stop');
}
