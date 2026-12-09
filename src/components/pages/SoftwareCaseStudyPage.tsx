/* Stranica softverskog projekta (/softver/:slug), u istom svetu kao
   /izrada-sajta-detalji: belo, slate i indigo, ista slova, dugmad i pokret.
   Redosled priče: šta rešava i za koga, naslovni snimak, brojevi, polazna
   tačka, šta smo napravili, ekrani sa objašnjenjem, kako smo to rešili,
   drugi projekti i poziv. Sav sadržaj je u data/softwareProjects.ts. */
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Check } from 'lucide-react';
import { useLanguage } from '../../hooks/useLanguage';
import { SEOHelmet } from '../seo/SEOHelmet';
import { getSoftwareProject, softwareProjects, type SoftwareProject, type SoftwareShot } from '../../data/softwareProjects';
import { trackCTAClick } from '../../utils/analytics';
import { ARROW, BOOKING_HREF, BTN, CONTAINER, FOCUS, SECTION, TYPE, useScrollReveal, vars } from '../funnel/ui';
import { Words } from '../funnel/Words';
import { FunnelCta, FunnelFooter, FunnelHeader } from '../funnel/FunnelChrome';

type Lang = 'sr' | 'en';

/* Okvir prozora aplikacije: traka sa tačkama i nazivom, pa snimak. flat: bez
   senke, kada je senka poseban sloj (maska otvaranja bi je inače odsekla).
   zoom: na telefonu ceo ekran od 1600px bio bi sitan, pa se prikazuje gornji
   levi deo snimka, krupnije; od md naviše vidi se ceo. */
const WINDOW_SHADOW = 'shadow-[0_1px_2px_rgba(15,23,42,0.04),0_32px_64px_-28px_rgba(15,23,42,0.35)]';

function AppWindow({ shot, name, lang, eager = false, flat = false, zoom = false }: { shot: SoftwareShot; name: string; lang: Lang; eager?: boolean; flat?: boolean; zoom?: boolean }) {
  return (
    <div className={`rounded-2xl border border-slate-200 bg-white overflow-hidden ${flat ? '' : WINDOW_SHADOW}`}>
      <div className="flex items-center gap-3 px-4 h-10 border-b border-slate-200 bg-slate-50" aria-hidden="true">
        <span className="flex gap-1.5 flex-shrink-0">
          <span className="w-2.5 h-2.5 rounded-full bg-slate-300/70" />
          <span className="w-2.5 h-2.5 rounded-full bg-slate-300/70" />
          <span className="w-2.5 h-2.5 rounded-full bg-slate-300/70" />
        </span>
        <span className="flex-1 min-w-0 truncate text-center text-xs font-medium text-slate-500">{name}</span>
        <span className="w-[42px] flex-shrink-0" />
      </div>
      <div className={`fx-shot bg-slate-100 ${zoom ? 'aspect-[4/3] md:aspect-auto' : ''}`}>
        <img
          src={shot.src}
          width={shot.width}
          height={shot.height}
          alt={shot.alt[lang]}
          className={`block w-full ${zoom ? 'h-full md:h-auto object-cover object-left-top' : 'h-auto'}`}
          loading={eager ? 'eager' : 'lazy'}
          {...(eager ? ({ fetchpriority: 'high' } as React.ImgHTMLAttributes<HTMLImageElement>) : {})}
        />
      </div>
    </div>
  );
}

/* Naslov sekcije levo, sadržaj desno: ista mreža za sve tekstualne delove. */
const ROW = 'grid grid-cols-1 lg:grid-cols-12 gap-y-6 lg:gap-x-16';

function NotFound({ sr }: { sr: boolean }) {
  return (
    <section className="pt-36 pb-28">
      <div className={`${CONTAINER} max-w-2xl text-center`}>
        <h1 className={TYPE.h2}>{sr ? 'Projekat nije pronađen' : 'Project not found'}</h1>
        <p className={`${TYPE.lead} text-slate-600 mt-4`}>
          {sr ? 'Možda je adresa promenjena. Svi projekti su na glavnoj strani.' : 'The address may have changed. All projects are on the main page.'}
        </p>
        <Link to="/izrada-sajta-detalji#softver" className={`${BTN.primary} mt-8`}>
          {sr ? 'Pogledajte sve projekte' : 'See all projects'}
          <ArrowRight className={ARROW} aria-hidden="true" />
        </Link>
      </div>
    </section>
  );
}

export function SoftwareCaseStudyPage() {
  const { slug } = useParams();
  const { language } = useLanguage();
  const lang: Lang = language === 'en' ? 'en' : 'sr';
  const sr = lang === 'sr';
  const project: SoftwareProject | undefined = slug ? getSoftwareProject(slug) : undefined;

  useScrollReveal([slug, language]);

  /* Ostali projekti kreću od sledećeg u nizu (Atina, Marže, SKOR, pa
     ponovo Atina), da svaka stranica vodi dalje, a ne uvek na prvi. */
  const index = softwareProjects.findIndex((p) => p.slug === slug);
  const others = [...softwareProjects.slice(index + 1), ...softwareProjects.slice(0, Math.max(index, 0))];

  return (
    <div className="fx-page min-h-screen bg-white text-slate-900 overflow-x-clip relative selection:bg-indigo-100 selection:text-indigo-900">
      {project && (
        <SEOHelmet
          title={`${project.name}: ${project.industry[lang].toLowerCase()} | ${sr ? 'Softver po meri' : 'Custom software'} | AiSajt`}
          description={`${project.headline[lang]} ${project.lead[lang]}`}
          keywords={`${project.name}, ${sr ? 'softver po meri' : 'custom software'}, ${project.industry[lang].toLowerCase()}`}
          canonicalUrl={`https://aisajt.com/softver/${project.slug}`}
        />
      )}

      <FunnelHeader bookTo={BOOKING_HREF} homeTo="/izrada-sajta-detalji" />

      <main id="main-content">
        {!project ? (
          <NotFound sr={sr} />
        ) : (
          <>
            {/* Uvod: šta softver rešava, za koga, pa naslovni snimak */}
            <section className="pt-24 pb-14 md:pt-32 md:pb-20">
              <div className={CONTAINER}>
                <Link
                  to="/izrada-sajta-detalji#softver"
                  className={`fx-hero fx-hero--fade group inline-flex items-center gap-2 min-h-[44px] rounded text-sm font-medium text-slate-500 transition-colors hover:text-slate-900 ${FOCUS}`}
                >
                  <ArrowLeft className="w-4 h-4 transition-transform duration-200 ease-out group-hover:-translate-x-0.5" aria-hidden="true" />
                  {sr ? 'Svi projekti' : 'All projects'}
                </Link>
                <h1 className={`${TYPE.display} fx-hero--words mt-4 md:mt-6 max-w-4xl`}>
                  <Words text={project.headline[lang]} />
                </h1>
                <p
                  className={`${TYPE.lead} fx-hero fx-hero--rise text-slate-600 mt-5 md:mt-6 max-w-3xl`}
                  style={vars({ '--fx-delay': '260ms' })}
                >
                  {project.lead[lang]}
                </p>

                <dl
                  className="fx-hero fx-hero--rise mt-10 md:mt-12 grid grid-cols-2 lg:grid-cols-4 gap-x-8 gap-y-6 border-t border-slate-200 pt-6"
                  style={vars({ '--fx-delay': '380ms' })}
                >
                  {[
                    { term: sr ? 'Projekat' : 'Project', value: project.name },
                    { term: sr ? 'Za koga' : 'For', value: project.client[lang] },
                    { term: sr ? 'Vreme izrade' : 'Timeline', value: project.timeline[lang] },
                    { term: 'Status', value: project.status[lang] },
                  ].map((fact) => (
                    <div key={fact.term}>
                      <dt className="text-sm text-slate-500">{fact.term}</dt>
                      <dd className="mt-1 text-base font-medium leading-snug text-slate-900 text-pretty">{fact.value}</dd>
                    </div>
                  ))}
                </dl>
              </div>

              <figure className={`${CONTAINER} mt-12 md:mt-16`}>
                <div className="relative">
                  <div
                    aria-hidden="true"
                    className={`fx-hero fx-hero--fade absolute inset-0 rounded-2xl ${WINDOW_SHADOW}`}
                    style={vars({ '--fx-delay': '760ms' })}
                  />
                  <div
                    className="fx-hero fx-hero--open relative"
                    style={vars({ '--fx-delay': '420ms' })}
                  >
                    <AppWindow shot={project.cover} name={project.name} lang={lang} eager flat zoom />
                  </div>
                </div>
                <figcaption
                  className="fx-hero fx-hero--fade mt-4 text-sm leading-relaxed text-slate-500 max-w-3xl"
                  style={vars({ '--fx-delay': '900ms' })}
                >
                  <span className="font-semibold text-slate-700">{project.cover.title[lang]}.</span> {project.cover.caption[lang]}
                </figcaption>
              </figure>
            </section>

            {/* Brojevi iz projekta, tačno kako su izmereni */}
            <section className="border-y border-slate-200 bg-slate-50">
              <div className={`${CONTAINER} py-12 md:py-20`}>
                <dl className="grid grid-cols-2 lg:grid-cols-4 gap-x-8 gap-y-10">
                  {project.stats.map((stat, i) => (
                    <div key={stat.label.sr} data-reveal="rise" style={vars({ '--i': i })} className="flex flex-col-reverse justify-end">
                      <dt className="mt-3 text-sm md:text-base leading-snug text-slate-500 max-w-[28ch]">{stat.label[lang]}</dt>
                      <dd className="font-sans text-[2rem] md:text-4xl xl:text-[2.75rem] font-bold leading-[1.05] tracking-[-0.03em] tabular-nums text-slate-900">
                        {stat.value[lang]}
                      </dd>
                    </div>
                  ))}
                </dl>
              </div>
            </section>

            {/* Polazna tačka i šta smo napravili */}
            <section className={SECTION}>
              <div className={CONTAINER}>
                <div className={ROW}>
                  <h2 data-reveal="words" className={`${TYPE.h2} text-slate-900 lg:col-span-5`}>
                    <Words text={sr ? 'Polazna tačka' : 'Where it started'} />
                  </h2>
                  <div className="lg:col-span-7 space-y-5">
                    {project.problem[lang].map((paragraph, i) => (
                      <p key={i} data-reveal="rise" style={vars({ '--d': `${160 + i * 100}ms` })} className="text-lg md:text-xl leading-relaxed text-slate-600 text-pretty max-w-[62ch]">
                        {paragraph}
                      </p>
                    ))}
                  </div>
                </div>

                <div className={`${ROW} mt-16 md:mt-20 pt-16 md:pt-20 border-t border-slate-200`}>
                  <h2 data-reveal="words" className={`${TYPE.h2} text-slate-900 lg:col-span-5`}>
                    <Words text={sr ? 'Šta smo napravili' : 'What we built'} />
                  </h2>
                  <ul className="lg:col-span-7 space-y-4">
                    {project.built[lang].map((item, i) => (
                      <li key={item} data-reveal="rise" style={vars({ '--d': `${120 + i * 60}ms` })} className="flex items-start gap-3">
                        <span className="mt-1 flex-shrink-0 w-5 h-5 rounded-full bg-indigo-50 text-indigo-700 flex items-center justify-center">
                          <Check className="w-3.5 h-3.5" strokeWidth={2.5} aria-hidden="true" />
                        </span>
                        <span className="text-base md:text-lg leading-relaxed text-slate-700 text-pretty">{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </section>

            {/* Ekrani: slika pa objašnjenje; širok i nizak snimak ide preko cele širine */}
            {project.screens.length > 0 && (
              <section className={`${SECTION} bg-slate-50 border-y border-slate-200`}>
                <div className={CONTAINER}>
                  <h2 data-reveal="words" className={`${TYPE.h2} text-slate-900`}>
                    <Words text={sr ? 'Ekrani iz aplikacije' : 'Screens from the app'} />
                  </h2>
                  <div className="mt-12 md:mt-16 space-y-20 lg:space-y-28">
                    {project.screens.map((shot, i) => {
                      const wide = shot.width / shot.height > 3;
                      /* Isečak (kartica, deo ekrana) ne sme da se razvuče preko
                         svoje prirodne širine, pa dobija uži stub. */
                      const small = shot.width < 900;
                      const flip = i % 2 === 1;
                      const text = (
                        <>
                          <h3 className="font-sans text-xl md:text-2xl font-semibold leading-snug tracking-[-0.01em] text-slate-900">{shot.title[lang]}</h3>
                          <p className="mt-3 text-base md:text-lg leading-relaxed text-slate-600 text-pretty max-w-[56ch]">{shot.caption[lang]}</p>
                        </>
                      );
                      if (wide) {
                        return (
                          <figure key={shot.src}>
                            <div data-reveal="window" style={vars({ '--dx': '0px' })}>
                              <AppWindow shot={shot} name={project.name} lang={lang} />
                            </div>
                            <figcaption data-reveal="rise" style={vars({ '--d': '200ms' })} className={`${ROW} mt-8`}>
                              <div className="lg:col-span-5">{text}</div>
                            </figcaption>
                          </figure>
                        );
                      }
                      return (
                        <figure key={shot.src} className="grid grid-cols-1 lg:grid-cols-12 gap-y-8 lg:gap-x-14 items-center">
                          <div data-reveal="window" style={vars({ '--dx': '0px' })} className={`${small ? 'lg:col-span-6' : 'lg:col-span-8'} ${flip ? 'lg:order-2' : ''}`}>
                            <div style={small ? { maxWidth: shot.width + 2 } : undefined}>
                              <AppWindow shot={shot} name={project.name} lang={lang} zoom={!small} />
                            </div>
                          </div>
                          <figcaption data-reveal="rise" style={vars({ '--d': '200ms', '--dl': '200ms' })} className={`${small ? 'lg:col-span-6' : 'lg:col-span-4'} ${flip ? 'lg:order-1' : ''}`}>
                            {text}
                          </figcaption>
                        </figure>
                      );
                    })}
                  </div>
                </div>
              </section>
            )}

            {/* Kako smo to rešili: priče iz izrade, pa tehnologije */}
            <section className={SECTION}>
              <div className={CONTAINER}>
                <h2 data-reveal="words" className={`${TYPE.h2} text-slate-900`}>
                  <Words text={sr ? 'Kako smo to rešili' : 'How we solved it'} />
                </h2>
                <div className="mt-10 md:mt-14 border-t border-slate-200">
                  {project.stories.map((story) => (
                    <div key={story.title.sr} data-reveal="rise" className={`${ROW} py-8 md:py-10 border-b border-slate-200`}>
                      <h3 className="lg:col-span-5 font-sans text-xl md:text-2xl font-semibold leading-snug tracking-[-0.01em] text-slate-900 text-balance">
                        {story.title[lang]}
                      </h3>
                      <p className="lg:col-span-7 text-base md:text-lg leading-relaxed text-slate-600 text-pretty max-w-[62ch]">
                        {story.text[lang]}
                      </p>
                    </div>
                  ))}
                  <div data-reveal="rise" className={`${ROW} py-8 md:py-10`}>
                    <h3 className="lg:col-span-5 font-sans text-xl md:text-2xl font-semibold leading-snug tracking-[-0.01em] text-slate-900">
                      {sr ? 'Tehnologije' : 'Technology'}
                    </h3>
                    <ul className="lg:col-span-7 flex flex-wrap gap-2">
                      {project.tech.map((item) => (
                        <li key={item} className="px-3 py-1.5 rounded-md border border-slate-200 bg-white text-sm font-medium text-slate-700">
                          {item}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            </section>

            {/* Ostali softverski projekti */}
            <section className={`${SECTION} bg-slate-50 border-t border-slate-200`}>
              <div className={CONTAINER}>
                <h2 data-reveal="words" className={`${TYPE.h2} text-slate-900`}>
                  <Words text={sr ? 'Još softverskih projekata' : 'More software projects'} />
                </h2>
                <div className="mt-10 md:mt-14 grid grid-cols-1 md:grid-cols-2 gap-6 lg:gap-8">
                  {others.map((other, i) => (
                    /* Otkrivanje je na omotaču, da ne pregazi prelaz senke na hover. */
                    <div key={other.slug} data-reveal="card" style={vars({ '--i': i })}>
                      <Link
                        to={`/softver/${other.slug}`}
                        onClick={() => trackCTAClick(`Softver: ${other.name}`, `softver_${project.slug}_ostali`, language)}
                        className={`group flex flex-col h-full rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-[border-color,box-shadow] duration-300 ease-out hover:border-slate-300 hover:shadow-[0_18px_40px_-16px_rgba(15,23,42,0.22)] ${FOCUS}`}
                      >
                        <div className="fx-shot aspect-[4/3] sm:aspect-[16/9] overflow-hidden bg-slate-100 border-b border-slate-200">
                          <img
                            src={other.cover.src}
                            width={other.cover.width}
                            height={other.cover.height}
                            alt={other.cover.alt[lang]}
                            className="w-full h-full object-cover object-left-top"
                            loading="lazy"
                          />
                        </div>
                        <div className="flex flex-col flex-1 p-6 md:p-8">
                          <h3 className="font-sans text-2xl font-bold leading-tight tracking-[-0.02em] text-slate-900">{other.name}</h3>
                          <p className={`${TYPE.small} mt-1`}>{other.client[lang]}</p>
                          <p className={`${TYPE.body} mt-4 text-slate-700`}>{other.headline[lang]}</p>
                          <span className="mt-auto pt-6 inline-flex items-center gap-2 text-sm font-semibold text-slate-900 transition-colors duration-200 group-hover:text-indigo-700">
                            {sr ? 'Pogledajte projekat' : 'View the project'}
                            <ArrowRight className={ARROW} aria-hidden="true" />
                          </span>
                        </div>
                      </Link>
                    </div>
                  ))}
                </div>
              </div>
            </section>

            <FunnelCta target={{ bookTo: BOOKING_HREF }} phonePlacement={`softver_${project.slug}_cta`} />
          </>
        )}
      </main>

      <FunnelFooter />
    </div>
  );
}
