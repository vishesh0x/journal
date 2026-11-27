import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Search as SearchIcon } from "lucide-react";
import { PostCard } from "@/components/post-card";
import { PostListSkeleton } from "@/components/skeletons";
import { ErrorState } from "@/components/error-state";
import { SplitText } from "@/components/motion";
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
    <div className="container">
      <header className="page-head">
        <div>
          <span className="eyebrow">
            <SearchIcon size={13} aria-hidden="true" /> Search the journal
          </span>
          <SplitText as="h1" className="display" text="Find something to read" />
        </div>
        <form onSubmit={onSubmit} role="search">
          <label htmlFor="site-search" className="visually-hidden">
            Search posts
          </label>
          <input id="site-search" autoFocus value={input} onChange={(e) => setInput(e.target.value)} placeholder="Search posts…" className="field field-lg" />
        </form>
      </header>

      {debouncedQuery.trim().length === 0 ? (
        <p className="band muted">Start typing to search titles and post content.</p>
      ) : query.isError ? (
        <ErrorState onRetry={() => query.refetch()} />
      ) : query.isLoading ? (
        <PostListSkeleton count={3} />
      ) : query.data && total === 0 ? (
        <p className="band muted">No posts match “{debouncedQuery}”.</p>
      ) : (
        <section className="section" style={{ paddingTop: "var(--space-lg)" }}>
          <p className="eyebrow" style={{ marginBottom: "var(--space-lg)" }}>
            {total} result{total === 1 ? "" : "s"}
          </p>
          <div className="grid-3">
            {query.data?.posts.map((post) => (
              <PostCard key={post.id} post={post} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
