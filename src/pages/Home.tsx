import { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, ArrowUpRight, ChevronLeft, ChevronRight, Compass, Library, Sparkles, User } from "lucide-react";
import { PostCard, formatDate } from "@/components/post-card";
import { PostMedia } from "@/components/post-media";
import { Newsletter } from "@/components/newsletter";
import { ErrorState } from "@/components/error-state";
import { FeaturedPostSkeleton, PostListSkeleton } from "@/components/skeletons";
import { Marquee, SplitText, TickerSep } from "@/components/motion";
import { useAppearance } from "@/lib/appearance";
import { TopicIcon } from "@/lib/icons";
import { useDocumentMeta } from "@/lib/head";
import { optimizedImageUrl } from "@/lib/image";
import { api, type PostSummary, type Tag } from "@/lib/api";

function Pager({ page, totalPages, onPage }: { page: number; totalPages: number; onPage: (p: number) => void }) {
  if (totalPages <= 1) return null;
  const go = (p: number) => {
    onPage(p);
    document.getElementById("latest")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };
  return (
    <nav aria-label="Pagination" className="pager">
      <button type="button" className="btn-ghost" disabled={page <= 1} onClick={() => go(page - 1)}>
        <ChevronLeft size={16} aria-hidden="true" /> Newer
      </button>
      <div className="pager-nums">
        {Array.from({ length: totalPages }, (_, i) => i + 1).map((n) => (
          <button key={n} type="button" className="pager-num" aria-current={n === page ? "page" : undefined} aria-label={`Page ${n}`} onClick={() => go(n)}>
            {String(n).padStart(2, "0")}
          </button>
        ))}
      </div>
      <button type="button" className="btn-ghost" disabled={page >= totalPages} onClick={() => go(page + 1)}>
        Older <ChevronRight size={16} aria-hidden="true" />
      </button>
    </nav>
  );
}

export default function Home() {
  const [page, setPage] = useState(1);
  const { settings, appearance } = useAppearance();

  const postsQuery = useQuery({
    queryKey: ["posts", page, settings?.posts_per_page],
    queryFn: () => api.get<{ posts: PostSummary[]; total: number; perPage: number }>(`/posts?page=${page}&perPage=${settings?.posts_per_page ?? 9}`),
    enabled: Boolean(settings),
    placeholderData: (prev) => prev,
  });
  const { data: tags } = useQuery({ queryKey: ["tags", "public"], queryFn: () => api.get<Tag[]>("/tags") });
  const data = postsQuery.data;

  useDocumentMeta({
    title: settings?.default_meta_title || settings?.site_name,
    description: settings?.default_meta_description || settings?.description,
    image: settings?.default_og_image,
  });

  if (postsQuery.isError) return <ErrorState onRetry={() => postsQuery.refetch()} />;

  if (!data || !settings) {
    return (
      <div className="container">
        <FeaturedPostSkeleton />
        <PostListSkeleton />
      </div>
    );
  }

  const [lead, ...rest] = data.posts;
  const showLead = appearance.show_featured && page === 1 && Boolean(lead);
  const list = showLead ? rest : data.posts;
  const totalPages = Math.max(1, Math.ceil(data.total / data.perPage));
  const layout = appearance.home_layout;
  const today = new Date().toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" });

  const tickerItems = (tags?.length ? tags.map((t) => ({ key: t.id, label: t.name, to: `/tags/${t.slug}`, icon: t.icon })) : data.posts.map((p) => ({ key: p.id, label: p.title, to: `/posts/${p.slug}`, icon: null as string | null }))).slice(0, 12);

  return (
    <>
      <div className="container">
        <section className="masthead">
          <span className="vlabel" aria-hidden="true">
            Field journal · {new Date().getFullYear()}
          </span>
          <div className="masthead-meta">
            <span className="eyebrow">
              <Compass size={13} aria-hidden="true" /> {settings.site_name}
            </span>
            <span className="eyebrow">{today}</span>
            <span className="eyebrow">{data.total} {data.total === 1 ? "entry" : "entries"}</span>
          </div>
          <SplitText as="h1" className="display masthead-title" text={settings.tagline || settings.site_name} />
          <div className="masthead-foot">
            {settings.author_bio ? (
              <p className="lead line-clamp-3" data-reveal="">
                {settings.author_bio}
              </p>
            ) : (
              <span />
            )}
            <div className="masthead-actions" data-reveal="">
              {lead ? (
                <Link to={`/posts/${lead.slug}`} className="btn">
                  Read the latest <ArrowRight size={16} className="nudge" aria-hidden="true" />
                </Link>
              ) : null}
              {appearance.show_archive ? (
                <Link to="/archive" className="btn-ghost">
                  <Library size={16} aria-hidden="true" /> Archive
                </Link>
              ) : null}
            </div>
          </div>
        </section>

        {showLead && lead ? (
          <Link to={`/posts/${lead.slug}`} className="featured" data-reveal="scale" data-cursor="Read">
            <div className="featured-media" aria-hidden="true">
              <PostMedia url={lead.cover_url} seed={lead.slug} sizes="(min-width: 80rem) 1184px, 100vw" eager />
            </div>
            <div className="featured-body">
              <div className="featured-top">
                <span className="badge-live">Latest entry</span>
                <span className="flex flex-wrap gap-2">
                  {lead.tags.slice(0, 3).map((t) => (
                    <span key={t.slug} className="chip">
                      <TopicIcon icon={t.icon} name={t.name} size={12} />
                      {t.name}
                    </span>
                  ))}
                </span>
              </div>
              <div>
                <h2 className="featured-title">{lead.title}</h2>
                {appearance.show_excerpts && (lead.subtitle || lead.excerpt) ? <p className="featured-excerpt line-clamp-2">{lead.subtitle || lead.excerpt}</p> : null}
                <div className="featured-foot">
                  <div className="meta-line">
                    <span>{formatDate(lead.published_at, true)}</span>
                    {appearance.show_reading_time ? <span>{lead.reading_minutes} min read</span> : null}
                  </div>
                  <span className="btn">
                    Read entry <ArrowUpRight size={16} aria-hidden="true" />
                  </span>
                </div>
              </div>
            </div>
          </Link>
        ) : null}
      </div>

      {appearance.show_ticker && tickerItems.length ? (
        <div style={{ marginTop: "var(--section-gap-s)" }}>
          <Marquee>
            {tickerItems.map((item) => (
              <Link key={item.key} to={item.to} className="ticker-item">
                {item.icon !== null || tags?.length ? <TopicIcon icon={item.icon} name={item.label} size={26} strokeWidth={1.25} /> : null}
                {item.label}
                <TickerSep />
              </Link>
            ))}
          </Marquee>
        </div>
      ) : null}

      <div className="container">
        {appearance.show_topics && tags?.length ? (
          <section className="section" style={{ paddingBottom: 0 }} aria-labelledby="topics-h">
            <div className="section-head">
              <h2 id="topics-h" className="h-section" data-reveal="">
                Browse by <em>topic</em>
              </h2>
              <span className="eyebrow">
                <Sparkles size={13} aria-hidden="true" /> {tags.length} topics
              </span>
            </div>
            <div className="topic-strip">
              {tags.map((t) => (
                <Link key={t.id} to={`/tags/${t.slug}`} className="topic-tile" data-reveal="">
                  <span className="ico">
                    <TopicIcon icon={t.icon} name={t.name} size={20} />
                  </span>
                  <span>
                    <span className="t-name block">{t.name}</span>
                    <span className="t-count block">Explore</span>
                  </span>
                  <ArrowUpRight size={16} aria-hidden="true" style={{ marginLeft: "auto", opacity: 0.5 }} />
                </Link>
              ))}
            </div>
          </section>
        ) : null}

        <section id="latest" className="section" aria-labelledby="latest-h">
          <div className="section-head">
            <h2 id="latest-h" className="h-section" data-reveal="">
              Latest <em>writing</em>
            </h2>
            <span className="eyebrow">
              Page {page} / {totalPages}
            </span>
          </div>

          {data.posts.length === 0 ? (
            <p className="muted">No posts published yet.</p>
          ) : list.length === 0 ? null : layout === "list" ? (
            <ul className="post-rows">
              {list.map((post, i) => (
                <PostCard key={post.id} post={post} variant="row" index={i + (page - 1) * data.perPage} />
              ))}
            </ul>
          ) : layout === "grid" ? (
            <div className="grid-3">
              {list.map((post) => (
                <PostCard key={post.id} post={post} />
              ))}
            </div>
          ) : (
            <div className="mag-grid">
              {list.map((post, i) => (
                <PostCard key={post.id} post={post} className={i === 0 ? "lead-a" : i === 1 ? "lead-b" : ""} />
              ))}
            </div>
          )}

          <Pager page={page} totalPages={totalPages} onPage={setPage} />
        </section>
      </div>

      {appearance.show_author_card && settings.author_name ? (
        <section className="band-full tone-invert" aria-label="About the author">
          <div className="container author-band">
            <div data-reveal="scale">
              {settings.author_avatar_url ? (
                <img src={optimizedImageUrl(settings.author_avatar_url, { width: 640 }, settings.image_resizing_enabled) ?? undefined} alt="" className="portrait" loading="lazy" decoding="async" />
              ) : (
                <div className="portrait" style={{ background: "var(--color-accent)", display: "grid", placeItems: "center", color: "var(--color-accent-ink)" }}>
                  <User size={72} strokeWidth={1} aria-hidden="true" />
                </div>
              )}
            </div>
            <div className="flex flex-col gap-6" data-reveal="">
              <span className="eyebrow">Written by</span>
              <p className="author-quote">{settings.author_bio || settings.tagline}</p>
              <div className="flex flex-wrap items-center gap-4">
                <span className="h-title">{settings.author_name}</span>
                <Link to="/about" className="btn">
                  More about me <ArrowRight size={16} className="nudge" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>
        </section>
      ) : null}

      {settings.newsletter_enabled ? (
        <div className="container section">
          <Newsletter headline={settings.newsletter_headline} blurb={settings.newsletter_blurb} />
        </div>
      ) : null}
    </>
  );
}
