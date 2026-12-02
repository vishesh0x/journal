import { useEffect, useMemo, useRef, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, CalendarDays, Clock, ListTree } from "lucide-react";
import { Newsletter } from "@/components/newsletter";
import { MarkdownContent } from "@/components/markdown-content";
import { PageSkeleton } from "@/components/skeletons";
import { PostCard, formatDate } from "@/components/post-card";
import { PostMedia } from "@/components/post-media";
import { ShareRow } from "@/components/share-row";
import { ReadingProgress, SplitText, useParallax } from "@/components/motion";
import { useAppearance } from "@/lib/appearance";
import { TopicIcon } from "@/lib/icons";
import { extractToc, type TocItem } from "@/lib/markdown";
import { useResizing } from "@/lib/use-resizing";
import { useDocumentMeta } from "@/lib/head";
import { optimizedImageUrl } from "@shared/image";
import { api, type PostFull, type PostSummary } from "@/lib/api";

/** Highlights the heading you are reading in the contents list. */
function useActiveHeading(ids: string[], key: string) {
  const [active, setActive] = useState<string | null>(null);
  useEffect(() => {
    if (!ids.length) return;
    const heads = ids.map((id) => document.getElementById(id)).filter((el): el is HTMLElement => Boolean(el));
    if (!heads.length) return;
    const io = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]) setActive(visible[0].target.id);
      },
      { rootMargin: "-96px 0px -65% 0px" },
    );
    heads.forEach((h) => io.observe(h));
    return () => io.disconnect();
  }, [ids.join("|"), key]); // eslint-disable-line react-hooks/exhaustive-deps
  return active;
}

function TocList({ toc, active }: { toc: TocItem[]; active: string | null }) {
  return (
    <ol>
      {toc.map((item) => (
        <li key={item.id} className={item.depth === 3 ? "d3" : ""}>
          <a href={`#${item.id}`} aria-current={active === item.id ? "true" : undefined}>
            {item.text}
          </a>
        </li>
      ))}
    </ol>
  );
}

function PostView({ post, more }: { post: PostFull; more: PostSummary[] }) {
  const { settings, appearance, motion } = useAppearance();
  const layout = useRef<HTMLDivElement>(null);
  const cover = useRef<HTMLDivElement>(null);
  // same resizing flag as MarkdownContent, so both read the one cached render
  const resizing = useResizing();
  const toc = useMemo(() => extractToc(post.content_md, resizing), [post.content_md, resizing]);
  const showToc = appearance.post_toc && toc.length > 2;
  const active = useActiveHeading(showToc ? toc.map((t) => t.id) : [], post.slug);
  useParallax(cover, motion() && Boolean(post.cover_url || appearance.show_cover_art), post.slug);

  return (
    <article>
      {appearance.post_progress ? <ReadingProgress target={layout} /> : null}

      <header className="container post-hero">
        <Link to="/" className="eyebrow" style={{ textDecoration: "none" }}>
          <ArrowLeft size={13} aria-hidden="true" /> All writing
        </Link>
        <SplitText as="h1" className="post-title" text={post.title} />
        {post.subtitle ? <p className="post-subtitle">{post.subtitle}</p> : null}

        <div className="byline">
          <div className="byline-author">
            {settings?.author_avatar_url ? (
              <img src={optimizedImageUrl(settings.author_avatar_url, { width: 128 }, settings.image_resizing_enabled) ?? undefined} alt="" className="avatar" />
            ) : null}
            <div>
              <div className="byline-name">{settings?.author_name}</div>
              <div className="meta-line">
                <span>
                  <CalendarDays size={13} aria-hidden="true" />
                  <time dateTime={post.published_at ?? undefined}>{formatDate(post.published_at, true)}</time>
                </span>
                {appearance.show_reading_time ? (
                  <span>
                    <Clock size={13} aria-hidden="true" />
                    {post.reading_minutes} min read
                  </span>
                ) : null}
              </div>
            </div>
          </div>
          {post.tags.length ? (
            <div className="chips">
              {post.tags.map((tag) => (
                <Link key={tag.slug} to={`/tags/${tag.slug}`} className="chip">
                  <TopicIcon icon={tag.icon} name={tag.name} size={12} />
                  {tag.name}
                </Link>
              ))}
            </div>
          ) : null}
        </div>
      </header>

      {post.cover_url || appearance.show_cover_art ? (
        <div className="container">
          <div className="post-cover" ref={cover} data-reveal="scale">
            <PostMedia url={post.cover_url} seed={post.slug} sizes="(min-width: 80rem) 1184px, 100vw" eager />
          </div>
        </div>
      ) : null}

      <div className="container">
        <div ref={layout} className={`post-layout${showToc ? " has-toc" : ""}`}>
          {showToc ? (
            <aside className="toc" aria-label="Contents">
              <p className="small toc-title">
                <ListTree size={13} aria-hidden="true" /> Contents
              </p>
              <TocList toc={toc} active={active} />
            </aside>
          ) : null}
          <div className="post-main">
            {showToc ? (
              <details className="toc-mobile">
                <summary>
                  <ListTree size={16} aria-hidden="true" /> Contents
                </summary>
                <div className="toc" style={{ display: "block", position: "static", marginTop: 12 }}>
                  <TocList toc={toc} active={active} />
                </div>
              </details>
            ) : null}
            <MarkdownContent markdown={post.content_md} />
          </div>
        </div>

        <div className="post-end" style={{ maxWidth: "68ch", marginInline: showToc ? undefined : "auto" }}>
          {appearance.post_share ? <ShareRow title={post.title} /> : null}
          {appearance.post_author_box && settings?.author_name ? (
            <aside className="author-box" aria-label="About the author">
              {settings.author_avatar_url ? (
                <img src={optimizedImageUrl(settings.author_avatar_url, { width: 160 }, settings.image_resizing_enabled) ?? undefined} alt="" className="avatar" loading="lazy" decoding="async" />
              ) : (
                <span className="ico-badge" style={{ inlineSize: 72, blockSize: 72 }}>
                  <TopicIcon icon="feather" size={28} />
                </span>
              )}
              <div className="flex flex-col gap-2">
                <p className="h-title">{settings.author_name}</p>
                {settings.author_bio ? <p className="small">{settings.author_bio}</p> : null}
              </div>
            </aside>
          ) : null}
        </div>
      </div>

      {appearance.post_related && more.length ? (
        <section className="container section" aria-labelledby="more-h">
          <div className="section-head">
            <h2 id="more-h" className="h-section" data-reveal="">
              Keep reading
            </h2>
          </div>
          <div className="grid-3">
            {more.slice(0, 3).map((item) => (
              <PostCard key={item.id} post={item} />
            ))}
          </div>
        </section>
      ) : null}

      {settings?.newsletter_enabled ? (
        <div className="container section" style={{ paddingTop: 0 }}>
          <Newsletter headline={settings.newsletter_headline} blurb={settings.newsletter_blurb} />
        </div>
      ) : null}
    </article>
  );
}

export default function PostDetail() {
  const { slug } = useParams<{ slug: string }>();
  const { settings } = useAppearance();

  const { data, isLoading, error } = useQuery({
    queryKey: ["post", slug],
    queryFn: () => api.get<{ post: PostFull; more: PostSummary[] }>(`/posts/by-slug/${slug}`),
    enabled: Boolean(slug),
    retry: false,
  });

  useDocumentMeta({
    title: data?.post ? data.post.meta_title || data.post.title : isLoading ? undefined : "Not found",
    description: data?.post ? data.post.meta_description || data.post.excerpt : undefined,
    image: data?.post ? data.post.og_image || data.post.cover_url || settings?.default_og_image : undefined,
    noindex: data?.post ? data.post.noindex : !isLoading,
    canonicalUrl: data?.post?.canonical_url,
  });

  if (isLoading) return <PageSkeleton />;

  if (error || !data?.post) {
    return (
      <div className="container" style={{ paddingTop: "var(--space-3xl)" }}>
        <div className="tile tone-a flex max-w-2xl flex-col gap-5">
          <h1 className="h-section">No such piece.</h1>
          <p>That post doesn’t exist or hasn’t been published yet.</p>
          <Link to="/" className="btn self-start">
            <ArrowLeft size={16} aria-hidden="true" /> Back to writing
          </Link>
        </div>
      </div>
    );
  }

  return <PostView key={data.post.id} post={data.post} more={data.more} />;
}
