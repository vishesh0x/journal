import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ArrowUpRight } from "lucide-react";
import { ErrorState } from "@/components/error-state";
import { SplitText } from "@/components/motion";
import { TopicIcon } from "@/lib/icons";
import { useDocumentMeta } from "@/lib/head";
import { api, type Tag } from "@/lib/api";

type ArchivePost = { id: string; title: string; slug: string; published_at: string | null };

export default function Archive() {
  useDocumentMeta({ title: "Archive" });
  const postsQuery = useQuery({ queryKey: ["posts", "archive"], queryFn: () => api.get<ArchivePost[]>("/posts/archive") });
  const tagsQuery = useQuery({ queryKey: ["tags", "public"], queryFn: () => api.get<Tag[]>("/tags") });
  const posts = postsQuery.data;
  const tags = tagsQuery.data;

  if (postsQuery.isError) return <ErrorState onRetry={() => postsQuery.refetch()} />;

  const byYear = (posts ?? []).reduce<Record<string, ArchivePost[]>>((acc, post) => {
    const year = post.published_at ? new Date(post.published_at).getFullYear().toString() : "Undated";
    (acc[year] ??= []).push(post);
    return acc;
  }, {});
  // Integer-like keys iterate in ascending order, so sort explicitly: newest year first, "Undated" last.
  const years = Object.entries(byYear).sort(([a], [b]) => (a === "Undated" ? 1 : b === "Undated" ? -1 : Number(b) - Number(a)));
  const count = (posts ?? []).length;

  return (
    <div className="container">
      <header className="page-head">
        <div>
          <SplitText as="h1" className="display" text="Archive" />
        </div>
        {/* no count until the posts arrive: "0 entries" while loading reads as an empty archive */}
        <p className="lead" style={posts ? undefined : { visibility: "hidden" }}>
          {count} {count === 1 ? "entry" : "entries"} across {years.length} {years.length === 1 ? "year" : "years"}.
        </p>
      </header>

      {tags && tags.length > 0 ? (
        <div className="chips" style={{ paddingBottom: "var(--space-xl)" }} data-reveal="">
          {tags.map((tag) => (
            <Link key={tag.slug} to={`/tags/${tag.slug}`} className="chip">
              <TopicIcon icon={tag.icon} name={tag.name} size={13} />
              {tag.name}
            </Link>
          ))}
        </div>
      ) : null}

      {years.map(([year, items]) => (
        <section key={year} className="archive-year" aria-label={year}>
          <h2 className="year-num" data-reveal="">
            {year}
          </h2>
          <ul className="rows">
            {items.map((post) => (
              <li key={post.id} className="archive-row" data-reveal="fade">
                <span className="meta-line">{post.published_at ? new Date(post.published_at).toLocaleDateString("en-US", { month: "short", day: "numeric" }) : ""}</span>
                <Link to={`/posts/${post.slug}`}>{post.title}</Link>
                <ArrowUpRight size={20} strokeWidth={1.5} aria-hidden="true" style={{ opacity: 0.5 }} />
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
