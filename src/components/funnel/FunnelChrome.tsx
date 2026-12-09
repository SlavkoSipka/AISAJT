/* Zaglavlje, telefon, završni poziv i futer funnel stranica. Isti su na
   /izrada-sajta-detalji i na stranicama projekata /softver/:slug; razlika je
   samo u tome kuda vodi "Zakažite": na glavnoj strani skrol do kalendara
   (onBook), na ostalima link na kalendar glavne strane (bookTo), gde su
   i Meta Pixel i HubSpot. */
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Phone } from 'lucide-react';
import { useLanguage } from '../../hooks/useLanguage';
import { trackPhoneClick } from '../../utils/analytics';
import { NAP } from '../../lib/site-config';
import { ARROW, BTN, CONTAINER, FOCUS, SECTION, TYPE, vars } from './ui';
import { Words } from './Words';

type BookTarget = { onBook: () => void; bookTo?: never } | { bookTo: string; onBook?: never };

function BookAction({ target, className, children }: { target: BookTarget; className: string; children: ReactNode }) {
  if (target.bookTo) {
    return (
      <Link to={target.bookTo} className={className}>
        {children}
      </Link>
    );
  }
  return (
    <button type="button" onClick={target.onBook} className={className}>
      {children}
    </button>
  );
}

/* Telefon kao sekundarno dugme, isti zapis svuda. Na telefonu je cela
   širina, da se lako pogodi palcem. */
export function PhoneLink({ placement, tone = 'light' }: { placement: string; tone?: 'light' | 'dark' }) {
  const { language } = useLanguage();
  const sr = language === 'sr';
  return (
    <a
      href={`tel:${NAP.phone.tel}`}
      /* trackPhoneClick već šalje Meta `Contact` (uz GA4). */
      onClick={() => trackPhoneClick(NAP.phone.tel, placement, language)}
      className={`${tone === 'light' ? BTN.secondary : BTN.inverseGhost} w-full sm:w-auto`}
    >
      <Phone className={`w-4 h-4 flex-shrink-0 ${tone === 'light' ? 'text-indigo-600' : 'text-indigo-300'}`} aria-hidden="true" />
      <span className="tabular-nums">{sr ? `Pozovite ${NAP.phone.local}` : `Call ${NAP.phone.display}`}</span>
    </a>
  );
}

/* Zaglavlje: logo i jedna jasna akcija */
export function FunnelHeader(target: BookTarget) {
  const { language } = useLanguage();
  const sr = language === 'sr';
  return (
    <header className="fixed top-0 inset-x-0 z-50 bg-white/95 border-b border-slate-200/80">
      <div className={`${CONTAINER} h-16 md:h-[72px] flex items-center justify-between`}>
        <Link to="/" aria-label={sr ? 'AiSajt, početna stranica' : 'AiSajt, home page'} className={`-ml-5 sm:-ml-6 md:-ml-7 py-0.5 rounded ${FOCUS}`}>
          <img src="/images/providna2.png" width={1024} height={336} alt="AiSajt" className="h-10 md:h-12 w-auto" />
        </Link>
        <nav className="flex items-center gap-6">
          <Link to="/" className={`hidden md:inline-flex items-center h-11 px-1 text-sm font-medium text-slate-600 hover:text-slate-900 transition-colors rounded ${FOCUS}`}>
            {sr ? 'Početna' : 'Home'}
          </Link>
          <BookAction target={target} className={`${BTN.primarySm} h-11 md:h-10`}>
            {sr ? 'Zakažite poziv' : 'Book a call'}
            <ArrowRight className={`${ARROW} hidden sm:block`} aria-hidden="true" />
          </BookAction>
        </nav>
      </div>
    </header>
  );
}

/* Završni poziv na akciju, na tamnoj podlozi */
export function FunnelCta({ target, phonePlacement }: { target: BookTarget; phonePlacement: string }) {
  const { language } = useLanguage();
  const sr = language === 'sr';
  return (
    <section id="cta-final" className={`${SECTION} bg-slate-900`}>
      <div className={`${CONTAINER} grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-center`}>
        <div className="lg:col-span-7">
          <h2 data-reveal="words" className={`${TYPE.h2} text-white`}>
            <Words text={sr ? 'Recite nam kako vaša firma radi danas' : 'Tell us how your business runs today'} />
          </h2>
          <p data-reveal="rise" style={vars({ '--d': '220ms' })} className={`${TYPE.lead} text-slate-300 mt-3 md:mt-5 max-w-[56ch]`}>
            {sr
              ? 'Na besplatnom pozivu vidimo šta ima smisla digitalizovati i kako bi izgledao vaš softver.'
              : 'On a free call we see what makes sense to digitize and what your software could look like.'}
          </p>
          <div data-reveal="rise" style={vars({ '--d': '360ms' })} className="mt-8 md:mt-10 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <BookAction target={target} className={`${BTN.inverse} w-full sm:w-auto`}>
              {sr ? 'Zakažite besplatan poziv' : 'Book a free call'}
              <ArrowRight className={ARROW} aria-hidden="true" />
            </BookAction>
            <PhoneLink placement={phonePlacement} tone="dark" />
          </div>
        </div>
        <div className="lg:col-span-5">
          <div data-reveal="open" style={vars({ '--d': '200ms' })} className="rounded-2xl overflow-hidden border border-white/10">
            <img
              src="/images/filmska.webp" width={900} height={600}
              alt={sr ? 'AiSajt tim radi u kancelariji' : 'The AiSajt team at work in the office'}
              className="w-full h-auto aspect-[3/2] object-cover" loading="lazy" />
          </div>
        </div>
      </div>
    </section>
  );
}

const footerLink = `inline-flex items-center min-h-[44px] rounded underline-offset-4 hover:text-slate-900 hover:underline transition-colors ${FOCUS}`;

export function FunnelFooter() {
  const { language } = useLanguage();
  const sr = language === 'sr';
  return (
    <footer className="border-t border-slate-200 bg-white py-10 md:py-12">
      <div className={`${CONTAINER} flex flex-col md:flex-row md:items-start md:justify-between gap-6 md:gap-8`}>
        <div className="max-w-xl">
          <img src="/images/providna2.png" width={1024} height={336} alt="AiSajt" className="h-10 w-auto -ml-6" loading="lazy" />
          <p className={`${TYPE.small} mt-3 md:mt-4`}>
            {sr
              ? 'Prikazani projekti su stvarni radovi za naše klijente. Rezultati zavise od projekta, vaših ciljeva i saradnje. Nismo povezani ni sa jednom trećom stranom navedenom na sajtu.'
              : 'Projects shown are real work for our clients. Results depend on the project, your goals and our collaboration. We are not affiliated with any third parties mentioned on this site.'}
          </p>
        </div>
        <p className="text-sm text-slate-500 flex flex-wrap items-center gap-x-2 gap-y-1">
          <span>© {new Date().getFullYear()} AiSajt</span>
          <span aria-hidden="true">·</span>
          <a href="/privacy" className={footerLink}>{sr ? 'Privatnost' : 'Privacy'}</a>
          <span aria-hidden="true">·</span>
          <a href="/terms" className={footerLink}>{sr ? 'Uslovi' : 'Terms'}</a>
          <span aria-hidden="true">·</span>
          <a href="/terms#disclaimer" className={footerLink}>{sr ? 'Izjava' : 'Disclaimer'}</a>
        </p>
      </div>
    </footer>
  );
}
