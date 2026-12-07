import { Hono } from "hono";
import type { AppEnv } from "../types";
import { requireAdmin } from "../middleware/auth";
import { newId, slugify } from "../lib/content";
import { cacheControl } from "../middleware/cache";
import { orConflict } from "../lib/validate";

const app = new Hono<AppEnv>();

app.get("/", cacheControl(120), async (c) => {
  // Public list: only topics with at least one post visible on the site (drafts and scheduled posts do not count).
  const { results } = await c.env.DB.prepare(
    `SELECT id,name,slug,description,icon FROM tags t
     WHERE EXISTS (
       SELECT 1 FROM post_tags pt JOIN posts p ON p.id = pt.post_id
       WHERE pt.tag_id = t.id AND p.status = 'published' AND p.published_at <= strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
     ) ORDER BY name`,
  ).all();
  return c.json(results);
});

app.get("/admin", requireAdmin, async (c) => {
  const { results } = await c.env.DB.prepare("SELECT id,name,slug,description,icon FROM tags ORDER BY name").all();
  return c.json(results);
});

app.post("/admin", requireAdmin, async (c) => {
  const parsed = await c.req.json<{ id?: unknown; name?: unknown; description?: unknown; icon?: unknown } | null>().catch(() => null);
  const body = parsed && typeof parsed === "object" ? parsed : {};
  const id = typeof body.id === "string" && body.id ? body.id : undefined;
  const description = typeof body.description === "string" ? body.description.slice(0, 500) : null;
  // An icon is just a name from the dashboard's list, so only a short lowercase slug is accepted.
  const icon = typeof body.icon === "string" && /^[a-z0-9-]{1,40}$/.test(body.icon) ? body.icon : null;
  const name = (typeof body.name === "string" ? body.name : "").trim().slice(0, 80);
  if (!name) return c.json({ error: "Give the topic a name." }, 400);
  const slug = slugify(name);
  const clash = await c.env.DB.prepare("SELECT id FROM tags WHERE slug = ? AND id != ?").bind(slug, id ?? "").first();
  if (clash) return c.json({ error: "That topic already exists." }, 409);
  const taken = "That topic already exists.";
  if (id) {
    await orConflict(
      c.env.DB.prepare("UPDATE tags SET name=?, slug=?, description=?, icon=? WHERE id=?").bind(name, slug, description ?? null, icon, id).run(),
      taken,
    );
  } else {
    await orConflict(
      c.env.DB.prepare("INSERT INTO tags (id, name, slug, description, icon, created_at) VALUES (?, ?, ?, ?, ?, datetime('now'))")
        .bind(newId("tag"), name, slug, description ?? null, icon)
        .run(),
      taken,
    );
  }
  return c.json({ ok: true });
});

app.delete("/admin/:id", requireAdmin, async (c) => {
  await c.env.DB.prepare("DELETE FROM tags WHERE id = ?").bind(c.req.param("id")).run();
  await c.env.DB.prepare("DELETE FROM post_tags WHERE tag_id = ?").bind(c.req.param("id")).run();
  return c.json({ ok: true });
});

export default app;
