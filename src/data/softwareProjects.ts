/* Softverski projekti: istaknuti prozori na /izrada-sajta-detalji i stranice
   /softver/:slug. Izvor su case study fajlovi iz razvoja svakog projekta.

   Pravila (iz README-a za case studies):
   - Ništa iz odeljka "Ne objavljivati": cene projekata, promet klijenta,
     nazivi dobavljača i brendova, PIN-ovi, imena agencija iz pilota.
   - Ime prodavnice za Marže nije odobreno: u tekstu je samo opis, a na
     snimku su zamućeni ime radnje, dobavljači, artikli i nabavne cene.
     Ime Poslastičarnice Atina vlasnik sajta je odobrio 08.12.2026.
   - Nema izmišljenih citata ni rezultata; brojevi su tačno kao u izvoru.
   - Bez crte kao interpunkcije i bez uzvičnika. */

export type Localized<T = string> = { sr: T; en: T };

export interface SoftwareShot {
  src: string;
  width: number;
  height: number;
  alt: Localized;
  /** Naslov i objašnjenje ekrana, za red "slika pa tekst" na stranici projekta. */
  title: Localized;
  caption: Localized;
}

export interface SoftwareStat {
  value: Localized;
  label: Localized;
}

export interface SoftwareStory {
  title: Localized;
  text: Localized;
}

export interface SoftwareProject {
  slug: string;
  /** Naziv aplikacije ili proizvoda. */
  name: string;
  /** client: rađeno za klijenta; product: naš sopstveni proizvod. */
  kind: 'client' | 'product';
  /** Za koga je softver. */
  client: Localized;
  industry: Localized;
  /** Jedna rečenica: šta softver rešava. */
  headline: Localized;
  lead: Localized;
  /** Iskreno stanje projekta. */
  status: Localized;
  timeline: Localized;
  /** Tri glavne funkcije za istaknuti prozor. */
  features: Localized<string[]>;
  /** Četiri broja; prozor na strani prikazuje prva dva. */
  stats: SoftwareStat[];
  problem: Localized<string[]>;
  built: Localized<string[]>;
  stories: SoftwareStory[];
  tech: string[];
  /** Glavni snimak u prozoru. */
  cover: SoftwareShot;
  /** Manji snimak preko ugla prozora; dok ga nema, prozor stoji sam. */
  detail?: SoftwareShot;
  /** Dodatni ekrani za stranicu projekta, redom (naslovni snimak nije tu). */
  screens: SoftwareShot[];
}

const IMG = '/images/softver';

/* ─── Atina ───────────────────────────────────────────────────────────── */

const atinaHome: SoftwareShot = {
  src: `${IMG}/atina/pocetna.webp`,
  width: 1600,
  height: 862,
  alt: {
    sr: 'Početni ekran aplikacije Atina sa prečicama za prodavnicu, upravu i radionicu',
    en: 'Atina home screen with shortcuts for the shop, management and the workshop',
  },
  title: { sr: 'Početni ekran po ulogama', en: 'A home screen for every role' },
  caption: {
    sr: 'Svaka uloga ima svoju boju, istu kao u starom programu, jer je radnici već znaju.',
    en: 'Every role has its own colour, the same as in the old program, because staff already know it.',
  },
};

const atinaTime: SoftwareShot = {
  src: `${IMG}/atina/vreme.webp`,
  width: 724,
  height: 650,
  alt: {
    sr: 'Izbor sata i minuta isporuke sa krupnim dugmadima',
    en: 'Picking the delivery hour and minute with large buttons',
  },
  title: { sr: 'Vreme isporuke na dodir', en: 'Delivery time at a touch' },
  caption: {
    sr: 'Umesto Windows izbora datuma, sopstveni kalendar: dan, sat i minuti na svakih 5, sve krupno.',
    en: 'Instead of the Windows date picker, a custom calendar: day, hour and minutes in steps of 5, all large.',
  },
};

const atinaStock: SoftwareShot = {
  src: `${IMG}/atina/stanje.webp`,
  width: 1520,
  height: 310,
  alt: {
    sr: 'Stanje maloprodaje u aplikaciji Atina: na stanju, danas stiglo i šta stiže',
    en: 'Shop stock in the Atina app: in stock, arrived today and incoming',
  },
  title: { sr: 'Stanje svake prodavnice', en: 'Stock for every shop' },
  caption: {
    sr: 'Šta je na stanju, šta je danas stiglo i šta je najavljeno, za svaku radnju posebno.',
    en: 'What is in stock, what arrived today and what is on the way, for each shop separately.',
  },
};

const atinaCalendar: SoftwareShot = {
  src: `${IMG}/atina/kalendar.webp`,
  width: 1600,
  height: 863,
  alt: {
    sr: 'Izbor dana, sata i minuta isporuke u aplikaciji Atina',
    en: 'Choosing the delivery day, hour and minute in the Atina app',
  },
  title: atinaTime.title,
  caption: atinaTime.caption,
};

/* ─── Marže ───────────────────────────────────────────────────────────── */

const marzeApprove: SoftwareShot = {
  src: `${IMG}/marze/odobrenje.webp`,
  width: 1600,
  height: 862,
  alt: {
    sr: 'Ekran Za odobrenje u aplikaciji Marže sa predlozima novih cena',
    en: 'The approval screen in the Marže app with suggested new prices',
  },
  title: { sr: 'Predlog nove cene', en: 'A suggested new price' },
  caption: {
    sr: 'Stara i nova cena, zarada po komadu, marža pre i posle i jedno dugme. Imena i nabavne cene na snimku su zamućeni.',
    en: 'Old and new price, profit per item, margin before and after, and one button. Names and purchase prices are blurred.',
  },
};

/* Isečak jedne kartice sa istog snimka, iz izvornika, sa istim zamućenjem. */
const marzeCard: SoftwareShot = {
  src: `${IMG}/marze/predlog.webp`,
  width: 604,
  height: 489,
  alt: {
    sr: 'Kartica predloga u aplikaciji Marže: sada 40 RSD, predlog 49 RSD, marža i dugme Sačuvaj 49 RSD',
    en: 'A suggestion card in the Marže app: now 40 RSD, suggested 49 RSD, margin and a Save 49 RSD button',
  },
  title: { sr: 'Jedan predlog izbliza', en: 'One suggestion up close' },
  caption: {
    sr: 'Dugme piše šta radi („Sačuvaj 49 RSD“, a ne OK). Vlasnica može da upiše i drugu cenu ili da ostavi staru. Naziv artikla i nabavna cena su zamućeni.',
    en: 'The button says what it does ("Save 49 RSD", not OK). The owner can also type another price or keep the old one. The item name and purchase price are blurred.',
  },
};

/* ─── SKOR ────────────────────────────────────────────────────────────── */

const skorOverview: SoftwareShot = {
  src: `${IMG}/skor/pregled.webp`,
  width: 1600,
  height: 864,
  alt: {
    sr: 'SKOR pregled agencije: fakture koje čekaju prihvatanje i spremnost klijenata za rok',
    en: 'SKOR agency overview: invoices waiting for approval and client readiness for the deadline',
  },
  title: { sr: 'Pregled agencije', en: 'Agency overview' },
  caption: {
    sr: 'Koliko faktura čeka, koliki PDV visi i koji klijent nije spreman za rok. Firme na snimku su izmišljene.',
    en: 'How many invoices are waiting, how much VAT is pending and which client is not ready. The companies shown are fictional.',
  },
};

const skorTry: SoftwareShot = {
  src: `${IMG}/skor/probajte.webp`,
  width: 394,
  height: 376,
  alt: {
    sr: 'Kartica Probajte sami: prihvatanje faktura za izmišljene firme',
    en: 'The Try it yourself card: approving invoices for fictional companies',
  },
  title: { sr: 'Probajte sami', en: 'Try it yourself' },
  caption: {
    sr: 'Agencija klikne Prihvati i vidi kako se pregled menja, bez naloga.',
    en: 'The firm clicks Approve and sees the overview change, with no account.',
  },
};

const skorSite: SoftwareShot = {
  src: `${IMG}/skor/sajt.webp`,
  width: 1600,
  height: 864,
  alt: {
    sr: 'Sajt proizvoda SKOR sa uvodom koji se proba bez naloga',
    en: 'The SKOR product site with a walkthrough that needs no account',
  },
  title: { sr: 'Sajt proizvoda', en: 'Product site' },
  caption: {
    sr: 'Uvod traje dva minuta i ne traži nalog: agencija odmah vidi kako izgleda njen pregled.',
    en: 'The walkthrough takes two minutes and needs no account: a firm sees its overview right away.',
  },
};

export const softwareProjects: SoftwareProject[] = [
  {
    slug: 'atina',
    name: 'Atina',
    kind: 'client',
    client: {
      sr: 'Poslastičarnica Atina, radionica i dve prodavnice',
      en: 'Atina pastry shop, a workshop and two shops',
    },
    industry: { sr: 'Proizvodnja hrane i maloprodaja', en: 'Food production and retail' },
    headline: {
      sr: 'Program iz 2012. zamenjen aplikacijom koja radi i kad nestane interneta.',
      en: 'A 2012 ordering program replaced by an app that keeps working offline.',
    },
    lead: {
      sr: 'Radionica i dve prodavnice naručuju, proizvode i prate stanje kroz jednu aplikaciju. Sva pravila starog programa su prepisana iz njegovog koda.',
      en: 'The workshop and two shops order, produce and track stock in one app. Every rule of the old program was taken from its code.',
    },
    status: {
      sr: 'Objavljena, dorađena za sve četiri uloge u radnji',
      en: 'Live, refined for all four roles in the shop',
    },
    timeline: { sr: 'Septembar do novembar 2026.', en: 'September to November 2026' },
    features: {
      sr: [
        'Prodavnica naruči iz radionice u nekoliko klikova, najčešći proizvodi su prvi',
        'Radionica uživo vidi šta treba da napravi, uz zvuk kad stigne porudžbina',
        'Radi bez interneta, i na starim računarima sa Windows 7',
      ],
      en: [
        'Shops order from the workshop in a few clicks, most ordered items first',
        'The workshop sees live what to make, with a sound for every new order',
        'Works offline, even on old Windows 7 computers',
      ],
    },
    stats: [
      {
        value: { sr: '16', en: '16' },
        label: { sr: 'poslovnih pravila prepisanih iz starog koda', en: 'business rules taken from the old code' },
      },
      {
        value: { sr: '0 €', en: '€0' },
        label: { sr: 'mesečno za hosting', en: 'a month for hosting' },
      },
      {
        value: { sr: '34', en: '34' },
        label: { sr: 'forme starog programa, svaka sa odlukom šta postaje', en: 'forms of the old program, each with a decision on what it becomes' },
      },
      {
        value: { sr: 'oko 70%', en: 'about 70%' },
        label: { sr: 'kataloga se ne naručuje, pa ne zatrpava liste', en: 'of the catalogue is never ordered, so it stays out of the lists' },
      },
    ],
    problem: {
      sr: [
        'Radionica pravi torte i kolače, a dve prodavnice od nje naručuju više puta dnevno, prvi put oko 6:30. Sve je išlo kroz Access program iz 2012: porudžbine, stanje, narudžbenice i nalepnice.',
        'Program je radio, ali sporo, sa mnogo klikova i samo na računarima u radnji. Nova aplikacija je morala da se koristi bez objašnjavanja i da radi i kad u 6 ujutru nestane interneta.',
      ],
      en: [
        'The workshop makes cakes and pastries, and two shops order from it several times a day, the first time around 6:30. Everything ran through an Access program from 2012: orders, stock, order sheets and labels.',
        'The program worked, but slowly, with many clicks and only on the computers in the shop. The new app had to be usable without explanation and keep working when the internet drops at 6 in the morning.',
      ],
    },
    built: {
      sr: [
        'Porudžbine prodavnica, sa „ponovi poslednju“ i proverom da li ima dovoljno',
        'Radionica uživo vidi šta treba da napravi i brzo unosi proizvedeno',
        'Stanje radionice i svake prodavnice, popis i istorija promena',
        'Narudžbenice i nalepnice za štampu, kao u starom programu',
        'Porudžbine kupaca, rekviziti, revers i transport',
        'Za vlasnika: analitika na živim podacima i dnevnik ko je šta uradio',
        'Svaki radnik se prijavljuje svojim PIN-om, sa istim pravima kao ranije',
      ],
      en: [
        'Shop orders, with “repeat last order” and a check that there is enough',
        'The workshop sees live what to make and quickly logs what was made',
        'Stock for the workshop and every shop, stocktaking and change history',
        'Order sheets and labels for printing, as in the old program',
        'Customer orders, cake stands, loan slips and delivery',
        'For the owner: analytics on live data and a log of who did what',
        'Every worker signs in with their own PIN, with the same rights as before',
      ],
    },
    stories: [
      {
        title: { sr: 'Prvo podaci, pa dizajn', en: 'Data first, then design' },
        text: {
          sr: 'Pre prvog ekrana pogledali smo šta se u staroj bazi stvarno koristi. Oko 90% dnevnog rada su tri radnje, pa su one dobile najmanje klikova. Od 582 proizvoda u 2026. naručivano je 182, pa ostali više ne zatrpavaju liste.',
          en: 'Before the first screen we looked at what the old database was really used for. About 90% of daily work is three tasks, so they got the fewest clicks. Of 582 products, 182 were ordered in 2026, so the rest no longer clutter the lists.',
        },
      },
      {
        title: { sr: 'Bez interneta i bez sukoba', en: 'Offline, without conflicts' },
        text: {
          sr: 'Svaki računar ima svoju kopiju baze, pa se ekrani otvaraju odmah, a bez interneta se radi normalno. Stanje se ne prepisuje, nego se računa iz istorije promena, pa se dva računara nikad ne spore oko istog broja.',
          en: 'Every computer has its own copy of the database, so screens open instantly and work goes on offline. Stock is never overwritten but computed from the change history, so two computers never fight over the same number.',
        },
      },
      {
        title: { sr: 'Broj porudžbine bez servera', en: 'Order numbers without a server' },
        text: {
          sr: 'Porudžbina odmah dobija broj, jer se štampa na nalepnicama. Svaki računar unapred dobije blok od 100 brojeva i troši ih redom, a numeracija se nastavlja tačno odakle je stari program stao.',
          en: 'An order gets its number instantly, because it is printed on the labels. Every computer receives a block of 100 numbers in advance and uses them in order, and numbering continues exactly where the old program stopped.',
        },
      },
    ],
    tech: ['React 19', 'TypeScript', 'PowerSync', 'SQLite', 'Supabase', 'Cloudflare', 'PWA'],
    cover: atinaHome,
    detail: atinaTime,
    screens: [atinaStock, atinaCalendar],
  },
  {
    slug: 'marze',
    name: 'Marže',
    kind: 'client',
    client: { sr: 'Prodavnica mešovite robe, oko 3.000 artikala', en: 'A general store with about 3,000 items' },
    industry: { sr: 'Maloprodaja', en: 'Retail' },
    headline: {
      sr: 'Čim artikal poskupi, vlasnica dobije poruku sa predlogom nove cene.',
      en: 'When an item gets more expensive, the owner gets a message with a suggested new price.',
    },
    lead: {
      sr: 'Aplikacija sama čita e-fakture dobavljača i računa maržu za svaki artikal. Na „Da“ upisuje novu cenu u kasu i proverava upis.',
      en: 'The app reads every supplier e-invoice and tracks the margin of every item. One tap writes the new price to the till and checks it.',
    },
    status: {
      sr: 'U produkciji, upis cena u kasu radi od 18.11.2026.',
      en: 'In production, writing prices to the till since 18 November 2026',
    },
    timeline: { sr: 'Novembar 2026, rok 10 radnih dana', en: 'November 2026, 10 working days' },
    features: {
      sr: [
        'Na svakih 5 minuta čita nove e-fakture i preračunava pakovanje u komad',
        'Poruka na telefon kad artikal poskupi ili padne ispod željene marže',
        'Nova cena u kasi jednim klikom, uz ponovnu proveru upisa',
      ],
      en: [
        'Reads new e-invoices every 5 minutes and converts packaging to unit cost',
        'A phone notification when an item gets more expensive or drops below the target margin',
        'The new price goes to the till in one tap, then gets checked',
      ],
    },
    stats: [
      {
        value: { sr: '7. dan', en: 'Day 7' },
        label: { sr: 'upis cena u kasu uključen, od obećanih 10 radnih dana', en: 'till price writing went live, of the 10 working days promised' },
      },
      {
        value: { sr: '1 klik', en: '1 tap' },
        label: { sr: 'od poruke do nove cene u kasi', en: 'from notification to the new price in the till' },
      },
      {
        value: { sr: 'oko 3.000', en: 'about 3,000' },
        label: { sr: 'artikala, marža za svaki bez ručnog unosa', en: 'items, a margin for each with no manual entry' },
      },
      {
        value: { sr: '0 €', en: '€0' },
        label: { sr: 'mesečno za hosting', en: 'a month for hosting' },
      },
    ],
    problem: {
      sr: [
        'Dobavljači stalno menjaju cene, a e-fakture stižu u kasu sa SEF-a. Da bi znala da li još zarađuje, vlasnica bi morala da uporedi svaku stavku svake fakture sa cenom u kasi, uz preračunavanje pakovanja.',
        'To niko ne radi ručno, pa artikli tiho padaju na premalu maržu ili ispod nabavne cene.',
      ],
      en: [
        'Suppliers change prices all the time, and e-invoices arrive in the till from the state e-invoice system. To know whether she still makes money, the owner would have to compare every line of every invoice with the till price, converting packaging along the way.',
        'Nobody does that by hand, so items quietly slip to a thin margin or below cost.',
      ],
    },
    built: {
      sr: [
        'Na kasi se ne instalira ništa: aplikacija se povezuje sa kasom koju radnja već koristi',
        'Stavke sa faktura se spajaju sa artiklima iz kase, po barkodu i po nazivu',
        'Jedna faktura sa 10 promena je jedna poruka, a noću poruke čekaju jutro',
        'Više promena se odobrava odjednom, a artikal ide na spisak za novu etiketu',
        'Zarada za mesec, ukupno i po artiklu, i 14 dana pre i posle svake promene cene',
        'Uputstvo kroz sve ekrane pri prvoj prijavi, na izmišljenim podacima',
      ],
      en: [
        'Nothing is installed on the till: the app connects to the till the shop already uses',
        'Invoice lines are matched to till items by barcode and by name',
        'An invoice with 10 changes is one notification, and at night notifications wait for the morning',
        'Several changes can be approved at once, and the item goes on the list for a new label',
        'Monthly profit, in total and per item, plus 14 days before and after every price change',
        'A walkthrough of every screen on first sign in, on made up data',
      ],
    },
    stories: [
      {
        title: { sr: 'Karton nije komad', en: 'A carton is not an item' },
        text: {
          sr: 'Dobavljač fakturiše karton, a kasa prodaje komad. Bez pretvaranja pakovanja jedan deterdžent je imao maržu od minus 6.343%. Zato aplikacija pita „1 karton = 25 kom?“ kad marža nema smisla, a odgovor važi za sve fakture te stavke.',
          en: 'The supplier invoices a carton, the till sells a single item. Without converting packaging, one detergent showed a margin of minus 6,343%. So when a margin makes no sense the app asks “1 carton = 25 items?”, and the answer applies to every invoice for that line.',
        },
      },
      {
        title: { sr: 'Nijedna pogrešna cena u kasi', en: 'Not one wrong price in the till' },
        text: {
          sr: 'To je bio uslov od prvog dana. Pre upisa se čita stvarna cena iz kase, posle upisa se ponovo proverava, a postoji i dugme „Vrati staru cenu“. Upis se nikad ne ponavlja sam.',
          en: 'That was the requirement from day one. The real till price is read before writing, checked again after, and there is a “Restore old price” button. A write is never retried automatically.',
        },
      },
      {
        title: { sr: 'Besplatan plan, bez servera', en: 'A free plan, no server' },
        text: {
          sr: 'Sve radi na besplatnom Cloudflare planu, koji daje 10 ms procesora po pokretanju. Posao je podeljen na male korake, pa je strana od 100 artikala 3 upita umesto 300. Hosting košta 0 € mesečno.',
          en: 'Everything runs on the free Cloudflare plan, which allows 10 ms of CPU per run. The work is split into small steps, so a page of 100 items takes 3 queries instead of 300. Hosting costs €0 a month.',
        },
      },
    ],
    tech: ['React', 'Vite PWA', 'Web Push', 'Cloudflare Workers', 'Cloudflare D1', 'Hono', 'TypeScript', 'PetPOS API'],
    cover: marzeApprove,
    /* Bez detalja na glavnoj strani: isečak kartice bi stajao u istoj veličini
       pored iste kartice. Tu ide poruka na telefonu kad stigne snimak sa demo
       podacima; ostali novi snimci (cena promenjena, 1 karton = 25 kom) idu u screens. */
    screens: [marzeCard],
  },
  {
    slug: 'skor',
    name: 'SKOR',
    kind: 'product',
    client: { sr: 'Naš proizvod za knjigovodstvene agencije', en: 'Our own product for accounting firms' },
    industry: { sr: 'Računovodstvo', en: 'Accounting' },
    headline: {
      sr: 'Svi klijenti knjigovodstvene agencije na jednom ekranu.',
      en: 'Every client of an accounting firm on one screen.',
    },
    lead: {
      sr: 'SKOR se povezuje sa SEF-om svakog klijenta agencije i pokazuje šta čeka, šta kasni i šta fali do roka. U istom programu su glavna knjiga, PDV, plate i završni račun.',
      en: 'SKOR connects to the e-invoice system for every client of an accounting firm and shows what is waiting, what is late and what is missing before the deadline. General ledger, VAT, payroll and year end statements live in the same app.',
    },
    status: {
      sr: 'Pilot sa agencijama na pravim klijentima od oktobra 2026. Knjigovodstveni moduli su u probi.',
      en: 'Pilot with accounting firms on real clients since October 2026. Bookkeeping modules are in testing.',
    },
    timeline: { sr: 'Od septembra 2026.', en: 'Since September 2026' },
    features: {
      sr: [
        'Jedna lista neprihvaćenih e-faktura svih klijenata, sa rokom i PDV-om',
        'Za svakog klijenta se vidi da li je spreman za rok 10. i zašto nije',
        'Klijent slika račun telefonom i on stiže pravo kod knjigovođe',
      ],
      en: [
        'One list of unapproved e-invoices for every client, with deadline and VAT',
        'For every client you see whether they are ready for the 10th and why not',
        'The client photographs a receipt and it goes straight to the accountant',
      ],
    },
    stats: [
      {
        value: { sr: '6,2 miliona', en: '6.2 million' },
        label: { sr: 'faktura u testu opterećenja', en: 'invoices in the load test' },
      },
      {
        value: { sr: '402 od 402', en: '402 of 402' },
        label: { sr: 'prave ulazne fakture pročitane bez greške', en: 'real supplier invoices read without an error' },
      },
      {
        /* \u00a0 drži broj i jedinicu u istom redu, pa se na telefonu lomi posle "na". */
        value: { sr: '45,9\u00a0s na 2,4\u00a0s', en: '45.9\u00a0s to 2.4\u00a0s' },
        label: { sr: 'glavni ekran za agenciju sa 1.000 klijenata, posle optimizacije', en: 'main screen for a 1,000 client firm, after optimisation' },
      },
      {
        value: { sr: '800+', en: '800+' },
        label: { sr: 'automatskih testova', en: 'automated tests' },
      },
    ],
    problem: {
      sr: [
        'Knjigovodstvena agencija vodi desetine ili stotine firmi, a svaka ima svoj nalog na SEF-u. Ulazna e-faktura mora da se prihvati do 10. u mesecu, inače odbitak PDV-a ide u sledeći period.',
        'Knjigovođa sa kojim smo razgovarali status je video samo kad uđe kod svakog klijenta pojedinačno, a dokumenti su stizali preko Vibera.',
      ],
      en: [
        'An accounting firm handles dozens or hundreds of companies, each with its own e-invoice account. A supplier e-invoice must be approved by the 10th of the month, or the VAT deduction moves to the next period.',
        'The accountant we spoke to could only see the status by opening each client one by one, and documents arrived over Viber.',
      ],
    },
    built: {
      sr: [
        'Čita SEF svih klijenata na 15 minuta i pravi jednu listu sa rokovima',
        'Mejl 5 dana pred rok',
        'Fiskalni račun se čita iz QR koda i proverava kod Poreske uprave',
        'Prethodni porez po stopama za period, uz spisak šta još fali',
        'Pregled koji zaposleni kasni sa kojim klijentom',
        'Završni račun od bruto bilansa do XML-a za APR',
      ],
      en: [
        'Reads the e-invoice system for every client every 15 minutes and builds one list with deadlines',
        'An email 5 days before the deadline',
        'Fiscal receipts are read from the QR code and checked with the Tax Administration',
        'Input VAT by rate for the period, with a list of what is still missing',
        'An overview of which staff member is late with which client',
        'Year end statements from trial balance to the XML for the business registry',
      ],
    },
    stories: [
      {
        title: { sr: 'Sat koji je pomerao rokove', en: 'The clock that moved deadlines' },
        text: {
          sr: 'SEF šalje datume u UTC-u, pa je ponoć po Beogradu kod njega još prethodni dan. Da to nismo uhvatili, svaki rok bi bio dan ranije. Sada se svi datumi tumače po Beogradu, a testovi se vrte u UTC-u.',
          en: 'The e-invoice system sends dates in UTC, so midnight in Belgrade is still the previous day there. Had we missed it, every deadline would have been a day early. Now every date is read in Belgrade time, and tests run in UTC.',
        },
      },
      {
        title: { sr: 'Lažni SEF za bezbedno probanje', en: 'A fake e-invoice system for safe testing' },
        text: {
          sr: 'Napravili smo sopstvenu kopiju SEF-a sa istim API-jem i izmišljenim firmama. Agencija u pilotu može da prihvata i odbija fakture bez ikakvog rizika.',
          en: 'We built our own copy of the e-invoice system with the same API and fictional companies. A firm in the pilot can approve and reject invoices with no risk at all.',
        },
      },
      {
        title: { sr: '6,2 miliona faktura', en: '6.2 million invoices' },
        text: {
          sr: 'Bazu smo napunili sa 10.000 izmišljenih firmi i 6,2 miliona faktura i merili. Broj faktura nije problem, a glavni ekran za najveće agencije je posle dve runde ispravki pao sa 45,9 na 2,4 sekunde.',
          en: 'We filled the database with 10,000 fictional companies and 6.2 million invoices and measured. The number of invoices is not the problem, and after two rounds of fixes the main screen for the largest firms dropped from 45.9 to 2.4 seconds.',
        },
      },
    ],
    tech: ['TypeScript', 'Next.js', 'PostgreSQL', 'Supabase', 'Drizzle', 'Cloudflare R2', 'Vitest'],
    cover: skorOverview,
    detail: skorTry,
    screens: [skorSite],
  },
];

export const getSoftwareProject = (slug: string) => softwareProjects.find((p) => p.slug === slug);
