/**
 * Meta Pixel — samo za /izrada-sajta-detalji (odredište Instagram kampanja).
 *
 * ⚠️ ŠTA JE `Schedule` ZNAČIO KADA (kampanja uči na `Schedule`, pa ovo
 *    određuje kako se čita kolona Results u Ads Manageru):
 *   - do 11.12.2026 19:49        pravo zakazivanje
 *   - 11.12. 19:49 – 13.12. 22:51   odgledao 75% videa
 *   - 13.12. 22:51 – ~23:00      izabrao termin (nekoliko minuta)
 *   - od 13.12.2026 ~23:00 (sada) pravo zakazivanje (trackBookingCompleted)
 * Pravo zakazivanje od 11.12. šalje i `Lead` (+ CAPI). Odluka vlasnika: ne
 * pravi se nova kampanja, menja se samo šta šalje `Schedule`.
 *
 * Zakazivanja ima malo (~3 nedeljno, a Meta za izlazak iz učenja traži ~50),
 * pa kampanja ostaje "Learning limited". Vlasnik je to svesno izabrao: učenje
 * na korak pre cilja (75% videa) dovelo je gledaoce koji ne zakazuju, a
 * septembar sa učenjem na zakazivanje dao je bolji rezultat. Ostali koraci
 * ostaju kao evente za praćenje, od najšireg ka najužem:
 *
 *   VideoStart         pustio klip                      (custom, bez vrednosti)
 *   Video25            odgledao 25%                     (custom) 33 €
 *   Video50            odgledao 50%                     (custom) 65 €
 *   Video75            odgledao 75%                     (custom) 130 €
 *   Video95            odgledao 95%                     (custom) 217 €
 *   InitiateCheckout   izabrao termin, 1× po posetiocu  650 €
 *   Schedule           zakazao poziv (+ CAPI)           1300 €  ← cilj kampanje
 *   Lead               zakazao poziv (+ CAPI), isto, za kolonu "Leads"  1300 €
 *   Contact            klik na telefon (analytics.ts)   bez vrednosti
 *   MessageClick       klik WhatsApp/Viber (custom)     bez vrednosti
 *
 * Ovo je ceo spisak: drugi delovi sajta Meti ne šalju ništa, a Metini
 * automatski eventi su isključeni u loaderu (root.tsx, autoConfig).
 *
 * Tačno jedan event po koraku — raniji `VideoProgress`, `VideoHalfWatched` i
 * `VideoWatchTime` slali su se uz standardne i time isti korak brojali dva do
 * tri puta. Video pragovi su sada custom (Video25…Video95) jer kampanja sa
 * ciljem Leads ne može da izabere standardne "prodajne" evente — vidi
 * VIDEO_TIERS ispod.
 */

import { getStoredConsent } from './consent';

const PIXEL_ID = '3600632330101047';

type PixelParams = Record<string, unknown>;

declare global {
  interface Window {
    // `fbq` je već globalno deklarisan u utils/analytics.ts — ovde se
    // dodaje samo zastavica loadera iz root.tsx.
    __aisajtPixelLoaded?: boolean;
  }
}

function isLocalhost(): boolean {
  if (typeof window === 'undefined') return true;
  const h = window.location.hostname;
  return h === 'localhost' || h === '127.0.0.1' || h === '[::1]';
}

/**
 * Pixel radi za sve posetioce osim onih koji su na baneru kliknuli "Odbij".
 * Odluka vlasnika: ranije je čekao "Prihvati", pa većina ads saobraćaja (koja
 * baner samo ignoriše) Meti nije slala ništa i kampanja nije imala iz čega da
 * uči. Ko eksplicitno odbije — ne prati se (vidi handleReject u banneru).
 */
function pixelAllowed(): boolean {
  return getStoredConsent() !== 'rejected';
}

/**
 * Pali pixel — osim ako je posetilac odbio kolačiće ili smo na localhostu.
 * Idempotentno je (loader iz root.tsx čuva svoj `__aisajtPixelLoaded`),
 * pa se sme zvati i pri montiranju stranice i posle pristanka.
 */
export function loadPixel(): void {
  if (isLocalhost() || !pixelAllowed()) return;
  (window as unknown as { __aisajtLoadPixel?: () => void }).__aisajtLoadPixel?.();
}

export function pixelReady(): boolean {
  return !isLocalhost() && pixelAllowed() && typeof window !== 'undefined' && !!window.fbq;
}

/**
 * Standardni Meta event (AddToCart, InitiateCheckout, Schedule…).
 *
 * `eventId` mora da ide kao ČETVRTI argument fbq-a, ne u `params`. Samo iz
 * tog argumenta pixel puni `eid` u zahtevu, a po `eid` Meta spaja browser
 * event sa istim eventom sa servera (CAPI). Stavljen u `params`, ID završi
 * kao `cd[eventID]` koji Meta ne gleda, pixel sam izmisli nasumičan `eid`,
 * pa se dva dolaska nikad ne spoje i jedna konverzija se broji dvaput.
 */
export function pixelTrack(event: string, params?: PixelParams, eventId?: string): void {
  if (!pixelReady()) return;
  if (eventId) {
    window.fbq!('track', event, params, { eventID: eventId });
  } else {
    window.fbq!('track', event, params);
  }
}

/** Custom event — vidi se u Events Manageru pod tim imenom. */
export function pixelTrackCustom(event: string, params?: PixelParams): void {
  if (!pixelReady()) return;
  window.fbq!('trackCustom', event, params);
}

/**
 * Advanced Matching: hešovani kontakt podaci vidno poboljšavaju spajanje
 * konverzije sa osobom koja je videla reklamu, pa i cenu lida. Meta traži
 * SHA-256 preko normalizovane vrednosti (trim + lowercase); telefon ide
 * u E.164 bez plusa. Pozvati tek kad korisnik sam ostavi podatke.
 */
export async function pixelAdvancedMatch(input: {
  email?: string;
  phone?: string;
  firstName?: string;
  lastName?: string;
}): Promise<void> {
  if (!pixelReady() || typeof crypto?.subtle === 'undefined') return;

  const sha256 = async (value: string): Promise<string> => {
    const bytes = new TextEncoder().encode(value);
    const digest = await crypto.subtle.digest('SHA-256', bytes);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  };

  const norm = (v?: string) => (v ?? '').trim().toLowerCase();
  const data: Record<string, string> = {};

  if (input.email && norm(input.email)) data.em = await sha256(norm(input.email));
  if (input.firstName && norm(input.firstName)) data.fn = await sha256(norm(input.firstName));
  if (input.lastName && norm(input.lastName)) data.ln = await sha256(norm(input.lastName));
  if (input.phone) {
    // 062 155 2156 → 381621552156; već međunarodni brojevi ostaju kakvi jesu.
    let digits = input.phone.replace(/[^\d]/g, '');
    if (digits.startsWith('0')) digits = `381${digits.slice(1)}`;
    if (digits) data.ph = await sha256(digits);
  }

  if (Object.keys(data).length === 0) return;
  window.fbq!('init', PIXEL_ID, data);
}

/* ── Sloj 1: signali namere ─────────────────────────────────────────────── */

/**
 * Piramida gledanosti: svaki prag klipa nosi svoj CUSTOM Meta event.
 *
 * Zašto custom, a ne standardni (ranije AddToWishlist/AddToCart/
 * CustomizeProduct/Search): kampanja ima cilj Leads, a tamo Meta dozvoljava
 * samo lead evente (Schedule, Lead, Contact…) i custom evente — "prodajni"
 * standardni eventi su sivi i ne mogu se izabrati ni direktno ni kroz custom
 * konverziju. Custom event se pojavi u listi čim ga Meta prvi put primi.
 *
 * Od 11.12. do 13.12.2026 kampanja je učila na 75% gledanja (tada slato kao
 * `Schedule`). Jedino zakazivanje stiglo je sa reklame bez ijednog 75%
 * gledanja, a gledaoci nisu zakazivali — zato cilj sada nosi pravo zakazivanje.
 *
 *   25%  Video25   najširi, tek zagrejan
 *   50%  Video50   gledalac, ne prolaznik
 *   75%  Video75   odgledao skoro sve
 *   95%  Video95   odgledao do kraja, najuži
 */
const VIDEO_TIERS = {
  25: { event: 'Video25', standard: false, label: 'Odgledao 25% klipa', divisor: 40 },
  50: { event: 'Video50', standard: false, label: 'Odgledao 50% klipa', divisor: 20 },
  75: { event: 'Video75', standard: false, label: 'Odgledao 75% klipa', divisor: 10 },
  95: { event: 'Video95', standard: false, label: 'Odgledao klip do kraja', divisor: 6 },
} as const;

export function trackVideoProgress(clip: string, percent: 25 | 50 | 75 | 95): void {
  const tier = VIDEO_TIERS[percent];
  const params = {
    content_name: tier.label,
    content_category: 'video',
    clip,
    percent,
    /* Što dalje u klipu, to bliže zakazivanju — vrednost raste po pragu. */
    value: Math.round(LEAD_VALUE_EUR / tier.divisor),
    currency: 'EUR',
  };
  if (tier.standard) {
    pixelTrack(tier.event, params);
  } else {
    pixelTrackCustom(tier.event, params);
  }
}

/* ── Sloj 2: mikro-konverzije ───────────────────────────────────────────── */

/* Pamti u browseru da je ovaj posetilac već izabrao termin. Bez ovoga bi
   svako novo otvaranje stranice (ili povratak sutra) poslalo još jedan
   InitiateCheckout, pa bi jedan radoznao čovek izgledao kao više njih.
   "Po posetiocu" = po browseru; bolje bez prijave ne ide. */
const SLOT_PICKED_KEY = 'aisajt_meta_slot_picked';
const SLOT_PICKED_TTL_MS = 30 * 24 * 60 * 60 * 1000;

function slotPickAlreadySent(): boolean {
  try {
    const at = Number(window.localStorage.getItem(SLOT_PICKED_KEY));
    return at > 0 && Date.now() - at < SLOT_PICKED_TTL_MS;
  } catch {
    return false;
  }
}

function markSlotPickSent(): void {
  try {
    window.localStorage.setItem(SLOT_PICKED_KEY, String(Date.now()));
  } catch {
    /* Privatni režim bez storage-a: ostaje zaštita "jednom po poseti" na stranici. */
  }
}

/**
 * Izabrao termin u kalendaru — `InitiateCheckout` (kolona "Checkouts
 * initiated"). Samo za praćenje, kampanja ne uči na njemu. Šalje se jednom po
 * posetiocu u 30 dana: promena termina, osvežavanje ili ponovni dolazak se ne
 * broje ponovo.
 */
export function trackBookingStarted(slotAt: string): void {
  if (!pixelReady() || slotPickAlreadySent()) return;
  const params = {
    content_name: 'Izabran termin',
    content_category: 'booking',
    slot_at: slotAt,
    /* Termin je izabran, ali forma još nije poslata — nosi pola vrednosti
       zakazanog poziva. */
    value: Math.round(LEAD_VALUE_EUR / 2),
    currency: 'EUR',
  };
  pixelTrack('InitiateCheckout', params);
  markSlotPickSent();
}

/**
 * Klik na plutajuće dugme WhatsApp ili Viber (od 16.12.2026). Custom event
 * `MessageClick`, odvojen od `Contact` (klik na telefon) da se poruke i
 * pozivi ne mešaju. U Ads Manageru se vidi kroz custom konverziju
 * napravljenu od ovog eventa. Nije cilj kampanje.
 */
export function trackMessageClick(channel: 'whatsapp' | 'viber'): void {
  pixelTrackCustom('MessageClick', {
    channel,
    content_name: channel === 'whatsapp' ? 'Poruka WhatsApp' : 'Poruka Viber',
    placement: 'funnel_floating',
  });
}

/* ── Sloj 3: konverzija ─────────────────────────────────────────────────── */

/**
 * Vrednost jednog zakazanog poziva — prosečan posao × stopa zatvaranja, ne
 * cena sajta. Po ovoj brojci Meta procenjuje koliko sme da plati za lida,
 * pa promašena vrednost znači promašenu publiku.
 *
 * Osnova (septembar 2026, prva tri klijenta): poslovi od 4000, 3000 i 900 €
 * daju prosek ~2600 €. Vlasnik računa da otprilike svaki drugi zakazan poziv
 * postane klijent, pa je vrednost lida ~1300 €.
 *
 * Ovo je procena na tri posla — ispraviti čim bude dovoljno zakazivanja da se
 * stopa zatvaranja stvarno izmeri.
 */
export const LEAD_VALUE_EUR = 1300;

/**
 * Zakazivanje uspešno poslato — CILJ KAMPANJE (`Schedule`, od 13.12.2026).
 *
 * Šalje dva događaja za isto zakazivanje, svaki i iz browsera i sa servera:
 *   - `Schedule` — na njemu kampanja uči (kolona Results),
 *   - `Lead`     — samo da kolona "Leads" i dalje znači pravo zakazivanje,
 *                  kao od 11.12.
 * Svaki ima svoj event_id: browser i server istog naziva Meta spaja u jedan,
 * pa je ishod tačno jedan Schedule i jedan Lead po zakazivanju.
 *
 * Posle zakazivanja stranica prelazi na /thank-you sa `metaScheduleSent: true`
 * u router state-u, pa tamošnji trackLeadGeneration() šalje samo GA, a Meti
 * ništa — inače bi se zakazivanje brojalo dvaput. Eventi idu odavde jer je
 * ovo poslednja tačka u kojoj je pixel sigurno na stranici.
 */
export function trackBookingCompleted(
  slotAt: string,
  person?: { email?: string; phone?: string; firstName?: string; lastName?: string; externalId?: string },
): void {
  const params = {
    content_name: 'Zakazan poziv',
    content_category: 'booking',
    slot_at: slotAt,
    value: LEAD_VALUE_EUR,
    currency: 'EUR',
  };

  for (const eventName of ['Schedule', 'Lead'] as const) {
    const eventId = newEventId();
    pixelTrack(eventName, params, eventId);
    /* Isti event i sa servera, pod istim event_id — Meta ih spaja u jednu
       konverziju, a ona stigne i kad browser event blokira ad blocker. */
    void sendToCapi({
      event_name: eventName, // mora isto kao browser event, zbog spajanja po event_id
      event_id: eventId,
      value: LEAD_VALUE_EUR,
      currency: 'EUR',
      ...person,
    });
  }
}

/** Čita Metin cookie (_fbp / _fbc) — najjači signal za uparivanje na CAPI strani. */
function readCookie(name: string): string | undefined {
  if (typeof document === 'undefined') return undefined;
  const m = document.cookie.match(new RegExp('(?:^|; )' + name + '=([^;]*)'));
  return m ? decodeURIComponent(m[1]) : undefined;
}

/**
 * Isti događaj ide i iz browsera i sa servera; `event_id` je ključ po kom ih
 * Meta spaja u jednu konverziju. Bez njega bi zakazivanje bilo izbrojano dvaput.
 */
function newEventId(): string {
  try {
    return crypto.randomUUID();
  } catch {
    return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
  }
}

/**
 * Šalje isti događaj kroz Conversions API. Greška se namerno guta — merenje
 * ne sme da obori zakazivanje koje je korisnik upravo završio.
 */
async function sendToCapi(payload: Record<string, unknown>): Promise<void> {
  if (isLocalhost()) return;
  try {
    await fetch('/api/meta-capi', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...payload,
        event_source_url: window.location.href,
        fbp: readCookie('_fbp'),
        fbc: readCookie('_fbc'),
      }),
      keepalive: true,
    });
  } catch {
    /* mreža pukla — browser event je već otišao */
  }
}
