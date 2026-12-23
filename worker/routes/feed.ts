import { Hono } from "hono";
import type { AppEnv } from "../types";
import { cacheControl } from "../middleware/cache";

const app = new Hono<AppEnv>();

// XML 1.0 cannot carry most control characters, even escaped, so they are dropped.
export function escapeXml(value: string): string {
  return value
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

app.get("/rss.xml", cacheControl(300), async (c) => {
  const origin = new URL(c.req.url).origin;
  const settings = await c.env.DB.prepare("SELECT site_name, description FROM site_settings WHERE id='main'").first<{
    site_name: string;
    description: string;
  }>();
  const now = new Date().toISOString();
  const { results: posts } = await c.env.DB.prepare(
    `SELECT title, slug, excerpt, published_at FROM posts
     WHERE status='published' AND published_at <= ? AND noindex = 0 ORDER BY published_at DESC LIMIT 30`,
  )
    .bind(now)
    .all<{ title: string; slug: string; excerpt: string | null; published_at: string }>();

  const items = posts
    .map(
      (p) => `
    <item>
      <title>${escapeXml(p.title)}</title>
      <link>${origin}/posts/${encodeURIComponent(p.slug)}</link>
      <guid>${origin}/posts/${encodeURIComponent(p.slug)}</guid>
      <pubDate>${new Date(p.published_at).toUTCString()}</pubDate>
      ${p.excerpt ? `<description>${escapeXml(p.excerpt)}</description>` : ""}
    </item>`,
    )
    .join("");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0"><channel>
  <title>${escapeXml(settings?.site_name ?? "Journal")}</title>
  <link>${origin}</link>
  <description>${escapeXml(settings?.description ?? "")}</description>${items}
</channel></rss>`;

  return c.body(xml, 200, { "content-type": "application/xml; charset=utf-8" });
});

app.get("/sitemap.xml", cacheControl(300), async (c) => {
  const origin = new URL(c.req.url).origin;
  const now = new Date().toISOString();
  const { results: posts } = await c.env.DB.prepare(
    // sitemaps need W3C dates; updated_at is stored as "YYYY-MM-DD HH:MM:SS"
    "SELECT slug, strftime('%Y-%m-%dT%H:%M:%SZ', updated_at) AS updated_at FROM posts WHERE status='published' AND published_at <= ? AND noindex = 0",
  )
    .bind(now)
    .all<{ slug: string; updated_at: string }>();
  const { results: pages } = await c.env.DB.prepare(
    "SELECT slug, system_key, strftime('%Y-%m-%dT%H:%M:%SZ', updated_at) AS updated_at FROM pages WHERE status='published' AND noindex = 0",
  ).all<{ slug: string; system_key: string | null; updated_at: string }>();

  const staticUrls = ["", "/archive", "/about", "/colophon"];
  const urls = [
    ...staticUrls.map((path) => `<url><loc>${origin}${path}</loc></url>`),
    ...posts.map(
      (p) => `<url><loc>${origin}/posts/${encodeURIComponent(p.slug)}</loc><lastmod>${p.updated_at}</lastmod></url>`,
    ),
    ...pages.map(
      // built-in pages (privacy, terms) live at the root, as in llms.txt
      (p) => `<url><loc>${origin}${p.system_key ? "/" : "/p/"}${encodeURIComponent(p.slug)}</loc><lastmod>${p.updated_at}</lastmod></url>`,
    ),
  ].join("");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls}</urlset>`;

  return c.body(xml, 200, { "content-type": "application/xml; charset=utf-8" });
});

export default app;
