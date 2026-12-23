import { useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ReadingLayout } from "@/components/reading-layout";
import { Banner } from "@/components/elastic";
import { ErrorState } from "@/components/error-state";
import { PageSkeleton } from "@/components/skeletons";
import NotFound from "@/pages/NotFound";
import { useDocumentMeta } from "@/lib/head";
import { api, isMissing, type StaticPageFull } from "@/lib/api";

function StaticPageBody({ page }: { page: StaticPageFull }) {
  useDocumentMeta({
    title: page.meta_title || page.title,
    description: page.meta_description || page.subtitle,
    noindex: page.noindex,
  });

  return (
    <article>
      <Banner text={page.title}>
        {page.subtitle ? <p className="lead">{page.subtitle}</p> : null}
        <p className="small">Updated {new Date(page.updated_at).toLocaleDateString(undefined, { month: "long", year: "numeric" })}</p>
      </Banner>
      <div className="container">
        <ReadingLayout markdown={page.content_md} />
      </div>
    </article>
  );
}

function StaticPageBySlug({ slug }: { slug: string }) {
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ["page", slug],
    queryFn: () => api.get<StaticPageFull>(`/pages/by-slug/${slug}`),
  });

  if (isLoading) {
    return <PageSkeleton />;
  }

  if (error && !isMissing(error)) return <ErrorState onRetry={() => refetch()} />;
  if (!data) return <NotFound />;

  return <StaticPageBody page={data} />;
}

export default function CustomPage() {
  const { slug } = useParams<{ slug: string }>();
  return <StaticPageBySlug slug={slug ?? ""} />;
}

export function PrivacyPage() {
  return <StaticPageBySlug slug="privacy" />;
}

export function TermsPage() {
  return <StaticPageBySlug slug="terms" />;
}
