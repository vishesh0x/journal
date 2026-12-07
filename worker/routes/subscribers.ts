import { Hono } from "hono";
import type { AppEnv } from "../types";
import { requireAdmin } from "../middleware/auth";
import { newId } from "../lib/content";
import { EMAIL_RE, HttpError, readJson } from "../lib/validate";
import { clientIp, hit } from "../lib/throttle";

const app = new Hono<AppEnv>();

app.post("/subscribe", async (c) => {
  const { email: raw } = await readJson<{ email?: unknown }>(c);
  const email = (typeof raw === "string" ? raw : "").trim().toLowerCase();
  const gate = await hit(c.env.DB, `subscribe:${clientIp(c)}`, 10, 3600);
  if (!gate.allowed) throw new HttpError(429, "Too many sign-ups from this address. Try again later.");
  if (!EMAIL_RE.test(email)) return c.json({ error: "Please enter a valid email address." }, 400);
  const settings = await c.env.DB.prepare("SELECT newsletter_enabled FROM site_settings WHERE id = 'main'").first<{ newsletter_enabled: number }>();
  if (settings && !settings.newsletter_enabled) return c.json({ error: "Sign-ups are closed." }, 403);

  const existing = await c.env.DB.prepare("SELECT id, status FROM subscribers WHERE email = ?")
    .bind(email)
    .first<{ id: string; status: string }>();
  // An address that unsubscribed is never switched back on from this public form: anyone could type it in,
  // and no confirmation email exists to prove it is really them. The reply is the same either way.
  if (existing) return c.json({ ok: true, message: "You’re on the list." });
  // ON CONFLICT: two sign-ups for one address at the same moment must not turn into a 500.
  await c.env.DB.prepare(
    "INSERT INTO subscribers (id, email, status, token, source, created_at) VALUES (?, ?, 'active', ?, 'site', datetime('now')) ON CONFLICT(email) DO NOTHING",
  )
    .bind(newId("sub"), email, crypto.randomUUID())
    .run();
  return c.json({ ok: true, message: "You’re on the list." });
});

app.post("/unsubscribe", async (c) => {
  const { token } = await readJson<{ token?: unknown }>(c);
  if (typeof token !== "string" || token.length > 64) return c.json({ ok: false, message: "That unsubscribe link is not valid." }, 400);
  const row = await c.env.DB.prepare("SELECT id, email FROM subscribers WHERE token = ?").bind(token).first<{
    id: string;
    email: string;
  }>();
  if (!row) return c.json({ ok: false, message: "That unsubscribe link is not valid." }, 404);
  await c.env.DB.prepare("UPDATE subscribers SET status='unsubscribed', unsubscribed_at=datetime('now') WHERE id=?")
    .bind(row.id)
    .run();
  return c.json({ ok: true, message: `${row.email} has been removed.` });
});

app.get("/admin", requireAdmin, async (c) => {
  const page = Math.max(1, Math.trunc(Number(c.req.query("page")) || 1));
  const perPage = Math.min(1000, Math.max(1, Math.trunc(Number(c.req.query("perPage")) || 50)));
  const offset = (page - 1) * perPage;
  const [{ results }, countRow] = await Promise.all([
    c.env.DB.prepare(// ISO with Z: the stored value is UTC but browsers read "YYYY-MM-DD HH:MM:SS" as local time
      "SELECT id,email,status,strftime('%Y-%m-%dT%H:%M:%SZ', created_at) AS created_at FROM subscribers ORDER BY subscribers.created_at DESC, id LIMIT ? OFFSET ?")
      .bind(perPage, offset)
      .all(),
    c.env.DB.prepare("SELECT COUNT(*) as count FROM subscribers").first<{ count: number }>(),
  ]);
  return c.json({ subscribers: results, total: countRow?.count ?? 0, page, perPage });
});

app.delete("/admin/:id", requireAdmin, async (c) => {
  await c.env.DB.prepare("DELETE FROM subscribers WHERE id = ?").bind(c.req.param("id")).run();
  return c.json({ ok: true });
});

export default app;
