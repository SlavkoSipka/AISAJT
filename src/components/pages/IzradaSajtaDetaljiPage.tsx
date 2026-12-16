import { useEffect, useState, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, ArrowUpRight, Check, ChevronDown, Phone, X } from 'lucide-react';
import { Toaster } from 'react-hot-toast';
import { useLanguage } from '../../hooks/useLanguage';
import { SEOHelmet } from '../seo/SEOHelmet';
import { portfolioProjects } from '../../data/portfolioProjects';
import { softwareProjects } from '../../data/softwareProjects';
import { BookingCalendar, formatBookingSlot } from '../booking/BookingCalendar';
import { ClipPlayer } from '../video/ClipPlayer';
import { trackCTAClick, trackFormSubmitAttempt, trackFormError, trackPhoneClick } from '../../utils/analytics';
import { useMetaPixel } from '../../hooks/useMetaPixel';
import {
  pixelTrackCustom,
  trackVideoProgress,
  trackBookingStarted,
  trackBookingCompleted,
  pixelAdvancedMatch,
} from '../../utils/metaPixel';
import { submitFunnelForm } from '../../utils/hubspot';
import { NAP } from '../../lib/site-config';
import { ARROW, BTN, CONTAINER, FOCUS, SECTION, TYPE, useIsomorphicLayoutEffect, useScrollReveal, vars } from '../funnel/ui';
import { Words } from '../funnel/Words';
import { FunnelCta, FunnelFooter, FunnelHeader, PhoneLink } from '../funnel/FunnelChrome';
import { MessageButtons } from '../funnel/MessageButtons';

/* ─── Proces kao priča ────────────────────────────────────────────────────
   Sadržaj sekcije se zakači za ekran i na njemu stoji jedan korak. Skrol menja
   korak: trenutni odlazi gore, sledeći izranja odozdo. Kači se samo sadržaj
   (svoje visine), ne scena od celog ekrana, pa sekcija ulazi i izlazi sa
   istim razmakom kao sve ostale. Ispod njega je prazan odstojnik koji daje
   skrol za korake (.fx-process-spacer u index.css). Sva četiri koraka su
   stalno u DOM-u, pa čitač ekrana i pretraživač vide ceo proces redom. */
const PROCESS_STEPS = {
  sr: [
    { title: 'Besplatan poziv', text: 'Ispričate nam kako firma radi i gde gubite najviše vremena.' },
    { title: 'Predlog i ponuda', text: 'Jasno: šta pravimo, koliko košta i kada je gotovo. Bez skrivenih troškova.' },
    { title: 'Izrada po meri', text: 'Pravimo softver za vaš način rada, a vi ste stalno u kontaktu sa timom.' },
    { title: 'Uvođenje i podrška', text: 'Pomažemo da ga uvedete u rad i ostajemo tu kada zatreba izmena.' },
  ],
  en: [
    { title: 'Free call', text: 'You tell us how your business runs and where you lose the most time.' },
    { title: 'Proposal and quote', text: 'Clearly: what we build, what it costs and when it is done. No hidden costs.' },
    { title: 'Built to fit', text: 'We build software around the way you work, and you stay in touch with the team.' },
    { title: 'Rollout and support', text: 'We help you put it to work and stay available whenever a change is needed.' },
  ],
};

function ProcessStory({ sr, onBook }: { sr: boolean; onBook: () => void }) {
  const steps = sr ? PROCESS_STEPS.sr : PROCESS_STEPS.en;
  const n = steps.length;
  const sectionRef = useRef<HTMLElement>(null);
  const pinRef = useRef<HTMLDivElement>(null);
  const spacerRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  /* Kada zakačeni sadržaj ne staje u ekran (telefon položen, mali ekran,
     uvećan sistemski font na Androidu), koraci se prikazuju kao obična lista. */
  const [listMode, setListMode] = useState(false);
  const [measureTick, setMeasureTick] = useState(0);

  /* Visina sadržaja ide u --pin-h: po njoj CSS centrira zakačeni blok na
     visokom ekranu. Ako ni ispod zaglavlja ne staje, prelazimo na listu. */
  useIsomorphicLayoutEffect(() => {
    if (listMode) return;
    const pin = pinRef.current;
    const section = sectionRef.current;
    if (!pin || !section) return;
    const fit = () => {
      const h = pin.offsetHeight;
      section.style.setProperty('--pin-h', `${h}px`);
      const top = parseFloat(getComputedStyle(pin).top) || 0;
      if (top + h + 8 > window.innerHeight) setListMode(true);
    };
    fit();
    if (!('ResizeObserver' in window)) return;
    const ro = new ResizeObserver(fit);
    ro.observe(pin);
    return () => ro.disconnect();
  }, [listMode, measureTick, sr]);

  useEffect(() => {
    let lastW = window.innerWidth;
    let lastH = window.innerHeight;
    const onResize = () => {
      /* Mobilni pregledač menja visinu dok se traka sa adresom skuplja; to
         ne sme da prebacuje režim, samo prava promena veličine ili okretanje. */
      if (Math.abs(window.innerWidth - lastW) < 2 && Math.abs(window.innerHeight - lastH) < 120) return;
      lastW = window.innerWidth;
      lastH = window.innerHeight;
      setListMode(false);
      setMeasureTick((t) => t + 1);
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    let raf = 0;
    /* Koliko je zakačeni blok odmakao od svog mesta u toku stranice, kroz
       visinu odstojnika: 0 pre kačenja, 1 kada se otkači. */
    const measure = () => {
      raf = 0;
      const pin = pinRef.current;
      const spacer = spacerRef.current;
      if (!pin || !spacer) return;
      const range = spacer.offsetHeight;
      if (range <= 0) return;
      const offset = pin.getBoundingClientRect().top - (spacer.getBoundingClientRect().top - pin.offsetHeight);
      const p = Math.min(1, Math.max(0, offset / range));
      setActive(Math.min(n - 1, Math.floor(p * n)));
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(measure);
    };
    measure();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [n]);

  /* Skok na korak: sredina njegovog dela skrola. */
  const goTo = (i: number) => {
    const pin = pinRef.current;
    const spacer = spacerRef.current;
    if (!pin || !spacer) return;
    const range = spacer.offsetHeight;
    const flowTop = spacer.getBoundingClientRect().top - pin.offsetHeight + window.scrollY;
    const pinTop = parseFloat(getComputedStyle(pin).top) || 0;
    window.scrollTo({ top: flowTop - pinTop + range * ((i + 0.5) / n), behavior: 'smooth' });
  };

  return (
    <section
      ref={sectionRef}
      id="process"
      className={`fx-process relative bg-slate-50 border-t border-slate-200 ${SECTION}`}
      data-mode={listMode ? 'list' : 'pin'}
      style={vars({ '--steps': n })}
    >
      <div className={CONTAINER}>
        <div ref={pinRef} className="fx-process-pin sticky">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 md:gap-10 lg:gap-16 items-center">
            <div className="lg:col-span-5">
              <h2 data-reveal="words" className={`${TYPE.h2} text-slate-900`}>
                <Words text={sr ? 'Kako izgleda saradnja' : 'How we work together'} />
              </h2>
              <p data-reveal="rise" style={vars({ '--d': '220ms' })} className={`${TYPE.lead} hidden md:block text-slate-600 md:mt-5 max-w-[48ch]`}>
                {sr
                  ? 'Od prvog poziva do softvera koji koristite svakog dana.'
                  : 'From the first call to software you use every day.'}
              </p>

              {/* Mapa koraka (desktop): linija se puni do trenutnog koraka */}
              <ol aria-hidden="true" className="fx-process-rail hidden lg:block relative mt-12">
                <span className="absolute left-[15px] top-[26px] bottom-[26px] w-px bg-slate-200" />
                <span
                  className="absolute left-[15px] top-[26px] bottom-[26px] w-px bg-indigo-600 origin-top transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)]"
                  style={{ transform: `scaleY(${active / (n - 1)})` }}
                />
                {steps.map((step, i) => (
                  <li key={step.title} className="relative">
                    <button
                      type="button"
                      tabIndex={-1}
                      onClick={() => goTo(i)}
                      className="group flex w-full items-center gap-4 py-2.5 text-left"
                    >
                      <span
                        className={`relative z-10 flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full border text-sm font-semibold tabular-nums transition-[background-color,border-color,color,box-shadow] duration-300 ${
                          i < active
                            ? 'border-indigo-600 bg-indigo-600 text-white'
                            : i === active
                              ? 'border-indigo-600 bg-white text-indigo-700 shadow-[0_0_0_4px_rgba(99,102,241,0.15)]'
                              : 'border-slate-200 bg-white text-slate-400'
                        }`}
                      >
                        {i < active ? <Check className="h-4 w-4" strokeWidth={2.5} /> : i + 1}
                      </span>
                      <span
                        className={`text-base font-semibold transition-colors duration-300 group-hover:text-slate-900 ${
                          i === active ? 'text-slate-900' : i < active ? 'text-slate-600' : 'text-slate-400'
                        }`}
                      >
                        {step.title}
                      </span>
                    </button>
                  </li>
                ))}
              </ol>
            </div>

            <div className="lg:col-span-7">
              {/* Napredak (telefon): četiri crte, popunjene do trenutnog koraka */}
              <div aria-hidden="true" className="fx-process-progress lg:hidden mb-4 flex gap-1.5">
                {steps.map((step, i) => (
                  <span
                    key={step.title}
                    className={`h-1 flex-1 rounded-full transition-colors duration-500 ${i <= active ? 'bg-indigo-600' : 'bg-slate-200'}`}
                  />
                ))}
              </div>

              {/* Kartice stoje jedna preko druge; vidi se samo trenutna */}
              <ol className="fx-process-steps grid">
                {steps.map((step, i) => {
                  const state = i < active ? 'past' : i === active ? 'current' : 'future';
                  const isCurrent = listMode || state === 'current';
                  const next = steps[i + 1];
                  return (
                    <li
                      key={step.title}
                      data-state={state}
                      aria-current={isCurrent ? 'step' : undefined}
                      className="fx-step [grid-area:1/1] flex flex-col rounded-2xl border border-slate-200 bg-white p-5 md:p-10 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_24px_48px_-24px_rgba(15,23,42,0.22)]"
                    >
                      <span className="flex h-10 w-10 md:h-12 md:w-12 items-center justify-center rounded-full bg-indigo-600 text-base md:text-lg font-semibold tabular-nums text-white">
                        {i + 1}
                      </span>
                      <h3 className="mt-4 md:mt-8 font-sans text-2xl md:text-3xl font-bold leading-tight tracking-[-0.02em] text-slate-900">
                        {step.title}
                      </h3>
                      <p className="mt-2 md:mt-4 text-base md:text-xl leading-relaxed text-slate-600 text-pretty max-w-[52ch]">
                        {step.text}
                      </p>

                      <div className={`mt-auto pt-5 md:pt-10 ${next ? 'fx-process-next' : ''}`}>
                        <div className="border-t border-slate-100 pt-4 md:pt-6">
                          {next ? (
                            <button
                              type="button"
                              tabIndex={isCurrent ? 0 : -1}
                              onClick={() => goTo(i + 1)}
                              className={`group -my-3 inline-flex min-h-[44px] items-center gap-2 rounded text-sm md:text-base font-medium text-slate-500 transition-colors hover:text-indigo-700 ${FOCUS}`}
                            >
                              {sr ? 'Sledeće:' : 'Next:'}
                              <span className="font-semibold text-slate-900 group-hover:text-indigo-700">{next.title}</span>
                              <ChevronDown className="h-4 w-4 flex-shrink-0 transition-transform duration-200 ease-out group-hover:translate-y-0.5" aria-hidden="true" />
                            </button>
                          ) : (
                            <button
                              type="button"
                              tabIndex={isCurrent ? 0 : -1}
                              onClick={onBook}
                              className={`${BTN.primary} w-full sm:w-auto`}
                            >
                              {sr ? 'Zakažite besplatan poziv' : 'Book a free call'}
                              <ArrowRight className={ARROW} aria-hidden="true" />
                            </button>
                          )}
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ol>
            </div>
          </div>
        </div>
        <div ref={spacerRef} aria-hidden="true" className="fx-process-spacer" />
      </div>
    </section>
  );
}

export function IzradaSajtaDetaljiPage() {
  const { language } = useLanguage();
  const sr = language === 'sr';
  const navigate = useNavigate();

  /* Portfolio na desktopu: prvo 6 kartica, pa po 3 na klik. */
  const [visibleCards, setVisibleCards] = useState(6);

  /* Otkrivanje sekcija; nove kartice posle "Prikažite još" ulaze istim pokretom. */
  useScrollReveal([visibleCards, language]);

  /* Portfolio na telefonu: dva reda kartica koja se prevlače. Traka ispod
     pokazuje koliki deo se vidi i gde ste; strelice skaču za jedan ekran. */
  const carouselRef = useRef<HTMLDivElement>(null);
  const carouselThumbRef = useRef<HTMLSpanElement>(null);
  const [carouselEdge, setCarouselEdge] = useState({ start: true, end: false });

  useEffect(() => {
    const el = carouselRef.current;
    const thumb = carouselThumbRef.current;
    if (!el || !thumb) return;
    let raf = 0;
    const sync = () => {
      raf = 0;
      const max = el.scrollWidth - el.clientWidth;
      const ratio = el.scrollWidth > 0 ? Math.min(1, el.clientWidth / el.scrollWidth) : 1;
      const p = max > 0 ? el.scrollLeft / max : 0;
      thumb.style.width = `${ratio * 100}%`;
      thumb.style.transform = `translateX(${p * (1 / ratio - 1) * 100}%)`;
      const start = el.scrollLeft < 4;
      const end = el.scrollLeft > max - 4;
      setCarouselEdge((prev) => (prev.start === start && prev.end === end ? prev : { start, end }));
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(sync);
    };
    sync();
    el.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      el.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  const scrollCarousel = (dir: 1 | -1) => {
    const el = carouselRef.current;
    if (!el) return;
    el.scrollBy({ left: dir * el.clientWidth * 0.85, behavior: 'smooth' });
  };

  /* Vimeo SDK više ne učitavamo ovde: ClipPlayer ga povlači sam, tek kad
     player uđe u vidno polje. */

  /* Meta Pixel vozi samo na ovoj stranici, ovde je odredište IG kampanja. */
  useMetaPixel();

  /* Jednom po poseti. Klip se može pustiti ponovo, a termin promeniti preko
     "Promeni termin"; bez ovoga isti posetilac je slao VideoStart i izbor
     termina onoliko puta koliko je kliknuo, pa je izgledao kao više
     zainteresovanih ljudi. Za izbor termina trackBookingStarted dodatno
     pamti u browseru i ne broji isti posetilac ni pri osvežavanju ni pri
     ponovnom dolasku. */
  const videoStartSentRef = useRef(false);
  const bookingStartSentRef = useRef(false);
  const handleVideoStart = () => {
    if (videoStartSentRef.current) return;
    videoStartSentRef.current = true;
    pixelTrackCustom('VideoStart', { clip: 'hero-glavni-klip' });
  };
  const handleSlotPicked = (slotAt: string) => {
    if (bookingStartSentRef.current) return;
    bookingStartSentRef.current = true;
    trackBookingStarted(slotAt);
  };

  const [widgetOpen, setWidgetOpen] = useState(false);
  /* Widget se sam otvori jednom po poseti, kada posetilac stigne do kraja
     stranice (završni poziv u kadru). Ako ga zatvori, više ne iskače. */
  const widgetAutoOpenedRef = useRef(false);
  const [bubbleVisible, setBubbleVisible] = useState(false);
  const [selectedDay, setSelectedDay] = useState(0);
  /* Dan izabran u plutajućem widgetu, prosleđuje se kalendaru. */
  const [preselectWeekday, setPreselectWeekday] = useState<{ isoDow: number; nonce: number } | null>(null);
  /* booking forma u viewportu: da plutajući widget ne prekriva formu na mobilnom */
  const [bookingInView, setBookingInView] = useState(false);

  useEffect(() => {
    const isElementInViewport = (el: HTMLElement) => {
      const rect = el.getBoundingClientRect();
      return rect.bottom > 0 && rect.top < window.innerHeight;
    };

    /* Merenja se rade najviše jednom po frejmu. Bez ovoga svaki scroll event
       (na mobilnom ih ume biti i preko 100/s) povuče querySelector i dva
       getBoundingClientRect-a, forsira layout i vidi se kao trzanje. */
    let raf = 0;

    const measure = () => {
      raf = 0;
      const scrolled = window.scrollY + window.innerHeight;
      const total = document.documentElement.scrollHeight;

      /* bubble se pojavljuje na 40% skrola */
      if (!bubbleVisible && scrolled >= total * 0.4) {
        setBubbleVisible(true);
      }

      const bookingEl = document.getElementById('booking-form');
      setBookingInView(bookingEl ? isElementInViewport(bookingEl) : false);

      const ctaEl = document.getElementById('cta-final');
      if (!widgetAutoOpenedRef.current && ctaEl && ctaEl.getBoundingClientRect().top < window.innerHeight * 0.5) {
        widgetAutoOpenedRef.current = true;
        setBubbleVisible(true);
        setWidgetOpen(true);
      }
    };

    const onScroll = () => {
      if (raf) return;
      raf = requestAnimationFrame(measure);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [bubbleVisible]);

  const dayLabels = sr
    ? ['PON', 'UTO', 'SRE', 'ČET', 'PET', 'SUB']
    : ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];

  /* Nekada je vodilo na /funnel; sada je forma na ovoj istoj stranici. */
  const goToBooking = () => {
    document.getElementById('booking-form')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  useEffect(() => {
    /* Dolazak sa hash-om (#booking-form iz kontakt dugmadi, #case-study iz
       Portfolio dugmeta) mora da sleti na tu sekciju, a ne na vrh. */
    const targetId = window.location.hash.replace('#', '');
    if (targetId) {
      let attempt = 0;
      const tryScroll = () => {
        const el = document.getElementById(targetId);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        } else if (attempt++ < 10) {
          setTimeout(tryScroll, 100);
        }
      };
      tryScroll();
    } else {
      window.scrollTo(0, 0);
    }
  }, []);

  /* Termin je već upisan u Supabase; ovde samo šaljemo lead u HubSpot i
     vodimo korisnika na thank-you stranicu. */
  const handleBooked = async ({ firstName, lastName, phone, email, company, slotAt }: {
    firstName: string;
    lastName: string;
    phone: string;
    email: string;
    company: string;
    slotAt: string;
  }) => {
    const fullName = `${firstName} ${lastName}`.trim();
    trackFormSubmitAttempt('funnel_booking', language);

    /* Konverzija ide odavde, a ne sa /thank-you: pixel vozi samo na ovoj
       stranici, pa bi event poslat posle navigacije bio izgubljen.
       Advanced Matching prvo: hešovani podaci vežu konverziju za osobu koja
       je videla reklamu; await je bezbedan jer nije unutar korisnikovog gesta. */
    await pixelAdvancedMatch({ email, phone, firstName, lastName });
    trackBookingCompleted(slotAt, { email, phone, firstName, lastName });

    try {
      await submitFunnelForm({ name: fullName, email, phone, company, termin: formatBookingSlot(slotAt), source: 'izrada-sajta-detalji' });
      trackCTAClick('Booking Form Submit', 'izrada_sajta_detalji_form', language);
    } catch (error) {
      /* Rezervacija je sačuvana i bez HubSpot-a, ne prekidamo korisnika. */
      trackFormError('funnel_booking', language, String(error));
    }
    setTimeout(() => {
      /* Ime ide kroz state (ne URL), a metaScheduleSent javlja thank-you
         stranici da je Meta već dobila konverziju zakazivanja (`Schedule`
         i `Lead`, vidi utils/metaPixel.ts), pa ne šalje svoju. */
      navigate(`/thank-you?source=funnel_booking&lang=${language}`, {
        state: { name: fullName, metaScheduleSent: true },
      });
    }, 2500);
  };

  /* Odvojeno zaglavlje sekcije: naslov levo, uvod desno na širem ekranu.
     Na telefonu samo naslov: sivi uvod ispod naslova je tamo bio višak teksta. */
  const sectionHeader = (title: string, lead: string) => (
    <div className="grid md:grid-cols-12 gap-3 md:gap-12 items-end">
      <h2 data-reveal="words" className={`${TYPE.h2} text-slate-900 md:col-span-7`}>
        <Words text={title} />
      </h2>
      <p data-reveal="rise" style={vars({ '--d': '220ms' })} className={`${TYPE.lead} hidden md:block text-slate-600 md:col-span-5 max-w-[60ch]`}>
        {lead}
      </p>
    </div>
  );

  /* overflow-x-clip, ne hidden: hidden pravi kontejner za skrol i gasi
     sticky u sekciji procesa. */
  return (
    <div className="fx-page min-h-screen bg-white text-slate-900 overflow-x-clip relative selection:bg-indigo-100 selection:text-indigo-900">
      <SEOHelmet
        title={sr
          ? 'Softver po meri za firme | AiSajt tim i proces rada'
          : 'Custom Software for Businesses | AiSajt Team and Process'
        }
        description={sr
          ? 'Softver po meri i digitalizacija poslovanja za male i srednje firme. Pogledajte video, naše projekte i zakažite besplatan poziv sa AiSajt timom.'
          : 'Custom software and business digitalization for small and medium companies. Watch the video, see our projects and book a free call with the AiSajt team.'
        }
        keywords={sr
          ? 'softver po meri, digitalizacija poslovanja, izrada softvera, aisajt tim'
          : 'custom software, business digitalization, software development, aisajt team'
        }
        canonicalUrl="https://aisajt.com/izrada-sajta-detalji"
      />

      <Toaster position="top-center" />

      <FunnelHeader onBook={goToBooking} />

      <main id="main-content">
        {/* Hero: obećanje, video, akcija */}
        <section id="hero" className="pt-24 pb-14 md:pt-40 md:pb-28">
          <div className={`${CONTAINER} text-center`}>
            {/* Sekvenca: naslov reč po reč, uvod, video se otvara, akcija, dokaz */}
            <h1 className={`${TYPE.display} fx-hero--words max-w-4xl mx-auto`}>
              <Words text={sr ? 'Softver po meri koji sređuje vaše poslovanje' : 'Custom software that brings order to your business'} />
            </h1>
            <p className={`${TYPE.lead} fx-hero fx-hero--rise hidden md:block text-slate-600 md:mt-6 max-w-2xl mx-auto`} style={vars({ '--fx-delay': '260ms' })}>
              {sr
                ? 'Porudžbine, evidencija i procesi na jednom mestu, umesto papira, poruka i Excel tabela.'
                : 'Orders, records and processes in one place, instead of paper, messages and spreadsheets.'}
            </p>

            <div className="relative mt-8 md:mt-14 max-w-5xl mx-auto">
              {/* Senka je poseban sloj: maska okvira bi je odsekla dok se otvara. */}
              <div
                aria-hidden="true"
                className="fx-hero fx-hero--fade absolute inset-0 rounded-2xl shadow-[0_32px_64px_-32px_rgba(15,23,42,0.45)]"
                style={vars({ '--fx-delay': '760ms' })}
              />
              <div
                className="fx-hero fx-hero--open relative rounded-2xl overflow-hidden border border-slate-200 bg-slate-900"
                style={vars({ '--fx-delay': '400ms' })}
              >
                {/* Loop se vrti sa našeg domena, pun klip stiže sa Vimea na klik. */}
                <ClipPlayer
                  vimeoId="1254626744"
                  loopSrc="/videos/izrada-sajta-v2-loop.mp4"
                  poster="/videos/izrada-sajta-v2-poster.webp"
                  title={sr ? 'AiSajt, razgovor sa timom' : 'AiSajt, a conversation with the team'}
                  headline={sr ? 'Pustite ceo video' : 'Play the full video'}
                  subline={sr ? 'Sa zvukom, od početka' : 'With sound, from the start'}
                  accentButton="bg-indigo-600 text-white group-hover:bg-indigo-500"
                  accentBadge="bg-slate-900/70 border-white/15"
                  trackAs="hero-glavni-klip"
                  onPlay={handleVideoStart}
                  onProgress={(pct) => trackVideoProgress('hero-glavni-klip', pct)}
                  /* Procenti gledanja stižu iz samog Vimeo plejera, pa ovde nema
                     dužine klipa koju treba menjati. Pri zameni klipa praviti loop
                     i poster pod NOVIM imenom (keš na /videos traje 30 dana). */
                />
              </div>
            </div>

            {/* Akcija je čitljiva od prvog iscrtavanja: samo se blago podiže. */}
            <div
              className="fx-hero fx-hero--lift mt-8 md:mt-10 mx-auto max-w-sm sm:max-w-none flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3"
              style={vars({ '--fx-delay': '200ms' })}
            >
              <button type="button" onClick={goToBooking} className={`${BTN.primary} w-full sm:w-auto`}>
                {sr ? 'Zakažite besplatan poziv' : 'Book a free call'}
                <ArrowRight className={ARROW} aria-hidden="true" />
              </button>
              <PhoneLink placement="izrada_sajta_detalji_hero" />
            </div>

            <p
              className={`${TYPE.small} fx-hero fx-hero--fade hidden md:block md:mt-8`}
              style={vars({ '--fx-delay': '900ms' })}
            >
              {sr ? 'Preko 50 isporučenih projekata u Srbiji i inostranstvu' : '50+ projects delivered in Serbia and abroad'}
            </p>
          </div>
        </section>

        {/* Zakazivanje: forma preneta sa /funnel */}
        <section id="booking-form" className={`${SECTION} bg-slate-50 border-y border-slate-200`}>
          <div className={`${CONTAINER} grid grid-cols-1 lg:grid-cols-12 gap-x-16 gap-y-8 md:gap-y-10`}>
            {/* grid-cols-1 je minmax(0,1fr): bez toga red dana u kalendaru (širi od
                ekrana) razvuče kolonu i stranica na telefonu beži udesno. */}
            <div className="lg:col-span-5">
              <h2 data-reveal="words" className={`${TYPE.h2} text-slate-900`}>
                <Words text={sr ? 'Zakažite besplatan poziv sa našim timom' : 'Book a free call with our team'} />
              </h2>
              <p data-reveal="rise" style={vars({ '--d': '220ms' })} className={`${TYPE.lead} hidden md:block text-slate-600 md:mt-5`}>
                {sr
                  ? 'Izaberite termin, a mi vas zovemo tačno tada. Besplatno i bez obaveza.'
                  : 'Pick a time and we call you right then. Free, with no obligation.'}
              </p>
            </div>

            <div
              data-reveal="slide"
              className="lg:col-span-7 lg:col-start-6 lg:row-start-1 lg:row-span-2"
            >
              <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-7 md:p-8 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_16px_40px_-20px_rgba(15,23,42,0.2)]">
                <div className="mb-5 md:mb-6">
                  <h3 className={TYPE.h3}>{sr ? 'Izaberite dan i vreme' : 'Choose a day and time'}</h3>
                  <p className={`${TYPE.small} hidden md:block mt-1`}>
                    {sr ? 'Po beogradskom vremenu.' : 'Belgrade time.'}
                  </p>
                </div>
                <BookingCalendar
                  language={language}
                  onBooked={handleBooked}
                  preselectWeekday={preselectWeekday}
                  accent="indigo"
                  theme="light"
                  source="izrada-sajta-detalji"
                  onSlotPicked={handleSlotPicked}
                  askCompany
                />
              </div>
            </div>

            <div className="lg:col-span-5">
              <h3 data-reveal="rise" style={vars({ '--dl': '360ms' })} className={TYPE.h3}>{sr ? 'Šta dobijate na pozivu' : 'What you get on the call'}</h3>
              <ul className="mt-4 md:mt-5 space-y-3">
                {(sr
                  ? [
                      'Prolazimo kroz to kako vaša firma radi danas',
                      'Pokazujemo šta ima smisla digitalizovati',
                      'Dobijate iskren predlog sledećih koraka',
                      'Bez pritiska i bez nametljive prodaje',
                    ]
                  : [
                      'We go through how your business runs today',
                      'We show you what makes sense to digitize',
                      'You get an honest proposal for next steps',
                      'No pressure and no hard sell',
                    ]
                ).map((item, i) => (
                  <li key={item} data-reveal="rise" style={vars({ '--d': `${i * 80}ms`, '--dl': '440ms' })} className="flex items-start gap-3">
                    <span className="mt-0.5 flex-shrink-0 w-5 h-5 rounded-full bg-indigo-50 text-indigo-700 flex items-center justify-center">
                      <Check className="w-3.5 h-3.5" strokeWidth={2.5} aria-hidden="true" />
                    </span>
                    <span className={TYPE.body}>{item}</span>
                  </li>
                ))}
              </ul>

              {/* Otkrivanje je na omotaču, da ne pregazi prelaz boje na hover. */}
              <div data-reveal="rise" style={vars({ '--dl': '200ms' })} className="mt-6 md:mt-8">
              <a
                href={`tel:${NAP.phone.tel}`}
                /* trackPhoneClick već šalje Meta `Contact` (uz GA4); drugi
                   poziv je isti klik brojao dvaput. */
                onClick={() => trackPhoneClick(NAP.phone.tel, 'izrada_sajta_detalji_booking', language)}
                className={`group flex items-center gap-4 rounded-xl border border-slate-200 bg-white p-4 transition-colors duration-200 hover:border-slate-300 ${FOCUS}`}
              >
                <img
                  src="/images/Strahinja izrada sajta.webp" width={800} height={800}
                  alt="Strahinja Zekanović"
                  className="w-12 h-12 rounded-full object-cover object-top flex-shrink-0" loading="lazy" />
                <span className="flex-1 min-w-0">
                  <span className={`hidden md:block ${TYPE.small}`}>
                    {sr ? 'Radije biste odmah razgovarali?' : 'Would you rather talk right away?'}
                  </span>
                  {/* Broj je nelomljiv: ili staje u isti red, ili ceo prelazi u sledeći. */}
                  <span className="block text-base font-semibold leading-snug text-slate-900">
                    {sr ? 'Pozovite Strahinju' : 'Call Strahinja'}
                    <span className="hidden md:inline">:</span>{' '}
                    <span className="block md:inline whitespace-nowrap tabular-nums">
                      {sr ? NAP.phone.local : NAP.phone.display}
                    </span>
                  </span>
                </span>
                <span className="flex-shrink-0 w-10 h-10 rounded-full bg-indigo-50 text-indigo-700 flex items-center justify-center transition-colors duration-200 group-hover:bg-indigo-600 group-hover:text-white">
                  <Phone className="w-4 h-4" aria-hidden="true" />
                </span>
              </a>
              </div>
            </div>
          </div>
        </section>

        {/* Softver: tri najnovija projekta kao veliki prozori, naizmenično levo
            i desno. Svaki vodi na svoju stranicu /softver/:slug. */}
        <section id="softver" className={SECTION}>
          <div className={CONTAINER}>
            {sectionHeader(
              sr ? 'Softver koji već radi u firmama' : 'Software already at work in real businesses',
              sr
                ? 'Najnoviji projekti: od poslastičarnice i prodavnice do knjigovodstvene agencije.'
                : 'Our latest projects: from a pastry shop and a retail store to an accounting firm.'
            )}

            <div className="mt-8 md:mt-16 lg:mt-20 space-y-6 md:space-y-10 lg:space-y-36">
              {softwareProjects.map((project, i) => {
                const flip = i % 2 === 1;
                const to = `/softver/${project.slug}`;
                const track = () => trackCTAClick(`Softver: ${project.name}`, 'izrada_sajta_detalji_softver', language);
                return (
                  <article
                    key={project.slug}
                    /* Ispod lg: kartica sa okvirom; snimak je njen gornji deo. */
                    className="grid grid-cols-1 lg:grid-cols-12 lg:gap-x-14 items-center max-lg:rounded-2xl max-lg:border max-lg:border-slate-200 max-lg:bg-white max-lg:overflow-hidden max-lg:shadow-[0_1px_2px_rgba(15,23,42,0.04),0_20px_40px_-28px_rgba(15,23,42,0.3)]"
                  >
                    {/* Prozor aplikacije; manji snimak preko ugla, na strani teksta */}
                    <div
                      data-reveal="window"
                      style={vars({ '--dx': flip ? '-32px' : '32px' })}
                      className={`relative lg:col-span-7 ${flip ? 'lg:order-2 xl:-mr-16' : 'xl:-ml-16'}`}
                    >
                      <Link
                        to={to}
                        tabIndex={-1}
                        onClick={track}
                        className="block bg-white overflow-hidden lg:rounded-2xl lg:border lg:border-slate-200 lg:shadow-[0_1px_2px_rgba(15,23,42,0.04),0_32px_64px_-28px_rgba(15,23,42,0.35)] transition-shadow duration-300 ease-out lg:hover:shadow-[0_1px_2px_rgba(15,23,42,0.04),0_40px_80px_-28px_rgba(15,23,42,0.45)]"
                      >
                        <div className="flex items-center gap-3 px-4 h-10 border-b border-slate-200 bg-slate-50" aria-hidden="true">
                          <span className="flex gap-1.5 flex-shrink-0">
                            <span className="w-2.5 h-2.5 rounded-full bg-slate-300/70" />
                            <span className="w-2.5 h-2.5 rounded-full bg-slate-300/70" />
                            <span className="w-2.5 h-2.5 rounded-full bg-slate-300/70" />
                          </span>
                          <span className="flex-1 min-w-0 truncate text-center text-xs font-medium text-slate-500">{project.name}</span>
                          <span className="w-[42px] flex-shrink-0" />
                        </div>
                        {/* Na telefonu ceo ekran bi bio sitan: prikazujemo gornji levi
                            deo snimka, krupnije, pa se tekst u aplikaciji čita. */}
                        <div className="fx-shot bg-slate-100 aspect-[4/3] md:aspect-auto">
                          <img
                            src={project.cover.src}
                            width={project.cover.width}
                            height={project.cover.height}
                            alt={project.cover.alt[language]}
                            className="block w-full h-full md:h-auto object-cover object-left-top"
                            loading="lazy"
                          />
                        </div>
                      </Link>
                      {project.detail && (
                        <div className={`fx-detail hidden lg:block absolute -bottom-10 w-[34%] xl:w-[38%] ${flip ? '-left-6' : '-right-6'}`}>
                          <div className="rounded-xl overflow-hidden border border-slate-200 bg-white shadow-[0_2px_4px_rgba(15,23,42,0.06),0_28px_56px_-20px_rgba(15,23,42,0.4)]">
                            <img
                              src={project.detail.src}
                              width={project.detail.width}
                              height={project.detail.height}
                              alt={project.detail.alt[language]}
                              className="block w-full h-auto"
                              loading="lazy"
                            />
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Za koga, šta rešava, tri funkcije, dva broja */}
                    <div className={`p-5 sm:p-7 lg:p-0 lg:col-span-5 ${flip ? 'lg:order-1' : ''}`}>
                      <h3 data-reveal="rise" className="font-sans text-[1.75rem] md:text-4xl font-bold leading-tight tracking-[-0.02em] text-slate-900">
                        <Link to={to} tabIndex={-1} onClick={track} className="hover:text-indigo-700 transition-colors">
                          {project.name}
                        </Link>
                      </h3>
                      <p data-reveal="rise" style={vars({ '--d': '80ms' })} className={`${TYPE.small} mt-1 md:mt-2`}>
                        {project.client[language]}
                      </p>
                      <p data-reveal="rise" style={vars({ '--d': '160ms' })} className="mt-3 md:mt-5 text-[1.0625rem] md:text-xl leading-relaxed text-slate-700 text-pretty">
                        {project.headline[language]}
                      </p>
                      {/* Na telefonu bez spiska funkcija i brojeva: naziv, jedna
                          rečenica i dugme su dovoljni, ostalo je na stranici projekta. */}
                      <ul className="hidden md:block mt-6 space-y-3">
                        {project.features[language].map((feature, k) => (
                          <li key={feature} data-reveal="rise" style={vars({ '--d': `${240 + k * 80}ms` })} className="flex items-start gap-3">
                            <span className="mt-0.5 flex-shrink-0 w-5 h-5 rounded-full bg-indigo-50 text-indigo-700 flex items-center justify-center">
                              <Check className="w-3.5 h-3.5" strokeWidth={2.5} aria-hidden="true" />
                            </span>
                            <span className={TYPE.body}>{feature}</span>
                          </li>
                        ))}
                      </ul>
                      <dl data-reveal="rise" style={vars({ '--d': '520ms' })} className="hidden md:grid mt-8 pt-6 border-t border-slate-200 grid-cols-2 gap-6">
                        {project.stats.slice(0, 2).map((stat) => (
                          <div key={stat.label.sr} className="flex flex-col-reverse justify-end">
                            <dt className="mt-1 text-sm leading-snug text-slate-500">{stat.label[language]}</dt>
                            <dd className="font-sans text-2xl font-bold tracking-[-0.01em] tabular-nums text-slate-900">{stat.value[language]}</dd>
                          </div>
                        ))}
                      </dl>
                      <div data-reveal="rise" style={vars({ '--d': '600ms' })} className="mt-5 md:mt-8">
                        <Link to={to} onClick={track} className={`${BTN.secondary} w-full sm:w-auto`}>
                          {sr ? 'Pogledajte projekat' : 'View the project'}
                          <ArrowRight className={ARROW} aria-hidden="true" />
                        </Link>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* Portfolio sajtova; kartice otvaraju /portfolio/:slug case study. */}
        <section id="case-study" className={`${SECTION} bg-slate-50 border-y border-slate-200`}>
          <div className={CONTAINER}>
            {sectionHeader(
              sr ? 'Sajtovi za stvarne klijente' : 'Websites for real clients',
              sr
                ? 'Deo od preko 50 projekata, svaki rađen po meri klijenta.'
                : 'A selection from 50+ projects, each built to fit the client.'
            )}

            {/* Kartice: na mobilnom horizontalni scroll carousel, na desktopu grid */}
            {(() => {
              type Card = {
                key: string;
                to?: string;
                href?: string;
                siteImg: string;
                title: string;
                industry: string;
                description: string;
                chips: string[];
                domain: string;
              };

              const domainOf = (url: string) => {
                try {
                  return new URL(url).hostname.replace(/^www\./, '');
                } catch {
                  return '';
                }
              };

              /* Case studies: svaki otvara svoju /portfolio/:slug stranicu */
              const cards: Card[] = portfolioProjects.map((p) => ({
                key: p.slug,
                to: `/portfolio/${p.slug}`,
                siteImg: p.image,
                title: p.title,
                industry: p.clientIndustry[language],
                description: p.description[language],
                chips: p.tags[language],
                domain: domainOf(p.link),
              }));

              /* Klijenti bez zasebne case-study stranice: vode na živi sajt */
              const externalOnly: Card[] = [
                { key: 'poklon', href: 'https://pokloniportret.rs/', siteImg: '/images/poklon.webp', title: 'Pokloni Portret', industry: sr ? 'Personalizovani pokloni' : 'Personalized gifts', description: sr ? 'Portreti po narudžbini, sa galerijom radova i online porudžbinama.' : 'Custom portraits with a work gallery and online ordering.', chips: sr ? ['Web Sajt', 'Porudžbine'] : ['Website', 'Orders'], domain: 'pokloniportret.rs' },
                { key: 'loki', href: 'https://lokin4.rs/', siteImg: '/images/loki.webp', title: 'Loki N-4', industry: sr ? 'Betonski elementi' : 'Concrete elements', description: sr ? 'Prepoznatljiv brend na webu, sa jasnim identitetom i porukom.' : 'A recognizable brand online, with a clear identity and message.', chips: sr ? ['Web Sajt', 'Brending'] : ['Website', 'Branding'], domain: 'lokin4.rs' },
                { key: 'lako', href: 'https://lakosistem.rs/', siteImg: '/images/lako.webp', title: 'Lako Sistem', industry: sr ? 'Papirna galanterija' : 'Paper goods', description: sr ? 'Moderan prezentacioni sajt koji gradi preglednost i autoritet.' : 'A modern presentation site built for clarity and authority.', chips: sr ? ['Web Sajt', 'Prezentacija'] : ['Website', 'Presentation'], domain: 'lakosistem.rs' },
                { key: 'jastuci', href: 'https://vazdusnijastuci.rs/', siteImg: '/images/jastuci.webp', title: 'Vazdušni jastuci', industry: sr ? 'Auto delovi' : 'Auto parts', description: sr ? 'Pregledan katalog auto delova i jednostavna forma za upite.' : 'A clear auto parts catalog with a simple inquiry form.', chips: sr ? ['Web Sajt', 'Katalog'] : ['Website', 'Catalog'], domain: 'vazdusnijastuci.rs' },
              ];

              const allCards = [...cards, ...externalOnly];

              const cardInner = (card: Card) => (
                <>
                  {/* Screenshot u okviru pregledača */}
                  <div className="relative bg-slate-100 border-b border-slate-200">
                    <div className="flex items-center gap-3 px-4 h-9 border-b border-slate-200 bg-white">
                      <div className="flex gap-1.5 flex-shrink-0">
                        <span className="w-2.5 h-2.5 rounded-full bg-slate-200" />
                        <span className="w-2.5 h-2.5 rounded-full bg-slate-200" />
                        <span className="w-2.5 h-2.5 rounded-full bg-slate-200" />
                      </div>
                      {card.domain && (
                        <span className="flex-1 min-w-0 truncate text-center text-xs text-slate-400 font-medium">
                          {card.domain}
                        </span>
                      )}
                      <span className="w-[42px] flex-shrink-0" />
                    </div>
                    <div className="fx-shot aspect-[16/10] overflow-hidden">
                      <img
                        src={card.siteImg}
                        alt={sr ? `Sajt ${card.title}, AiSajt portfolio` : `${card.title} website, AiSajt portfolio`}
                        className="w-full h-full object-cover object-top transition-transform duration-700 ease-out md:group-hover:scale-[1.03]"
                        loading="lazy"
                      />
                    </div>
                  </div>

                  {/* Tekst */}
                  <div className="p-6 flex flex-col flex-1">
                    <h3 className={TYPE.h3}>{card.title}</h3>
                    <p className={`${TYPE.small} mt-1 truncate`}>{card.industry}</p>
                    <p className={`${TYPE.body} mt-4`}>{card.description}</p>
                    <div className="flex flex-wrap gap-1.5 mt-5">
                      {card.chips.map((chip) => (
                        <span key={chip} className="px-2.5 py-1 rounded-md bg-slate-100 text-slate-600 text-xs font-medium">
                          {chip}
                        </span>
                      ))}
                    </div>
                    <div className="mt-auto pt-6">
                      <div className="pt-5 border-t border-slate-100 flex items-center justify-between">
                        <span className="text-sm font-semibold text-slate-900 md:group-hover:text-indigo-600 transition-colors duration-200">
                          {card.to
                            ? (sr ? 'Pogledajte projekat' : 'View project')
                            : (sr ? 'Posetite sajt' : 'Visit site')}
                        </span>
                        <span className="w-9 h-9 rounded-full border border-slate-200 flex items-center justify-center text-slate-500 transition-colors duration-200 md:group-hover:bg-indigo-600 md:group-hover:border-indigo-600 md:group-hover:text-white">
                          {card.to ? <ArrowRight className="w-4 h-4" aria-hidden="true" /> : <ArrowUpRight className="w-4 h-4" aria-hidden="true" />}
                        </span>
                      </div>
                    </div>
                  </div>
                </>
              );

              const cardClass = `group rounded-xl border border-slate-200 bg-white overflow-hidden flex flex-col h-full shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-[border-color,box-shadow] duration-300 ease-out md:hover:border-slate-300 md:hover:shadow-[0_18px_40px_-16px_rgba(15,23,42,0.22)] ${FOCUS}`;

              const cardEl = (card: Card) =>
                card.to ? (
                  <Link to={card.to} className={cardClass}>
                    {cardInner(card)}
                  </Link>
                ) : (
                  <a href={card.href} target="_blank" rel="noopener noreferrer" className={cardClass}>
                    {cardInner(card)}
                  </a>
                );

              /* Sažeta kartica za telefon: snimak, naziv i delatnost. Opis i
                 oznake ostaju na case study stranici i na desktop kartici. */
              const compactClass = `group flex flex-col h-full rounded-xl border border-slate-200 bg-white overflow-hidden shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-colors duration-200 active:border-slate-300 ${FOCUS}`;
              const compactInner = (card: Card) => (
                <>
                  <div className="flex items-center gap-1 px-2.5 h-5 border-b border-slate-200 bg-white" aria-hidden="true">
                    <span className="w-1.5 h-1.5 rounded-full bg-slate-200" />
                    <span className="w-1.5 h-1.5 rounded-full bg-slate-200" />
                    <span className="w-1.5 h-1.5 rounded-full bg-slate-200" />
                  </div>
                  <div className="aspect-[16/10] overflow-hidden bg-slate-100 border-b border-slate-200">
                    <img
                      src={card.siteImg}
                      alt={sr ? `Sajt ${card.title}, AiSajt portfolio` : `${card.title} website, AiSajt portfolio`}
                      className="w-full h-full object-cover object-top"
                      loading="lazy"
                    />
                  </div>
                  <div className="flex flex-1 items-start gap-2 px-3 py-2.5">
                    <div className="flex-1 min-w-0">
                      <h3 className="font-sans text-sm font-semibold leading-snug text-slate-900 truncate">{card.title}</h3>
                      <p className="text-xs leading-snug text-slate-500 truncate mt-0.5">{card.industry}</p>
                    </div>
                    {card.to
                      ? <ArrowRight className="w-3.5 h-3.5 mt-0.5 flex-shrink-0 text-slate-400" aria-hidden="true" />
                      : <ArrowUpRight className="w-3.5 h-3.5 mt-0.5 flex-shrink-0 text-slate-400" aria-hidden="true" />}
                  </div>
                </>
              );
              const compactEl = (card: Card) =>
                card.to ? (
                  <Link to={card.to} className={compactClass}>{compactInner(card)}</Link>
                ) : (
                  <a href={card.href} target="_blank" rel="noopener noreferrer" className={compactClass}>{compactInner(card)}</a>
                );

              const navBtn = 'flex w-11 h-11 items-center justify-center rounded-full border border-slate-300 bg-white text-slate-700 transition-[background-color,border-color,opacity] duration-200 active:bg-slate-100 disabled:opacity-35 disabled:pointer-events-none';

              return (
                <>
                  {/* Telefon: dva reda kartica, prevlačenje u stranu */}
                  <div data-reveal="rise" style={vars({ '--d': '120ms' })} className="md:hidden mt-8 -mx-5">
                    <div
                      ref={carouselRef}
                      role="region"
                      aria-label={sr ? 'Projekti, prevucite u stranu' : 'Projects, swipe sideways'}
                      className="grid grid-rows-2 grid-flow-col auto-cols-[min(40vw,15rem)] gap-3 overflow-x-auto overscroll-x-contain px-5 snap-x snap-mandatory scroll-px-5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
                    >
                      {allCards.map((card) => (
                        <div key={card.key} className="snap-start min-w-0">
                          {compactEl(card)}
                        </div>
                      ))}
                    </div>
                    <div className="mt-4 px-5 flex items-center gap-4">
                      <span className="relative h-1 flex-1 overflow-hidden rounded-full bg-slate-200" aria-hidden="true">
                        <span ref={carouselThumbRef} className="absolute inset-y-0 left-0 w-1/3 rounded-full bg-indigo-600" />
                      </span>
                      <span className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => scrollCarousel(-1)}
                          disabled={carouselEdge.start}
                          aria-label={sr ? 'Prethodni projekti' : 'Previous projects'}
                          className={`${navBtn} ${FOCUS}`}
                        >
                          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => scrollCarousel(1)}
                          disabled={carouselEdge.end}
                          aria-label={sr ? 'Sledeći projekti' : 'Next projects'}
                          className={`${navBtn} ${FOCUS}`}
                        >
                          <ArrowRight className="w-4 h-4" aria-hidden="true" />
                        </button>
                      </span>
                    </div>
                  </div>

                  {/* Desktop: grid sa "Prikažite još", prvo 6 pa po 3 */}
                  <div className="hidden md:block">
                    <div className="grid grid-cols-2 xl:grid-cols-3 gap-6 lg:gap-8 mt-16">
                      {allCards.slice(0, visibleCards).map((card, i) => (
                        <div key={card.key} data-reveal="card" style={vars({ '--i': i % 3 })}>
                          {cardEl(card)}
                        </div>
                      ))}
                    </div>
                    {visibleCards < allCards.length && (
                      <div data-reveal="rise" className="flex flex-col items-center gap-3 mt-12">
                        <button
                          type="button"
                          onClick={() => setVisibleCards((n) => n + 3)}
                          className={BTN.secondary}
                        >
                          {sr ? 'Prikažite još projekata' : 'Show more projects'}
                          <ChevronDown className="w-4 h-4 flex-shrink-0 text-slate-500 transition-transform duration-200 ease-out group-hover:translate-y-0.5" aria-hidden="true" />
                        </button>
                        <span className={TYPE.small}>
                          {sr
                            ? `Prikazano ${Math.min(visibleCards, allCards.length)} od ${allCards.length}`
                            : `Showing ${Math.min(visibleCards, allCards.length)} of ${allCards.length}`}
                        </span>
                      </div>
                    )}
                  </div>
                </>
              );
            })()}
          </div>
        </section>

        {/* Tim: lični pristup je glavna razlika */}
        <section id="meet-the-team" className={SECTION}>
          <div className={CONTAINER}>
            {sectionHeader(
              sr ? 'Ljudi sa kojima radite' : 'The people you work with',
              sr
                ? 'Bez posrednika. Od prvog poziva do isporuke razgovarate direktno sa nama.'
                : 'No middlemen. From the first call to delivery you talk directly to us.'
            )}

            <ul className="mt-8 md:mt-16 grid sm:grid-cols-3 gap-3 sm:gap-6 lg:gap-8">
              {[
                { name: 'Bogdan Građanin', role: sr ? 'Suvlasnik, programer' : 'Co-owner, developer', image: '/images/boban Izrada sajta .webp' },
                { name: 'Strahinja Zekanović', role: sr ? 'Suvlasnik, dizajn i poslovanje' : 'Co-owner, design and operations', image: '/images/Strahinja izrada sajta.webp' },
                { name: 'Marko Devedžić', role: sr ? 'SEO i održavanje sajtova' : 'SEO and website maintenance', image: '/images/Dedza SEO OPTIMIZACIJA.webp' },
              ].map((member, i) => (
                <li key={member.name} data-reveal="portrait" style={vars({ '--i': i })} className="flex sm:block items-center gap-4 rounded-xl border border-slate-200 bg-white p-3 sm:p-0 sm:overflow-hidden">
                  <img
                    src={member.image} width={800} height={800}
                    alt={member.name}
                    className="fx-photo w-20 h-20 sm:w-full sm:h-auto sm:aspect-square rounded-lg sm:rounded-none object-cover object-top flex-shrink-0 bg-slate-100"
                    loading="lazy" />
                  <div className="sm:p-5">
                    <h3 className={TYPE.h3}>{member.name}</h3>
                    <p className={`${TYPE.small} mt-1`}>{member.role}</p>
                  </div>
                </li>
              ))}
            </ul>

          </div>
        </section>

        {/* Proces saradnje: zakačen za ekran, skrol vodi korak po korak */}
        <ProcessStory sr={sr} onBook={goToBooking} />

        <FunnelCta target={{ onBook: goToBooking }} phonePlacement="izrada_sajta_detalji_cta" />
      </main>

      <FunnelFooter />

      {/* WhatsApp i Viber, dole desno iznad mehurića za zakazivanje. Vidljivi
          su odmah i stalno (forma je na telefonu skoro na vrhu, pa bi pravilo
          "sakrij dok je forma u kadru" sakrilo dugmad baš na početku); sklanjaju
          se samo dok je widget za zakazivanje otvoren. */}
      <MessageButtons
        language={language}
        raised={bubbleVisible && !bookingInView}
        hidden={widgetOpen}
      />

      {/* Plutajući widget vodi na formu (sakriven na mobilnom dok je forma u kadru).

          Kontejner mora da bude pointer-events-none: on se razvlači po
          zatvorenom w-80 panelu unutra, pa je na telefonu 320x387px i pokriva
          skoro celu donju polovinu ekrana. Sa pointer-events:auto je gutao
          tapove namenjene sadržaju ispod. Interaktivni su samo panel (kad je
          otvoren) i dugme ispod. */}
      <div className={`fixed bottom-6 right-5 z-50 flex-col items-end gap-3 pointer-events-none ${bookingInView ? 'hidden md:flex' : 'flex'}`}>
        <div
          className={`transition-all duration-300 ease-out origin-bottom-right ${
            widgetOpen ? 'opacity-100 scale-100 translate-y-0 pointer-events-auto' : 'opacity-0 scale-95 translate-y-3 pointer-events-none'
          }`}
        >
          <div className="w-[min(20rem,calc(100vw-2.5rem))] rounded-2xl bg-white border border-slate-200 shadow-[0_24px_48px_-16px_rgba(15,23,42,0.3)] overflow-hidden">
            <div className="px-5 pt-5 pb-4 flex items-start gap-3">
              <img src="/images/Strahinja izrada sajta.webp" width={800} height={800} alt="Strahinja Zekanović" className="w-10 h-10 rounded-full object-cover object-top flex-shrink-0" loading="lazy" />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-slate-900 leading-tight">Strahinja Zekanović</p>
                <p className="text-sm text-slate-500">{sr ? 'Suvlasnik, AiSajt' : 'Co-owner, AiSajt'}</p>
              </div>
              <button
                type="button"
                onClick={() => setWidgetOpen(false)}
                className={`-mr-1 -mt-1 w-8 h-8 rounded-md flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors flex-shrink-0 ${FOCUS}`}
                aria-label={sr ? 'Zatvori' : 'Close'}
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
            <div className="px-5 pb-4 border-b border-slate-100">
              <p className="text-base font-semibold text-slate-900">{sr ? 'Besplatan poziv sa timom' : 'A free call with the team'}</p>
              <p className="hidden md:block text-sm text-slate-600 mt-1 leading-relaxed">
                {sr ? 'Izaberite dan, a mi vas zovemo u terminu koji vam odgovara.' : 'Pick a day and we will call you at a time that suits you.'}
              </p>
            </div>
            <div className="px-5 pt-4">
              <div className="flex gap-1.5">
                {dayLabels.map((label, i) => (
                  <button
                    key={label}
                    type="button"
                    onClick={() => {
                      setSelectedDay(i);
                      /* dayLabels ide PON…SUB, pa je ISO dan i + 1 */
                      setPreselectWeekday({ isoDow: i + 1, nonce: Date.now() });
                      setWidgetOpen(false);
                      setTimeout(goToBooking, 150);
                    }}
                    className={`flex-1 py-2.5 rounded-lg border text-[11px] font-semibold uppercase tracking-wide transition-colors ${FOCUS} ${
                      selectedDay === i
                        ? 'bg-indigo-600 border-indigo-600 text-white'
                        : 'bg-white border-slate-200 text-slate-600 hover:border-indigo-400 hover:text-slate-900'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
            <div className="p-5">
              <button type="button" onClick={goToBooking} className={`${BTN.primarySm} w-full`}>
                {sr ? 'Zakažite poziv' : 'Book a call'}
                <ArrowRight className={ARROW} aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setWidgetOpen((v) => !v)}
          className={`p-0 w-14 h-14 rounded-full overflow-hidden border-2 border-white bg-white shadow-[0_12px_28px_-10px_rgba(15,23,42,0.45)] ring-1 ring-slate-200 transition-all duration-500 ease-out ${FOCUS} ${
            bubbleVisible
              ? 'opacity-100 scale-100 translate-y-0 hover:scale-105 pointer-events-auto'
              : 'opacity-0 scale-50 translate-y-4 pointer-events-none'
          }`}
          aria-label={sr ? 'Zakažite poziv' : 'Book a call'}
        >
          <img src="/images/Strahinja izrada sajta.webp" width={800} height={800} alt="" className="w-full h-full object-cover object-top" loading="lazy" />
        </button>
      </div>
    </div>
  );
}
