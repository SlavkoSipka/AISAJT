import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, ArrowLeft, CheckCircle, Calendar, Clock } from 'lucide-react';
import { bookingSupabase } from '../../lib/supabaseClient';
import type { BookingSource } from '../../lib/bookingSources';
import type { Language } from '../../types/language';

interface Slot {
  slot_at: string;
  is_free: boolean;
}

interface BookingCalendarProps {
  language: Language;
  /** Pozvano posle uspešne rezervacije — koristi se za HubSpot lead + redirect. */
  onBooked: (data: {
    firstName: string;
    lastName: string;
    phone: string;
    email: string;
    /** Naziv firme, opciono — ide samo u HubSpot i mejl, ne u bazu termina. */
    company: string;
    slotAt: string;
  }) => void | Promise<void>;
  /** Klik na dan u plutajućem widgetu — bira prvi sledeći takav dan.
      `nonce` se menja pri svakom kliku da bi i isti dan ponovo okinuo efekat. */
  preselectWeekday?: { isoDow: number; nonce: number } | null;
  /** Boja se poklapa sa stranicom na kojoj kalendar stoji. */
  accent?: 'pink' | 'cyan' | 'indigo';
  /** Tamna podloga (podrazumevano) ili svetla, za stranice u belom AiSajt stilu. */
  theme?: 'dark' | 'light';
  /** Sa koje stranice je zakazano — upisuje se u `bookings.source`.
      Ne utiče na dostupnost: termin zauzet ovde je zauzet na svim stranicama. */
  source: BookingSource;
  /** Izabran termin — mikro-konverzija, pre nego što se forma pošalje. */
  onSlotPicked?: (slotAt: string) => void;
  /** Prikaži opciono polje "Naziv firme" (za sada samo na funnelu). */
  askCompany?: boolean;
}

/* Tailwind ne ume da izvede klase u runtime-u, pa idu kao pune vrednosti. */
const ACCENTS = {
  pink: {
    spinner: 'border-pink-500',
    dayActive: 'bg-pink-600 border-pink-500 text-white',
    dayHover: 'md:hover:border-pink-500/50',
    banner: 'bg-pink-500/10 border-pink-500/30',
    bannerIcon: 'text-pink-400',
    bannerTime: 'text-pink-300',
    ring: 'focus:ring-pink-500',
    submit: 'bg-pink-600 md:hover:bg-pink-500 active:bg-pink-700 shadow-[0_2px_16px_rgba(236,72,153,0.4)]',
    slotHover: 'md:hover:bg-pink-600 md:hover:border-pink-500 active:bg-pink-700',
  },
  cyan: {
    spinner: 'border-cyan-400',
    dayActive: 'bg-cyan-500 border-cyan-400 text-white',
    dayHover: 'md:hover:border-cyan-400/50',
    banner: 'bg-cyan-500/10 border-cyan-400/30',
    bannerIcon: 'text-cyan-400',
    bannerTime: 'text-cyan-300',
    ring: 'focus:ring-cyan-400',
    submit: 'bg-cyan-500 md:hover:bg-cyan-400 active:bg-cyan-600 shadow-[0_2px_16px_rgba(34,211,238,0.4)]',
    slotHover: 'md:hover:bg-cyan-500 md:hover:border-cyan-400 active:bg-cyan-600',
  },
  indigo: {
    spinner: 'border-indigo-600',
    dayActive: 'bg-indigo-600 border-indigo-600 text-white',
    dayHover: 'md:hover:border-indigo-400',
    banner: 'bg-indigo-50 border-indigo-200',
    bannerIcon: 'text-indigo-600',
    bannerTime: 'text-indigo-700',
    ring: 'focus:ring-indigo-500',
    submit: 'bg-indigo-600 md:hover:bg-indigo-700 active:bg-indigo-800 shadow-[0_8px_20px_-10px_rgba(79,70,229,0.6)]',
    slotHover: 'md:hover:bg-indigo-50 md:hover:border-indigo-500 md:hover:text-indigo-700 active:bg-indigo-100',
  },
} as const;

/* Neutralne površine: tamna tema je ona koju koriste stare stranice,
   svetla prati beli AiSajt stil (slate + indigo). */
const THEMES = {
  dark: {
    panel: 'border-gray-700 bg-gray-900/60',
    panelText: 'text-gray-300',
    panelMuted: 'text-gray-500',
    title: 'text-white',
    muted: 'text-gray-400',
    back: 'text-gray-400 hover:text-white',
    input: 'bg-gray-800/60 text-white placeholder-gray-500',
    inputBorder: 'border-gray-700',
    strong: 'text-white',
    dayIdle: 'bg-white/5 border-white/10 text-gray-400 md:hover:text-white',
    slotIdle: 'bg-white/5 border-white/10 text-gray-200 md:hover:text-white',
    slotTaken: 'bg-transparent border-white/5 text-gray-600',
    label: 'text-gray-400',
    legal: 'text-gray-500',
    legalLink: 'hover:text-gray-400',
    error: 'text-red-400',
    dayShape: 'w-[62px] py-2 rounded-xl',
    slotShape: 'py-2.5 rounded-lg text-xs sm:text-sm',
    dayCaption: 'text-[10px]',
    submitShape: 'py-3.5 px-5 rounded-xl text-sm md:text-base',
    focus: '',
  },
  light: {
    panel: 'border-slate-200 bg-slate-50',
    panelText: 'text-slate-700',
    panelMuted: 'text-slate-500',
    title: 'text-slate-900',
    muted: 'text-slate-600',
    back: 'text-slate-500 hover:text-slate-900',
    input: 'bg-white text-slate-900 placeholder-slate-400',
    inputBorder: 'border-slate-300',
    strong: 'text-slate-900',
    dayIdle: 'bg-white border-slate-200 text-slate-600 md:hover:text-slate-900',
    slotIdle: 'bg-white border-slate-200 text-slate-800',
    slotTaken: 'bg-slate-50 border-slate-100 text-slate-300',
    label: 'text-slate-500',
    legal: 'text-slate-500',
    legalLink: 'hover:text-slate-700',
    error: 'text-red-600',
    /* Isti oblik kao dugmad na stranici: radijus 8px, visina 44 do 48px. */
    dayShape: 'w-[68px] py-2.5 rounded-lg',
    slotShape: 'h-11 rounded-lg text-sm',
    dayCaption: 'text-[11px]',
    submitShape: 'h-12 px-6 rounded-lg text-base',
    focus: 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2',
  },
} as const;

const TZ = 'Europe/Belgrade';

/* Lokalno (npm run dev) nema ključeva za Supabase, pa bi kalendar pisao
   "nije dostupan". Da bi izgled mogao da se proveri, prikazuje probne
   termine. Ništa se ne upisuje i ništa ne odlazi u HubSpot ni Pixel; u
   produkcijskom buildu (DEV je false) ovaj režim ne postoji. */
const PREVIEW = import.meta.env.DEV && !bookingSupabase;

function previewSlots(): Slot[] {
  const out: Slot[] = [];
  const today = new Date();
  let added = 0;
  for (let d = 1; added < 7 && d < 14; d++) {
    const day = new Date(today.getFullYear(), today.getMonth(), today.getDate() + d);
    if (day.getDay() === 0) continue;
    added++;
    for (let h = 10; h < 18; h++) {
      for (const m of [0, 30]) {
        const at = new Date(day);
        at.setHours(h, m, 0, 0);
        out.push({ slot_at: at.toISOString(), is_free: (h * 7 + m + d * 3) % 5 !== 0 });
      }
    }
  }
  return out;
}

const DAY_SHORT_SR = ['NED', 'PON', 'UTO', 'SRE', 'ČET', 'PET', 'SUB'];
const DAY_SHORT_EN = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
const MONTH_SR = ['jan', 'feb', 'mar', 'apr', 'maj', 'jun', 'jul', 'avg', 'sep', 'okt', 'nov', 'dec'];
const MONTH_EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** Datum u beogradskoj zoni kao 'YYYY-MM-DD', nezavisno od zone posetioca. */
function belgradeDayKey(iso: string): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: TZ,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date(iso));
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? '';
  return `${get('year')}-${get('month')}-${get('day')}`;
}

/** Termin ispisan za čoveka, u beogradskoj zoni — ide u mejl i u HubSpot. */
export function formatBookingSlot(iso: string): string {
  return new Intl.DateTimeFormat('sr-Latn', {
    timeZone: TZ,
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(new Date(iso));
}

function belgradeTime(iso: string): string {
  return new Intl.DateTimeFormat('sr-RS', {
    timeZone: TZ,
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(new Date(iso));
}

export function BookingCalendar({ language, onBooked, preselectWeekday, accent = 'pink', theme = 'dark', source, onSlotPicked, askCompany = false }: BookingCalendarProps) {
  const c = ACCENTS[accent];
  const t = THEMES[theme];
  const sr = language === 'sr';

  const [slots, setSlots] = useState<Slot[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [selectedDay, setSelectedDay] = useState<string | null>(null);
  const [selectedSlot, setSelectedSlot] = useState<string | null>(null);
  const [step, setStep] = useState<'slot' | 'details' | 'done'>('slot');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [triedSubmit, setTriedSubmit] = useState(false);
  const [form, setForm] = useState({ firstName: '', lastName: '', phone: '', email: '', company: '' });

  const daysRowRef = useRef<HTMLDivElement>(null);
  /* Red dana je proskrolovan do kraja: tada desna ivica više ne bledi. */
  const [daysAtEnd, setDaysAtEnd] = useState(false);
  const onDaysScroll = () => {
    const el = daysRowRef.current;
    if (el) setDaysAtEnd(el.scrollLeft + el.clientWidth >= el.scrollWidth - 4);
  };

  /* ── Učitavanje slobodnih termina ─────────────────────────────────────── */
  const loadSlots = async () => {
    if (PREVIEW) {
      setSlots(previewSlots());
      setLoading(false);
      return;
    }
    if (!bookingSupabase) {
      setLoadError(true);
      setLoading(false);
      return;
    }
    setLoading(true);
    const { data, error } = await bookingSupabase.rpc('get_available_slots');
    if (error || !data) {
      setLoadError(true);
    } else {
      setLoadError(false);
      setSlots(data as Slot[]);
    }
    setLoading(false);
  };

  useEffect(() => {
    loadSlots();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* ── Grupisanje po danima ─────────────────────────────────────────────── */
  const days = useMemo(() => {
    const map = new Map<string, Slot[]>();
    for (const s of slots) {
      const key = belgradeDayKey(s.slot_at);
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(s);
    }
    return [...map.entries()]
      .map(([key, daySlots]) => ({
        key,
        slots: daySlots,
        freeCount: daySlots.filter((s) => s.is_free).length,
      }))
      .filter((d) => d.freeCount > 0);
  }, [slots]);

  /* Prvi dan sa slobodnim terminom je podrazumevano izabran. */
  useEffect(() => {
    if (!selectedDay && days.length > 0) setSelectedDay(days[0].key);
  }, [days, selectedDay]);

  /* Widget je poslao dan u nedelji — skoči na prvi sledeći takav datum. */
  useEffect(() => {
    if (!preselectWeekday || days.length === 0) return;
    const isoDowOf = (key: string) => {
      const [y, m, d] = key.split('-').map(Number);
      const js = new Date(y, m - 1, d).getDay();
      return js === 0 ? 7 : js;
    };
    const match = days.find((d) => isoDowOf(d.key) === preselectWeekday.isoDow);
    if (match) {
      setSelectedDay(match.key);
      setStep('slot');
      setSelectedSlot(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [preselectWeekday?.nonce, days]);

  const activeDay = days.find((d) => d.key === selectedDay) ?? null;

  const dayLabel = (key: string) => {
    const [y, m, d] = key.split('-').map(Number);
    const date = new Date(y, m - 1, d);
    const names = sr ? DAY_SHORT_SR : DAY_SHORT_EN;
    const months = sr ? MONTH_SR : MONTH_EN;
    return { dow: names[date.getDay()], day: d, month: months[m - 1] };
  };

  const handlePickSlot = (slotAt: string) => {
    setSelectedSlot(slotAt);
    setStep('details');
    setFormError(null);
    /* Probni termini ne smeju da pošalju InitiateCheckout u pravi Pixel. */
    if (!PREVIEW) onSlotPicked?.(slotAt);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setTriedSubmit(true);
    if (!form.firstName.trim() || !form.lastName.trim() || !form.phone.trim()) return;
    if (PREVIEW) {
      /* Probni prikaz: samo pokazuje potvrdu, bez upisa i bez onBooked. */
      setStep('done');
      return;
    }
    if (!selectedSlot || !bookingSupabase) return;

    setSubmitting(true);
    setFormError(null);

    const { error } = await bookingSupabase.rpc('create_booking', {
      p_slot_at: selectedSlot,
      p_first_name: form.firstName,
      p_last_name: form.lastName,
      p_phone: form.phone,
      p_email: form.email || null,
      p_source: source,
    });

    if (error) {
      const taken = /zauzet|unique/i.test(error.message);
      setFormError(
        taken
          ? sr
            ? 'Neko je upravo zauzeo ovaj termin. Izaberite drugi.'
            : 'That slot was just taken. Please pick another one.'
          : sr
            ? 'Došlo je do greške. Pokušajte ponovo ili nas pozovite.'
            : 'Something went wrong. Please try again or call us.'
      );
      setSubmitting(false);
      if (taken) {
        await loadSlots();
        setStep('slot');
        setSelectedSlot(null);
      }
      return;
    }

    setStep('done');
    setSubmitting(false);
    await onBooked({
      firstName: form.firstName,
      lastName: form.lastName,
      phone: form.phone,
      email: form.email,
      company: form.company.trim(),
      slotAt: selectedSlot,
    });
  };

  /* ── Stanja bez kalendara ─────────────────────────────────────────────── */
  if (loadError) {
    return (
      <div className={`rounded-xl border p-5 text-center ${t.panel}`}>
        <p className={`text-sm mb-1 ${t.panelText}`}>
          {sr ? 'Kalendar trenutno nije dostupan.' : 'The calendar is unavailable right now.'}
        </p>
        <p className={`text-sm ${t.panelMuted}`}>
          {sr ? 'Pozovite nas i dogovaramo termin odmah.' : 'Call us and we will arrange a time.'}
        </p>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-10">
        <div className={`w-7 h-7 border-2 ${c.spinner} border-t-transparent rounded-full animate-spin`} />
      </div>
    );
  }

  if (step === 'done') {
    return (
      <div className="text-center py-6">
        <div className="w-14 h-14 bg-green-600 rounded-full flex items-center justify-center mx-auto mb-3">
          <CheckCircle className="w-8 h-8 text-white" />
        </div>
        <h3 className={`font-sans text-lg font-semibold mb-1.5 ${t.title}`}>
          {sr ? 'Termin je rezervisan!' : 'Your slot is booked!'}
        </h3>
        {selectedSlot && (
          <p className={`${c.bannerTime} font-semibold text-sm mb-1.5`}>
            {(() => {
              const l = dayLabel(belgradeDayKey(selectedSlot));
              return `${l.dow} ${l.day}. ${l.month} · ${belgradeTime(selectedSlot)}`;
            })()}
          </p>
        )}
        <p className={`text-sm ${t.muted}`}>
          {sr ? 'Zovemo vas u zakazano vreme.' : 'We will call you at the scheduled time.'}
        </p>
        {PREVIEW && (
          <p className={`text-xs mt-3 ${t.panelMuted}`}>
            {sr ? 'Probni prikaz: termin nije sačuvan.' : 'Preview: the slot was not saved.'}
          </p>
        )}
      </div>
    );
  }

  /* ── Korak 2: podaci ──────────────────────────────────────────────────── */
  if (step === 'details' && selectedSlot) {
    const l = dayLabel(belgradeDayKey(selectedSlot));
    const inputClass = (invalid: boolean) =>
      `w-full px-3.5 py-3 rounded-lg border text-base focus:outline-none focus:ring-2 ${c.ring} focus:border-transparent transition-all ${t.input} ${
        invalid ? 'border-red-500 focus:ring-red-500' : t.inputBorder
      }`;

    return (
      <form onSubmit={handleSubmit} className="space-y-3">
        <button
          type="button"
          onClick={() => { setStep('slot'); setFormError(null); }}
          className={`inline-flex items-center gap-1.5 text-sm font-medium rounded transition-colors ${t.back} ${t.focus}`}
        >
          <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
          {sr ? 'Promeni termin' : 'Change slot'}
        </button>

        <div className={`flex items-center gap-2.5 px-3.5 py-3 rounded-lg border ${c.banner}`}>
          <Calendar className={`w-4 h-4 ${c.bannerIcon} flex-shrink-0`} />
          <p className={`text-sm font-semibold ${t.strong}`}>
            {l.dow} {l.day}. {l.month}
            <span className={c.bannerTime}> · {belgradeTime(selectedSlot)}</span>
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <input
            type="text"
            name="firstName"
            autoComplete="given-name"
            value={form.firstName}
            onChange={(e) => setForm({ ...form, firstName: e.target.value })}
            placeholder={sr ? 'Ime' : 'First name'}
            aria-label={sr ? 'Ime' : 'First name'}
            className={inputClass(triedSubmit && !form.firstName.trim())}
          />
          <input
            type="text"
            name="lastName"
            autoComplete="family-name"
            value={form.lastName}
            onChange={(e) => setForm({ ...form, lastName: e.target.value })}
            placeholder={sr ? 'Prezime' : 'Last name'}
            aria-label={sr ? 'Prezime' : 'Last name'}
            className={inputClass(triedSubmit && !form.lastName.trim())}
          />
        </div>

        <input
          type="tel"
          name="phone"
          autoComplete="tel"
          inputMode="tel"
          value={form.phone}
          onChange={(e) => setForm({ ...form, phone: e.target.value })}
          placeholder={sr ? 'Broj telefona' : 'Phone number'}
          aria-label={sr ? 'Broj telefona' : 'Phone number'}
          className={inputClass(triedSubmit && !form.phone.trim())}
        />

        <input
          type="email"
          name="email"
          autoComplete="email"
          inputMode="email"
          value={form.email}
          onChange={(e) => setForm({ ...form, email: e.target.value })}
          placeholder={sr ? 'Email (opciono)' : 'Email (optional)'}
          aria-label={sr ? 'Email (opciono)' : 'Email (optional)'}
          className={inputClass(false)}
        />

        {askCompany && (
          <input
            type="text"
            name="company"
            autoComplete="organization"
            value={form.company}
            onChange={(e) => setForm({ ...form, company: e.target.value })}
            placeholder={sr ? 'Naziv firme (opciono)' : 'Company name (optional)'}
            aria-label={sr ? 'Naziv firme (opciono)' : 'Company name (optional)'}
            className={inputClass(false)}
          />
        )}

        {triedSubmit && (!form.firstName.trim() || !form.lastName.trim() || !form.phone.trim()) && (
          <p className={`text-sm ${t.error}`}>
            {sr ? 'Ime, prezime i telefon su obavezni.' : 'First name, last name and phone are required.'}
          </p>
        )}
        {formError && <p className={`text-sm ${t.error}`}>{formError}</p>}

        <button
          type="submit"
          disabled={submitting}
          aria-busy={submitting}
          className={`group w-full ${t.submitShape} text-white font-semibold transition-colors flex items-center justify-center gap-2 touch-manipulation disabled:opacity-70 disabled:cursor-wait ${c.submit} ${t.focus}`}
        >
          {submitting ? (
            <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
          ) : (
            <>
              {sr ? 'Potvrdi termin' : 'Confirm booking'}
              <ArrowRight className="w-4 h-4 transition-transform duration-200 ease-out group-hover:translate-x-0.5" aria-hidden="true" />
            </>
          )}
        </button>

        <p className={`text-center text-xs ${t.legal}`}>
          {sr ? (
            <>Vaši podaci su zaštićeni · <a href="/privacy" className={`underline underline-offset-2 ${t.legalLink}`}>Politika privatnosti</a></>
          ) : (
            <>Your data is protected · <a href="/privacy" className={`underline underline-offset-2 ${t.legalLink}`}>Privacy Policy</a></>
          )}
        </p>
      </form>
    );
  }

  /* ── Korak 1: izbor termina ───────────────────────────────────────────── */
  if (days.length === 0) {
    return (
      <div className={`rounded-xl border p-5 text-center ${t.panel}`}>
        <p className={`text-sm mb-1 ${t.panelText}`}>
          {sr ? 'Trenutno nema slobodnih termina.' : 'No free slots at the moment.'}
        </p>
        <p className={`text-sm ${t.panelMuted}`}>
          {sr ? 'Pozovite nas i naći ćemo vreme.' : 'Call us and we will find a time.'}
        </p>
      </div>
    );
  }

  return (
    <div>
      {PREVIEW && (
        <p className={`mb-3 text-xs ${t.panelMuted}`}>
          {sr ? 'Probni termini, vidljivi samo lokalno.' : 'Sample slots, visible only locally.'}
        </p>
      )}
      {/* Dani: horizontalni scroll na telefonu */}
      <div
        ref={daysRowRef}
        onScroll={onDaysScroll}
        className="flex gap-2 overflow-x-auto pb-2 -mx-1 px-1 snap-x"
        /* Desna ivica blago bledi: jasno je da ima još dana za prevlačenje. */
        style={{
          scrollbarWidth: 'none',
          maskImage: days.length > 4 && !daysAtEnd ? 'linear-gradient(to right, #000 calc(100% - 40px), transparent)' : undefined,
          WebkitMaskImage: days.length > 4 && !daysAtEnd ? 'linear-gradient(to right, #000 calc(100% - 40px), transparent)' : undefined,
        } as React.CSSProperties}
      >
        {days.map((d) => {
          const l = dayLabel(d.key);
          const active = d.key === selectedDay;
          return (
            <button
              key={d.key}
              type="button"
              onClick={() => setSelectedDay(d.key)}
              aria-pressed={active}
              className={`snap-start flex-shrink-0 ${t.dayShape} border text-center transition-colors touch-manipulation ${t.focus} ${
                active
                  ? c.dayActive
                  : `${t.dayIdle} ${c.dayHover}`
              }`}
            >
              <span className={`block ${t.dayCaption} font-bold uppercase tracking-wide leading-none mb-1`}>
                {l.dow}
              </span>
              <span className="block text-lg font-bold leading-none tabular-nums">{l.day}</span>
              <span className={`block ${t.dayCaption} leading-none mt-1 opacity-80`}>{l.month}</span>
            </button>
          );
        })}
      </div>

      {/* Termini */}
      <div className="mt-3.5">
        <p className={`flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider mb-2 ${t.label}`}>
          <Clock className="w-3.5 h-3.5" />
          {sr ? 'Izaberite vreme' : 'Pick a time'}
        </p>
        <div className="grid grid-cols-4 sm:grid-cols-5 gap-1.5 sm:gap-2 md:max-h-[210px] md:overflow-y-auto md:pr-0.5">
          {activeDay?.slots.map((s) => (
            <button
              key={s.slot_at}
              type="button"
              disabled={!s.is_free}
              onClick={() => handlePickSlot(s.slot_at)}
              className={`${t.slotShape} border font-semibold tabular-nums transition-colors touch-manipulation ${t.focus} ${
                s.is_free
                  ? `${t.slotIdle} ${c.slotHover}`
                  : `${t.slotTaken} line-through cursor-not-allowed`
              }`}
            >
              {belgradeTime(s.slot_at)}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
