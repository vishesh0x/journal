import { useRef } from "react";
import { Link, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Newsletter } from "@/components/newsletter";
import { ReadingLayout } from "@/components/reading-layout";
import { ErrorState } from "@/components/error-state";
import { PageSkeleton } from "@/components/skeletons";
import { PostCard, formatDate } from "@/components/post-card";
import { PostMedia } from "@/components/post-media";
import { Banner } from "@/components/elastic";
import { Postmark, Stamp } from "@/components/stamp";
import { hueOf } from "@/lib/hues";
import NotFound from "@/pages/NotFound";
import { ShareRow } from "@/components/share-row";
import { ReadingProgress } from "@/components/motion";
import { useAppearance } from "@/lib/appearance";
import { TopicIcon } from "@/lib/icons";
import { useDocumentMeta } from "@/lib/head";
import { optimizedImageUrl } from "@shared/image";
import { api, isMissing, type PostFull, type PostSummary } from "@/lib/api";

function PostView({ post, more }: { post: PostFull; more: PostSummary[] }) {
  const { settings, appearance } = useAppearance();
  const layout = useRef<HTMLDivElement>(null);

  return (
    <article>
      {appearance.post_progress ? <ReadingProgress target={layout} /> : null}

      <Banner text={post.title} hue={hueOf(post.slug)}>
        {post.subtitle ? <p className="post-subtitle">{post.subtitle}</p> : null}

        <div className="byline">
          <div className="byline-author">
            {settings?.author_avatar_url ? (
              <img src={optimizedImageUrl(settings.author_avatar_url, { width: 128 }, settings.image_resizing_enabled) ?? undefined} alt="" className="avatar" />
            ) : null}
            <div>
              <div className="byline-name">{settings?.author_name}</div>
              <div className="meta-line">
                <time dateTime={post.published_at ?? undefined}>{formatDate(post.published_at, true)}</time>
                {appearance.show_reading_time ? (
                  <span>{post.reading_minutes} min read</span>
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
      </Banner>

      {post.cover_url || appearance.show_cover_art ? (
        <div className="container">
          <div className="post-cover" data-reveal="scale">
            <Stamp>
              <PostMedia url={post.cover_url} seed={post.slug} sizes="(min-width: 80rem) 1184px, calc(100vw - 3rem)" eager />
            </Stamp>
            <Postmark date={post.published_at} />
          </div>
        </div>
      ) : null}

      <div className="container">
        <ReadingLayout ref={layout} markdown={post.content_md} contents={appearance.post_toc} />

        <div className="post-end">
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
            <h2 id="more-h" className="h-section">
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
        <Newsletter headline={settings.newsletter_headline} blurb={settings.newsletter_blurb} />
      ) : null}
    </article>
  );
}

export default function PostDetail() {
  const { slug } = useParams<{ slug: string }>();
  const { settings } = useAppearance();

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ["post", slug],
    queryFn: () => api.get<{ post: PostFull; more: PostSummary[] }>(`/posts/by-slug/${slug}`),
    enabled: Boolean(slug),
  });

  useDocumentMeta({
    title: data?.post ? data.post.meta_title || data.post.title : isMissing(error) ? "Not found" : undefined,
    description: data?.post ? data.post.meta_description || data.post.excerpt : undefined,
    image: data?.post ? data.post.og_image || data.post.cover_url || settings?.default_og_image : undefined,
    noindex: data?.post ? data.post.noindex : !isLoading,
    canonicalUrl: data?.post?.canonical_url,
  });

  if (isLoading) return <PageSkeleton />;

  if (error && !isMissing(error)) return <ErrorState onRetry={() => refetch()} />;
  if (!data?.post) {
    return <NotFound what="post" />;
  }

  return <PostView key={data.post.id} post={data.post} more={data.more} />;
}
