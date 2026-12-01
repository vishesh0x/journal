import { Link, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft } from "lucide-react";
import { PostCard } from "@/components/post-card";
import { ErrorState } from "@/components/error-state";
import NotFound from "@/pages/NotFound";
import { SplitText } from "@/components/motion";
import { PostListSkeleton } from "@/components/skeletons";
import { TopicIcon } from "@/lib/icons";
import { useDocumentMeta } from "@/lib/head";
import { api, type PostSummary, type Tag } from "@/lib/api";

export default function TagDetail() {
  const { slug } = useParams<{ slug: string }>();
  const query = useQuery({
    queryKey: ["posts", "tag", slug],
    queryFn: () => api.get<{ posts: PostSummary[]; total: number; tag: Tag | null }>(`/posts?tag=${slug}&perPage=50`),
    enabled: Boolean(slug),
  });
  const data = query.data;
  useDocumentMeta({ title: data?.tag?.name ?? slug, description: data?.tag?.description });

  if (query.isError) return <ErrorState onRetry={() => query.refetch()} />;
  if (data && !data.tag) return <NotFound />;

  const total = data?.total ?? 0;
  const name = data?.tag?.name ?? slug ?? "";

  return (
    <div className="container">
      <header className="page-head">
        <div>
          <span className="topic-badge">
            <TopicIcon icon={data?.tag?.icon} name={name} size={32} strokeWidth={1.5} />
          </span>
          <br />
          <Link to="/" className="eyebrow" style={{ textDecoration: "none" }}>
            <ArrowLeft size={13} aria-hidden="true" /> All writing
          </Link>
          <SplitText as="h1" className="display" text={name} />
        </div>
        <div className="flex flex-col gap-4">
          {data?.tag?.description ? <p className="lead">{data.tag.description}</p> : null}
          <p className="eyebrow">
            {total} {total === 1 ? "entry" : "entries"}
          </p>
        </div>
      </header>

      {!data ? (
        <PostListSkeleton count={3} />
      ) : data.posts.length === 0 ? (
        <p className="band muted">Nothing here yet.</p>
      ) : (
        <section className="section" style={{ paddingTop: "var(--space-lg)" }}>
          <div className="grid-3">
            {data.posts.map((post) => (
              <PostCard key={post.id} post={post} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
