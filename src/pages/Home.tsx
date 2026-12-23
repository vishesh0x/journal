import { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ChevronLeft, ChevronRight } from "@/components/ui-icons";
import { Elastic } from "@/components/elastic";
import { PostBands, TopicFolds } from "@/components/post-bands";
import { PostCard } from "@/components/post-card";
import { Newsletter } from "@/components/newsletter";
import { ErrorState } from "@/components/error-state";
import { FeaturedPostSkeleton, PostListSkeleton } from "@/components/skeletons";
import { Blot } from "@/components/blot";
import { Stamp } from "@/components/stamp";
import { useAppearance } from "@/lib/appearance";
import { useDocumentMeta } from "@/lib/head";
import { optimizedImageUrl } from "@shared/image";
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
            {n}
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
  const { settings, settingsFailed, refetchSettings, appearance } = useAppearance();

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
    bare: true,
  });

  if (postsQuery.isError || settingsFailed) {
    return (
      <ErrorState
        onRetry={() => {
          if (postsQuery.isError) void postsQuery.refetch();
          if (settingsFailed) refetchSettings();
        }}
      />
    );
  }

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
  const totalPages = Math.max(1, Math.ceil(data.total / data.perPage));
  const layout = appearance.home_layout;
  const bands = layout === "magazine";
  const list = showLead && !bands ? rest : data.posts;
  const card = appearance.show_author_card && settings.author_name && (settings.author_bio || settings.author_avatar_url);

  return (
    <>
      <Elastic as="h1" className="hero" text={settings.tagline || settings.site_name} stripes />
      <div className="container hero-foot">
        {settings.description ? <p className="lead">{settings.description}</p> : null}
        {appearance.show_archive && data.total ? (
          <Link to="/archive" className="btn-ghost">
            {data.total === 1 ? "See the post" : `See all ${data.total} posts`}
          </Link>
        ) : null}
      </div>
      {showLead && !bands ? <PostBands posts={[lead]} /> : null}

      {data.posts.length === 0 || list.length ? (
        <section id="latest" className="section" aria-labelledby="latest-h">
          <div className={`container section-head${bands ? " perch" : ""}`}>
            <h2 id="latest-h" className="h-section">
              {showLead && !bands ? "More posts" : "Posts"}
            </h2>
            {totalPages > 1 && !bands ? (
              <span className="small">
                Page {page} of {totalPages}
              </span>
            ) : null}
            {bands && list.length ? <Blot /> : null}
          </div>

          {bands && list.length ? <PostBands key={page} posts={list} lead={showLead} /> : null}
          <div className="container">
          {data.posts.length === 0 ? (
            <div className="empty">
              <Blot whole mood="sleepy" />
              <p>No posts yet. The first one will land here.</p>
            </div>
          ) : layout === "list" ? (
            <ul className="post-rows">
              {list.map((post) => (
                <PostCard key={post.id} post={post} variant="row" />
              ))}
            </ul>
          ) : layout === "grid" ? (
            <div className="grid-3">
              {list.map((post) => (
                <PostCard key={post.id} post={post} />
              ))}
            </div>
          ) : null}

          <Pager page={page} totalPages={totalPages} onPage={setPage} />
          </div>
        </section>
      ) : null}

      {appearance.show_topics && tags?.length ? <TopicFolds tags={tags} /> : null}

      {settings.newsletter_enabled ? (
        <Newsletter headline={settings.newsletter_headline} blurb={settings.newsletter_blurb} />
      ) : null}

      {card ? (
        <section className="container author-band" aria-label="About the author">
          {settings.author_avatar_url ? (
            <div className="author-pic" data-reveal="scale">
              <Stamp>
                <img src={optimizedImageUrl(settings.author_avatar_url, { width: 640 }, settings.image_resizing_enabled) ?? undefined} alt="" loading="lazy" decoding="async" />
              </Stamp>
            </div>
          ) : null}
          <div className="author-words">
            <h2 className="h-section">Written by {settings.author_name}</h2>
            {settings.author_bio ? <p className="lead">{settings.author_bio}</p> : null}
            <p>
              <Link to="/about" className="text-link">
                More about {settings.author_name}
              </Link>
            </p>
          </div>
        </section>
      ) : null}
    </>
  );
}
