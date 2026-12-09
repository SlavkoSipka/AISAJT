/* Zajednički dizajn za funnel stranice (/izrada-sajta-detalji i /softver/:slug):
   tipografija, dugmad, ritam sekcija i pokret. Stilovi pokreta su u index.css,
   blok "Funnel pokret"; stranica koja ovo koristi mora da ima klasu fx-page. */
import { useEffect, useLayoutEffect, useRef } from 'react';

/* ─── Tipografija i dugmad ────────────────────────────────────────────────
   Jedan sistem uloga za celu stranicu, u AiSajt stilu (belo, slate, indigo).
   Naslovi su eksplicitno font-sans: globalno pravilo traži Playfair, ali se
   on na sajtu ne učitava, pa bi izgled zavisio od slučajnog fallback-a. */
export const TYPE = {
  display:
    'font-sans text-[2.25rem] leading-[1.08] sm:text-5xl md:text-[3.5rem] md:leading-[1.05] lg:text-[3.75rem] font-bold tracking-[-0.025em] text-slate-900 text-balance',
  h2: 'font-sans text-[1.875rem] leading-[1.15] md:text-[2.75rem] md:leading-[1.1] font-bold tracking-[-0.02em] text-balance',
  h3: 'font-sans text-lg md:text-xl font-semibold leading-snug tracking-[-0.01em] text-slate-900',
  lead: 'text-lg md:text-xl leading-relaxed text-pretty',
  body: 'text-base leading-relaxed text-slate-600 text-pretty',
  small: 'text-sm leading-relaxed text-slate-500',
} as const;

export const FOCUS = 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2';

/* Jedan sistem dugmadi: iste visine, isti radijus, isti odziv.
   Primarno (indigo) je uvek zakazivanje; sekundarno (obrub) je telefon ili
   pomoćna radnja; inverzna varijanta je za tamnu završnu sekciju. Hover menja
   samo boju i senku, strelica unutra pravi mali pomak ka cilju. */
export const BTN_BASE = `group inline-flex items-center justify-center gap-2 rounded-lg font-semibold whitespace-nowrap select-none transition-[background-color,border-color,color,box-shadow] duration-200 ease-out ${FOCUS}`;

export const BTN = {
  primary: `${BTN_BASE} h-12 px-6 text-base bg-indigo-600 text-white shadow-[0_1px_2px_rgba(15,23,42,0.12),0_8px_20px_-10px_rgba(79,70,229,0.55)] hover:bg-indigo-700 hover:shadow-[0_1px_2px_rgba(15,23,42,0.12),0_12px_24px_-10px_rgba(79,70,229,0.65)] active:bg-indigo-800`,
  secondary: `${BTN_BASE} h-12 px-6 text-base border border-slate-300 bg-white text-slate-900 shadow-[0_1px_2px_rgba(15,23,42,0.05)] hover:border-slate-400 hover:bg-slate-50 active:bg-slate-100`,
  inverse: `${BTN_BASE} h-12 px-6 text-base bg-white text-slate-900 shadow-[0_8px_20px_-12px_rgba(0,0,0,0.6)] hover:bg-indigo-50 active:bg-indigo-100 focus-visible:ring-offset-slate-900`,
  inverseGhost: `${BTN_BASE} h-12 px-6 text-base border border-white/25 text-white hover:border-white/50 hover:bg-white/10 active:bg-white/15 focus-visible:ring-offset-slate-900`,
  primarySm: `${BTN_BASE} h-10 px-4 text-sm bg-indigo-600 text-white hover:bg-indigo-700 active:bg-indigo-800`,
} as const;

/* Strelica u dugmetu: pomera se samo ona, dugme stoji. */
export const ARROW = 'w-4 h-4 flex-shrink-0 transition-transform duration-200 ease-out group-hover:translate-x-0.5';

/* Ritam sekcija: isti spoljni razmak svuda, zaglavlje pa sadržaj. Na
   telefonu je zbijeniji, da se sekcije ne razvlače u prazan ekran. */
export const SECTION = 'py-14 md:py-28 scroll-mt-16 md:scroll-mt-20';
export const CONTAINER = 'mx-auto w-full max-w-6xl px-5 md:px-8';

/* ─── Pokret ──────────────────────────────────────────────────────────────
   Stilovi su u index.css (blok "Funnel pokret"). Hero se otvara jednom
   sekvencom čistog CSS-a; ostale sekcije otkriva useScrollReveal kada uđu u
   ekran, svaka na svoj način: naslov reč po reč, pa tekst, pa sadržaj. */
export type CSSVars = React.CSSProperties & Record<`--${string}`, string | number>;
export const vars = (v: Record<`--${string}`, string | number>) => v as CSSVars;

export const useIsomorphicLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

/* Elementi koji su već na ekranu pri prvom crtanju ostaju vidljivi; sakrivaju
   se samo oni ispod, i otkrivaju se kada do njih dođete. Bez JS-a (ili pre
   hidratacije) sve je vidljivo jer skriveno stanje traži data-armed. */
export function useScrollReveal(deps: unknown[]) {
  const firstRun = useRef(true);
  useIsomorphicLayoutEffect(() => {
    const els = Array.from(document.querySelectorAll<HTMLElement>('[data-reveal]:not([data-shown])'));
    if (!('IntersectionObserver' in window)) {
      els.forEach((el) => el.setAttribute('data-shown', ''));
      return;
    }
    /* Slika se otkriva tek kada je spremna: inače bi maska otvorila prazan
       sivi okvir, pa bi fotografija iskočila naknadno (spor mobilni internet
       iz Meta aplikacije). Najduže čekamo 600ms, pa prikazujemo svakako. */
    const show = (el: Element) => {
      /* Samo slike koje su stvarno u kadru: carousel na telefonu ima sve
         projekte i ne treba da povuče sve odjednom. */
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const pending = Array.from(el.querySelectorAll('img')).filter((img) => {
        if (img.complete) return false;
        const r = img.getBoundingClientRect();
        return r.width > 0 && r.right > 0 && r.left < vw && r.top < vh && r.bottom > 0;
      });
      if (pending.length === 0) {
        el.setAttribute('data-shown', '');
        return;
      }
      pending.forEach((img) => {
        img.loading = 'eager';
      });
      Promise.race([
        Promise.allSettled(pending.map((img) => img.decode())),
        new Promise((resolve) => setTimeout(resolve, 600)),
      ]).then(() => el.setAttribute('data-shown', ''));
    };
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          io.unobserve(entry.target);
          show(entry.target);
        });
      },
      { rootMargin: '0px 0px -10% 0px', threshold: 0.12 }
    );
    const vh = window.innerHeight;
    els.forEach((el) => {
      if (firstRun.current && !el.hasAttribute('data-armed')) {
        const r = el.getBoundingClientRect();
        if (r.height > 0 && r.top < vh && r.bottom > 0) {
          el.setAttribute('data-shown', '');
          return;
        }
      }
      el.setAttribute('data-armed', '');
      io.observe(el);
    });
    firstRun.current = false;
    return () => io.disconnect();
  }, deps);
}

/* Kalendar za zakazivanje na glavnoj strani, za linkove sa drugih stranica. */
export const BOOKING_HREF = '/izrada-sajta-detalji#booking-form';
