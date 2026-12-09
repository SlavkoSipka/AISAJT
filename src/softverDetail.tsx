import { useParams, type LoaderFunctionArgs, type MetaFunction } from 'react-router';
import { SoftwareCaseStudyPage } from './components/pages/SoftwareCaseStudyPage';
import { getSoftwareProject } from './data/softwareProjects';
import { buildPageMeta } from './utils/pageMeta';

// Isti obrazac kao portfolioDetail.tsx: loader samo daje naziv projekta
// za BreadcrumbSchema (handle.breadcrumb).
export function loader({ params }: LoaderFunctionArgs) {
  const project = params.slug ? getSoftwareProject(params.slug) : undefined;
  return { title: project?.name };
}

export const handle = {
  breadcrumb: (data: { title?: string }) => [
    { label: 'Softver', path: '/izrada-sajta-detalji#softver' },
    { label: data?.title ?? 'Softver' },
  ],
};

export const meta: MetaFunction = ({ params }) => {
  const project = params.slug ? getSoftwareProject(params.slug) : undefined;
  if (!project) {
    return buildPageMeta({
      title: 'Softver po meri | AiSajt',
      description: 'Softver po meri za male i srednje firme. Pogledajte naše projekte i zakažite besplatan poziv.',
      canonical: 'https://aisajt.com/izrada-sajta-detalji',
    });
  }
  return buildPageMeta({
    title: `${project.name}: ${project.industry.sr.toLowerCase()} | Softver po meri | AiSajt`,
    description: `${project.headline.sr} ${project.lead.sr}`,
    canonical: `https://aisajt.com/softver/${project.slug}`,
    ogImage: project.cover.src,
    keywords: `${project.name}, softver po meri, ${project.industry.sr.toLowerCase()}, ${project.tech.slice(0, 3).join(', ')}`,
  });
};

// key: prelazak sa jednog projekta na drugi ponovo montira stranicu, pa se
// uvodna sekvenca i otkrivanje pri skrolu odigraju ispočetka.
export default function SoftverDetailRoute() {
  const { slug } = useParams();
  return <SoftwareCaseStudyPage key={slug} />;
}
