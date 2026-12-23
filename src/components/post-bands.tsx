import { Link } from "react-router-dom";
import type { PostSummary, Tag } from "@/lib/api";
import { useAppearance } from "@/lib/appearance";
import { BRIGHT, hueStack } from "@/lib/hues";
import { Elastic } from "./elastic";
import { PostMedia } from "./post-media";
import { formatDate } from "./post-card";

/** Posts as a stack of full-width bands. The lead post stands open; the others are one line with their cover beside them. */
export function PostBands({ posts, lead = true }: { posts: PostSummary[]; lead?: boolean }) {
  const { appearance } = useAppearance();
  const hues = hueStack(posts.map((p) => p.slug));
  return (
    <div className="bands">
      {posts.map((post, i) => {
        const blurb = post.subtitle || post.excerpt;
        return (
          <article key={post.id} className={`pband hue-${hues[i]}`} data-lead={(lead && i === 0) || undefined}>
            <h3 className="pband-title">
              <Link to={`/posts/${post.slug}`}>
                <Elastic text={post.title} />
              </Link>
            </h3>
            <div className="pband-pic" aria-hidden="true">
              <PostMedia url={post.cover_url} seed={post.slug} sizes="(min-width: 60rem) 40vw, 100vw" eager={i === 0} />
            </div>
            <div className="pband-more">
              {appearance.show_excerpts && blurb ? <p>{blurb}</p> : null}
              <p className="pband-meta">
                <time dateTime={post.published_at ?? undefined}>{formatDate(post.published_at, true)}</time>
                {appearance.show_reading_time ? <span>{post.reading_minutes} min read</span> : null}
              </p>
            </div>
          </article>
        );
      })}
    </div>
  );
}

/** Topics as the folds of a concertina, side by side. */
export function TopicFolds({ tags }: { tags: Tag[] }) {
  return (
    <nav className="folds" aria-label="Browse by topic">
      {tags.map((t, i) => (
        <Link key={t.id} to={`/tags/${t.slug}`} className={`fold hue-${BRIGHT[(i + 1) % BRIGHT.length]}`}>
          <Elastic text={t.name} />
        </Link>
      ))}
    </nav>
  );
}
