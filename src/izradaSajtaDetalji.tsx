import type { MetaFunction } from 'react-router';
import { IzradaSajtaDetaljiPage } from './components/pages/IzradaSajtaDetaljiPage';
import { buildPageMeta } from './utils/pageMeta';

export const meta: MetaFunction = () => buildPageMeta({
  title: 'Softver po meri za firme | AiSajt tim i proces rada',
  description: 'Softver po meri i digitalizacija poslovanja za male i srednje firme. Pogledajte video, naše projekte i zakažite besplatan poziv sa AiSajt timom.',
  keywords: 'softver po meri, digitalizacija poslovanja, izrada softvera, aisajt tim',
  canonical: 'https://aisajt.com/izrada-sajta-detalji',
});

export const handle = { breadcrumb: 'Tim i Proces Rada' };

export default function IzradaSajtaDetaljiRoute() {
  return <IzradaSajtaDetaljiPage />;
}
