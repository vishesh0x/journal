import { memo } from "react";
import { Link } from "react-router-dom";
import type { PostSummary } from "@/lib/api";
import { useAppearance } from "@/lib/appearance";
import { PostMedia } from "./post-media";
import { Stamp } from "./stamp";

export function formatDate(value: string | null, long = false) {
  if (!value) return "";
  return new Date(value).toLocaleDateString("en-US", long ? { month: "long", day: "numeric", year: "numeric" } : { month: "short", day: "numeric", year: "numeric" });
}

function Meta({ post }: { post: PostSummary }) {
  const { appearance } = useAppearance();
  return (
    <div className="meta-line">
      <time dateTime={post.published_at ?? undefined}>{formatDate(post.published_at)}</time>
      {appearance.show_reading_time ? <span>{post.reading_minutes} min read</span> : null}
    </div>
  );
}

function TagChips({ post, limit = 2 }: { post: PostSummary; limit?: number }) {
  return (
    <>
      {post.tags.slice(0, limit).map((tag) => (
        <Link key={tag.slug} to={`/tags/${tag.slug}`} className="chip">
          {tag.name}
        </Link>
      ))}
    </>
  );
}

export type CardVariant = "card" | "row";

/** Card: the cover as a stamp, then title, excerpt, date and topics. Row: one line of the index with a cover that appears on hover. */
function PostCardInner({ post, variant = "card", className = "", eager = false }: { post: PostSummary; variant?: CardVariant; className?: string; eager?: boolean }) {
  const { appearance } = useAppearance();
  const blurb = post.subtitle || post.excerpt;

  if (variant === "row") {
    return (
      <li className="post-row">
        <h3 className="post-row-title">
          <Link to={`/posts/${post.slug}`}>{post.title}</Link>
        </h3>
        <div className="chips post-row-tags">
          <TagChips post={post} />
        </div>
        <time className="meta-line" dateTime={post.published_at ?? undefined}>
          {formatDate(post.published_at)}
        </time>
        <div className="post-row-thumb" aria-hidden="true">
          <Stamp>
            <PostMedia url={post.cover_url} seed={post.slug} sizes="240px" />
          </Stamp>
        </div>
      </li>
    );
  }

  return (
    <article className={`post-card ${className}`}>
      <div className="post-card-media" data-cursor="Read" data-reveal="scale">
        <Stamp>
          <PostMedia url={post.cover_url} seed={post.slug} eager={eager} />
        </Stamp>
      </div>
      <h3 className="post-card-title">
        <Link to={`/posts/${post.slug}`}>{post.title}</Link>
      </h3>
      {appearance.show_excerpts && blurb ? <p className="post-card-excerpt">{blurb}</p> : null}
      <div className="post-card-foot">
        <Meta post={post} />
        {post.tags.length ? (
          <div className="chips">
            <TagChips post={post} />
          </div>
        ) : null}
      </div>
    </article>
  );
}

export const PostCard = memo(PostCardInner);
