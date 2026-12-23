import { Link, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { PostCard } from "@/components/post-card";
import { ErrorState } from "@/components/error-state";
import NotFound from "@/pages/NotFound";
import { Banner } from "@/components/elastic";
import { PostListSkeleton } from "@/components/skeletons";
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
  if (data && !data.tag) return <NotFound what="topic" />;

  const total = data?.total ?? 0;
  const name = data?.tag?.name ?? slug ?? "";

  return (
    <>
      <Banner text={name || "Topic"}>
          {data?.tag?.description ? <p className="lead">{data.tag.description}</p> : null}
          {data ? (
            <p>
              {total} {total === 1 ? "post" : "posts"}.{" "}
              <Link to="/" className="text-link">
                See all posts
              </Link>
            </p>
          ) : null}
      </Banner>
      <div className="container">

      {!data ? (
        <PostListSkeleton count={3} />
      ) : data.posts.length === 0 ? (
        <p className="empty">No posts in this topic yet.</p>
      ) : (
        <section className="section" style={{ paddingTop: 0 }}>
          <h2 className="visually-hidden">Posts</h2>
          <div className="grid-3">
            {data.posts.map((post) => (
              <PostCard key={post.id} post={post} />
            ))}
          </div>
        </section>
      )}
      </div>
    </>
  );
}
