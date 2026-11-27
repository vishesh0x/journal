import { memo } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, ArrowUpRight, CalendarDays, Clock } from "lucide-react";
import type { PostSummary } from "@/lib/api";
import { useAppearance } from "@/lib/appearance";
import { TopicIcon } from "@/lib/icons";
import { PostMedia } from "./post-media";

export function formatDate(value: string | null, long = false) {
  if (!value) return "";
  return new Date(value).toLocaleDateString("en-US", long ? { month: "long", day: "numeric", year: "numeric" } : { month: "short", day: "numeric", year: "numeric" });
}

function Meta({ post, light = false }: { post: PostSummary; light?: boolean }) {
  const { appearance, settings } = useAppearance();
  return (
    <div className="meta-line" style={light ? { color: "inherit" } : undefined}>
      {appearance.show_author_card && settings?.author_name ? (
        <span className="meta-author" style={light ? { color: "inherit" } : undefined}>
          {settings.author_avatar_url ? <img src={settings.author_avatar_url} alt="" className="avatar" /> : null}
          {settings.author_name}
        </span>
      ) : null}
      <span>
        <CalendarDays size={13} aria-hidden="true" />
        <time dateTime={post.published_at ?? undefined}>{formatDate(post.published_at)}</time>
      </span>
      {appearance.show_reading_time ? (
        <span>
          <Clock size={13} aria-hidden="true" />
          {post.reading_minutes} min
        </span>
      ) : null}
    </div>
  );
}

function TagChips({ post, limit = 2 }: { post: PostSummary; limit?: number }) {
  return (
    <>
      {post.tags.slice(0, limit).map((tag) => (
        <Link key={tag.slug} to={`/tags/${tag.slug}`} className="chip">
          <TopicIcon icon={tag.icon} name={tag.name} size={12} />
          {tag.name}
        </Link>
      ))}
    </>
  );
}

export type CardVariant = "card" | "row";

/** Card: cover, topic chips on the image, title, excerpt, byline. Row: the editorial index line with a hover preview. */
function PostCardInner({ post, variant = "card", index = 0, className = "", eager = false }: { post: PostSummary; variant?: CardVariant; index?: number; className?: string; eager?: boolean }) {
  const { appearance } = useAppearance();
  const blurb = post.subtitle || post.excerpt;

  if (variant === "row") {
    return (
      <li className="post-row" data-reveal="fade">
        <span className="post-row-num">{String(index + 1).padStart(2, "0")}</span>
        <h3 className="post-row-title">
          <Link to={`/posts/${post.slug}`}>{post.title}</Link>
        </h3>
        <div className="chips" style={{ position: "relative", zIndex: 6 }}>
          <TagChips post={post} />
        </div>
        <time className="meta-line" dateTime={post.published_at ?? undefined}>
          {formatDate(post.published_at)}
        </time>
        <ArrowUpRight className="post-row-arrow" size={26} strokeWidth={1.5} aria-hidden="true" />
        <div className="post-row-thumb" aria-hidden="true">
          <PostMedia url={post.cover_url} seed={post.slug} sizes="240px" />
        </div>
      </li>
    );
  }

  return (
    <article className={`post-card ${className}`} data-reveal="">
      <div className="post-card-media" data-cursor="Read">
        <PostMedia url={post.cover_url} seed={post.slug} eager={eager} />
        {post.tags.length ? (
          <div className="post-card-tags">
            <TagChips post={post} />
          </div>
        ) : null}
        <span className="post-card-arrow" aria-hidden="true">
          <ArrowUpRight size={20} strokeWidth={1.75} />
        </span>
      </div>
      <div className="flex flex-col gap-3">
        <Meta post={post} />
        <h3 className="post-card-title">
          <Link to={`/posts/${post.slug}`}>{post.title}</Link>
        </h3>
        {appearance.show_excerpts && blurb ? <p className="post-card-excerpt">{blurb}</p> : null}
        <span className="eyebrow" style={{ color: "var(--color-signal)" }}>
          Read entry <ArrowRight size={13} aria-hidden="true" />
        </span>
      </div>
    </article>
  );
}

export const PostCard = memo(PostCardInner);
