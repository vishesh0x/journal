import { Hono, type Context } from "hono";
import type { AppEnv } from "./types";
import { attachSession } from "./middleware/auth";
import { securityHeaders, sameOriginWrites } from "./middleware/security";
import { HttpError } from "./lib/validate";
import { coverPreload } from "./lib/image";
import { getCover, getFlags } from "./lib/flags";
import { SLUG_RE } from "./lib/content";

import authRoutes from "./routes/auth";
import postsRoutes from "./routes/posts";
import tagsRoutes from "./routes/tags";
import pagesRoutes from "./routes/pages";
import settingsRoutes from "./routes/settings";
import subscribersRoutes from "./routes/subscribers";
import overviewRoutes from "./routes/overview";
import mediaRoutes from "./routes/media";
import backupRoutes from "./routes/backup";
import feedRoutes from "./routes/feed";

const app = new Hono<AppEnv>();

// Forces every query in this request to read from D1's primary instance
// instead of a possibly-lagging read replica. Without this, editing/
// publishing content and then immediately loading a page that reads it
// back (the dashboard's own "Save" -> homepage check, or a visitor
// browsing right after a publish) can race D1's replication and see
// stale/missing data — which looks exactly like "it disappeared until I
// saved again" or "until I unpublished and republished". A blog's D1
// traffic is low enough that always hitting the primary has no
// meaningful cost.
//
// The session goes on a per-request copy of env. Writing it into the shared
// env object would keep one session (and its bookmark) alive across every
// later request in this isolate. It also runs before attachSession, so the
// sign-out check (session_epoch) reads from the primary too.
app.use("*", async (c, next) => {
  const db = c.env.DB;
  if (typeof db.withSession === "function") {
    c.env = { ...c.env, DB: db.withSession("first-primary") as unknown as D1Database };
  }
  await next();
});

app.use("*", attachSession);

app.use("*", securityHeaders);
app.use("/api/*", sameOriginWrites);

// Sign-in, dashboard and unsubscribe pages are for people, not search results.
const PRIVATE_PAGES = /^\/(auth|dashboard|unsubscribe)(\/|$)/;
app.use("*", async (c, next) => {
  await next();
  if (PRIVATE_PAGES.test(new URL(c.req.url).pathname)) c.header("X-Robots-Tag", "noindex, nofollow");
});

app.route("/api/auth", authRoutes);
app.route("/api/posts", postsRoutes);
app.route("/api/tags", tagsRoutes);
app.route("/api/pages", pagesRoutes);
app.route("/api/settings", settingsRoutes);
app.route("/api/subscribers", subscribersRoutes);
app.route("/api/overview", overviewRoutes);
app.route("/api/media", mediaRoutes);
app.route("/api/backup", backupRoutes);
app.route("/", feedRoutes); // exposes /rss.xml and /sitemap.xml at the site root

const FILE_LIKE = /\.[a-z0-9]{2,6}$/i;

// llms.txt: a plain Markdown map of the site for language-model crawlers.
app.get("/llms.txt", async (c) => {
  const origin = new URL(c.req.url).origin;
  const settings = await c.env.DB.prepare("SELECT site_name, tagline, description, author_name, author_bio FROM site_settings WHERE id = 'main'").first<{
    site_name: string; tagline: string; description: string; author_name: string; author_bio: string;
  }>();
  const { results: posts } = await c.env.DB.prepare(
    "SELECT title, slug, subtitle, excerpt FROM posts WHERE status = 'published' AND published_at <= strftime('%Y-%m-%dT%H:%M:%fZ', 'now') AND noindex = 0 ORDER BY published_at DESC LIMIT 200",
  ).all<{ title: string; slug: string; subtitle: string | null; excerpt: string | null }>();
  const { results: pages } = await c.env.DB.prepare(
    "SELECT title, slug, system_key FROM pages WHERE status = 'published' AND noindex = 0 ORDER BY sort_order, title",
  ).all<{ title: string; slug: string; system_key: string | null }>();
  const clean = (v: string | null | undefined) => (v ?? "").replace(/[\r\n]+/g, " ").replace(/[\[\]]/g, "").trim();
  const lines = [
    `# ${clean(settings?.site_name) || "Journal"}`,
    "",
    `> ${clean(settings?.description) || clean(settings?.tagline) || "A personal journal."}`,
    "",
  ];
  if (settings?.author_name) lines.push(`Written by ${clean(settings.author_name)}. ${clean(settings.author_bio)}`.trim(), "");
  lines.push("## Posts", "");
  for (const p of posts) {
    const note = clean(p.subtitle || p.excerpt);
    lines.push(`- [${clean(p.title)}](${origin}/posts/${encodeURIComponent(p.slug)})${note ? `: ${note}` : ""}`);
  }
  lines.push("", "## Pages", "", `- [About](${origin}/about)`);
  for (const p of pages) lines.push(`- [${clean(p.title)}](${origin}${p.system_key ? `/${encodeURIComponent(p.slug)}` : `/p/${encodeURIComponent(p.slug)}`})`);
  lines.push("", "## Feeds", "", `- [RSS](${origin}/rss.xml)`, `- [Sitemap](${origin}/sitemap.xml)`, "");
  return c.body(lines.join("\n"), 200, {
    "Content-Type": "text/markdown; charset=utf-8",
    "Cache-Control": "public, max-age=3600",
  });
});

// robots.txt: the static file plus a Sitemap line, which must be an absolute URL (so it cannot live in the static file).
app.get("/robots.txt", async (c) => {
  const res = await c.env.ASSETS.fetch(c.req.raw);
  if (!res.ok) return res;
  const base = (await res.text()).trimEnd();
  const origin = new URL(c.req.url).origin;
  return c.body(`${base}\n\nSitemap: ${origin}/sitemap.xml\n`, 200, {
    "Content-Type": "text/plain; charset=utf-8",
    "Cache-Control": "public, max-age=3600",
  });
});

type PageMeta = { title: string; description: string; image: string | null };

const attr = (v: string) => v.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const textEsc = (v: string) => v.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

function metaTags(meta: PageMeta, origin: string, url: string, type: "website" | "article") {
  const image = meta.image && /^(https:\/\/|\/(?!\/))/.test(meta.image) ? (meta.image.startsWith("/") ? origin + meta.image : meta.image) : null;
  const tags: [string, string, string][] = [
    ["property", "og:type", type],
    ["property", "og:title", meta.title],
    ["property", "og:description", meta.description],
    ["property", "og:url", url],
    ["name", "twitter:card", image ? "summary_large_image" : "summary"],
  ];
  if (image) tags.push(["property", "og:image", image]);
  return tags.filter(([, , v]) => v).map(([k, n, v]) => `<meta ${k}="${n}" content="${attr(v)}">`).join("");
}

async function siteMeta(db: D1Database) {
  return db
    .prepare("SELECT site_name, tagline, description, default_og_image FROM site_settings WHERE id = 'main'")
    .first<{ site_name: string | null; tagline: string | null; description: string | null; default_og_image: string | null }>();
}

// The home page and post pages are rendered in the browser, so the worker tells the browser about the
// cover image up front instead of making it wait for scripts and API calls to find it. It also writes the
// title, description and share tags into the HTML, because link-preview crawlers do not run scripts.
async function withCoverPreload(
  c: Context<AppEnv>,
  coverPromise: Promise<string | null>,
  sizes: string,
  width: number,
  metaPromise: Promise<PageMeta | null>,
  type: "website" | "article",
  extraHead = "",
) {
  // The asset fetch, the cover lookup and the settings lookup run together, not one after another.
  const [res, cover, flags, meta] = await Promise.all([
    c.env.ASSETS.fetch(c.req.raw),
    coverPromise,
    getFlags(c.env.DB),
    metaPromise.catch(() => null),
  ]);
  if (!(res.headers.get("content-type") ?? "").includes("text/html")) return res;
  const tag = cover ? coverPreload(cover, flags.resizing, sizes, width) : null;
  if (!tag && !meta && !extraHead) return res;
  const url = new URL(c.req.url);
  let rewriter = new HTMLRewriter();
  if (meta) {
    rewriter = rewriter
      .on("title", { element(el) { el.setInnerContent(textEsc(meta.title), { html: true }); } })
      .on('meta[name="description"]', { element(el) { if (meta.description) el.setAttribute("content", meta.description); } });
  }
  return rewriter
    .on("head", {
      element(el) {
        if (tag) el.append(tag, { html: true });
        if (extraHead) el.append(extraHead, { html: true });
        if (meta) el.append(metaTags(meta, url.origin, url.origin + url.pathname, type), { html: true });
      },
    })
    .transform(res);
}

app.get("/", (c) =>
  withCoverPreload(
    c,
    getCover(
      c.env.DB,
      "home",
      "SELECT cover_url FROM posts WHERE status = 'published' AND published_at <= strftime('%Y-%m-%dT%H:%M:%fZ', 'now') ORDER BY featured DESC, published_at DESC LIMIT 1",
      [],
    ),
    "(min-width: 64rem) 58vw, calc(100vw - 3rem)",
    1200,
    siteMeta(c.env.DB).then((s) =>
      s ? { title: s.site_name || "Journal", description: s.description || s.tagline || "", image: s.default_og_image } : null,
    ),
    "website",
  ),
);


async function postMeta(db: D1Database, slug: string): Promise<PageMeta | null> {
  const [post, site] = await Promise.all([
    db
      .prepare(
        "SELECT title, excerpt, meta_title, meta_description, og_image, cover_url FROM posts WHERE slug = ? AND status = 'published' AND published_at <= strftime('%Y-%m-%dT%H:%M:%fZ', 'now')",
      )
      .bind(slug)
      .first<{ title: string; excerpt: string | null; meta_title: string | null; meta_description: string | null; og_image: string | null; cover_url: string | null }>(),
    siteMeta(db),
  ]);
  if (!post) return null;
  const name = site?.site_name || "Journal";
  return {
    title: `${post.meta_title || post.title} · ${name}`,
    description: post.meta_description || post.excerpt || "",
    image: post.og_image || post.cover_url || site?.default_og_image || null,
  };
}

app.get("/posts/:slug", (c) => {
  const slug = c.req.param("slug");
  // Anything that can't be a real slug skips the lookups, so junk URLs never reach the database.
  const valid = SLUG_RE.test(slug);
  return withCoverPreload(
    c,
    !valid
      ? Promise.resolve(null)
      : getCover(
          c.env.DB,
          `post:${slug}`,
          "SELECT cover_url FROM posts WHERE slug = ? AND status = 'published' AND published_at <= strftime('%Y-%m-%dT%H:%M:%fZ', 'now')",
          [slug],
        ),
    "(min-width: 80rem) 1184px, calc(100vw - 3rem)",
    1600,
    valid ? postMeta(c.env.DB, slug) : Promise.resolve(null),
    "article",
    // the page's data request starts with the HTML instead of after three rounds of scripts
    // (same URL and credentials mode as api.get in src/lib/api.ts, or the browser fetches twice)
    valid ? `<link rel="preload" href="/api/posts/by-slug/${encodeURIComponent(slug)}" as="fetch" crossorigin="use-credentials">` : "",
  );
});

app.notFound(async (c) => {
  const path = new URL(c.req.url).pathname;
  // Real API 404s stay JSON; client-side routes (a hard refresh on /archive) fall through to the
  // static assets, which serve index.html. A missing *file* (or /.well-known/ entry) must be a
  // real 404, not an HTML page pretending to be that file.
  if (path.startsWith("/api/")) return c.json({ error: "Not found" }, 404);
  const res = await c.env.ASSETS.fetch(c.req.raw);
  const isHtml = (res.headers.get("content-type") ?? "").includes("text/html");
  if (isHtml && (FILE_LIKE.test(path) || path.startsWith("/.well-known/"))) return c.text("Not found", 404);
  return res;
});
app.onError((err, c) => {
  if (err instanceof HttpError) return c.json({ error: err.message }, err.status);
  console.error(err);
  return c.json({ error: "Internal server error" }, 500);
});

export default app;
