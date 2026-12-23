import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { PostCard } from "@/components/post-card";
import { PostListSkeleton } from "@/components/skeletons";
import { ErrorState } from "@/components/error-state";
import { Banner } from "@/components/elastic";
import { Blot } from "@/components/blot";
import { useDebouncedValue } from "@/lib/use-debounced-value";
import { useDocumentMeta } from "@/lib/head";
import { api, type PostSummary } from "@/lib/api";

export default function Search() {
  useDocumentMeta({ title: "Search", noindex: true });
  const [params, setParams] = useSearchParams();
  const [input, setInput] = useState(params.get("q") ?? "");
  const debouncedQuery = useDebouncedValue(input, 300);

  const query = useQuery({
    queryKey: ["posts", "search", debouncedQuery],
    queryFn: () => api.get<{ posts: PostSummary[]; query: string }>(`/posts/search?q=${encodeURIComponent(debouncedQuery)}`),
    enabled: debouncedQuery.trim().length > 0,
  });

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setParams(input ? { q: input } : {});
  }
  const total = query.data?.posts.length ?? 0;

  return (
    <>
      <Banner text="Search the journal" hue="steel">
        <form onSubmit={onSubmit} role="search">
          <label htmlFor="site-search" className="visually-hidden">
            Search posts
          </label>
          <input id="site-search" autoFocus value={input} onChange={(e) => setInput(e.target.value)} placeholder="Search posts" className="field field-lg" />
        </form>
      </Banner>
      <div className="container">

      {debouncedQuery.trim().length === 0 ? (
        <div className="empty">
          <Blot whole />
          <p>Type a word to search post titles and text.</p>
        </div>
      ) : query.isError ? (
        <ErrorState onRetry={() => query.refetch()} />
      ) : query.isLoading ? (
        <PostListSkeleton count={3} />
      ) : query.data && total === 0 ? (
        <div className="empty">
          <Blot whole mood="worry" />
          <p>No posts match “{debouncedQuery}”. Try a shorter or more general word.</p>
        </div>
      ) : (
        <section className="section" style={{ paddingTop: 0 }}>
          <p className="small" role="status" style={{ marginBottom: "var(--space-lg)" }}>
            {total} result{total === 1 ? "" : "s"}
          </p>
          <h2 className="visually-hidden">Posts</h2>
          <div className="grid-3">
            {query.data?.posts.map((post) => (
              <PostCard key={post.id} post={post} />
            ))}
          </div>
        </section>
      )}
      </div>
    </>
  );
}
