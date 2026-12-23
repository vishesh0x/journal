import { Hono, type Context } from "hono";
import { setCookie, deleteCookie } from "hono/cookie";
import { sign } from "hono/jwt";
import type { AppEnv } from "../types";
import { DUMMY_HASH, hashPassword, needsRehash, verifyPassword } from "../lib/password";
import { SESSION_ALG, sessionSecret } from "../lib/session-key";
import { newId } from "../lib/content";
import { SESSION_COOKIE } from "../middleware/auth";
import { EMAIL_RE, HttpError, readJson, safeEqual } from "../lib/validate";
import { clear, clientIp, hit } from "../lib/throttle";

const app = new Hono<AppEnv>();

const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days

async function setSessionCookie(c: Context<AppEnv>, userId: string, isAdmin: boolean, epoch: number) {
  const iat = Math.floor(Date.now() / 1000);
  const token = await sign({ sub: userId, isAdmin, ep: epoch, iat, exp: iat + SESSION_TTL_SECONDS }, sessionSecret(c.env.SESSION_SECRET), SESSION_ALG);
  setCookie(c, SESSION_COOKIE, token, {
    httpOnly: true,
    secure: true,
    sameSite: "Lax",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  });
}

// Registers the very first user as admin. Once any user exists, this
// route refuses further sign-ups (mirrors the original "claimOwnership":
// first person to sign in becomes admin, everyone else gets nothing).
// If you want a real multi-user model, replace this with an invite flow.

app.post("/register", async (c) => {
  // Counted before the setup code is checked, so wrong codes can't be guessed at full speed.
  const gate = await hit(c.env.DB, `register:${clientIp(c)}`, 5, 3600);
  if (!gate.allowed) throw new HttpError(429, "Too many attempts. Try again later.");
  const { email, password, setupToken } = await readJson<{ email?: string; password?: string; setupToken?: string }>(c);
  if (c.env.SETUP_TOKEN && !(typeof setupToken === "string" && (await safeEqual(setupToken, c.env.SETUP_TOKEN)))) {
    return c.json({ error: "The setup code is missing or wrong." }, 403);
  }
  if (typeof email !== "string" || !EMAIL_RE.test(email.trim()) || typeof password !== "string" || password.length < 8 || password.length > 128) {
    return c.json({ error: "A valid email and a password of 8 to 128 characters are required." }, 400);
  }
  const { results: existing } = await c.env.DB.prepare("SELECT id FROM users LIMIT 1").all();
  if (existing.length > 0) {
    return c.json({ error: "Registration is closed. This site already has an owner." }, 403);
  }
  const id = newId("user");
  const passwordHash = await hashPassword(password);
  try {
    // Inserts only while the table is still empty, so two simultaneous requests can't both create an owner.
    const result = await c.env.DB.prepare(
      "INSERT INTO users (id, email, password_hash, is_admin, created_at) SELECT ?, ?, ?, 1, datetime('now') WHERE NOT EXISTS (SELECT 1 FROM users)",
    )
      .bind(id, email.trim().toLowerCase(), passwordHash)
      .run();
    if (!result.meta.changes) return c.json({ error: "Registration is closed. This site already has an owner." }, 403);
  } catch (err) {
    // Most likely a UNIQUE constraint hit (e.g. a near-simultaneous
    // registration). Either way, someone already owns this site now.
    console.error(err);
    return c.json({ error: "Registration is closed. This site already has an owner." }, 403);
  }
  await setSessionCookie(c, id, true, 0);
  return c.json({ ok: true, isAdmin: true });
});

app.post("/login", async (c) => {
  const { email, password } = await readJson<{ email?: string; password?: string }>(c);
  if (typeof email !== "string" || typeof password !== "string" || !email || !password || password.length > 128) {
    return c.json({ error: "Email and password are required." }, 400);
  }
  const normalised = email.trim().toLowerCase().slice(0, 320);
  const ip = clientIp(c);
  // The strict limit is per email *and* address, so a stranger failing on purpose can't lock the owner out.
  // The email-wide limit is far higher: it only slows a brute force spread over many addresses.
  const pairKey = `login:pair:${normalised}:${ip}`;
  const emailKey = `login:email:${normalised}`;
  const results = await Promise.all([hit(c.env.DB, `login:ip:${ip}`, 20, 900), hit(c.env.DB, pairKey, 8, 900), hit(c.env.DB, emailKey, 100, 900)]);
  if (results.some((r) => !r.allowed)) {
    c.header("Retry-After", String(Math.max(...results.map((r) => r.retryAfter))));
    throw new HttpError(429, "Too many sign-in attempts. Wait a few minutes and try again.");
  }
  const row = await c.env.DB.prepare("SELECT id, password_hash, is_admin, session_epoch FROM users WHERE email = ?")
    .bind(normalised)
    .first<{ id: string; password_hash: string; is_admin: number; session_epoch: number }>();
  const ok = await verifyPassword(password, row?.password_hash ?? DUMMY_HASH);
  if (!row || !ok) return c.json({ error: "Invalid email or password." }, 401);
  await Promise.all([clear(c.env.DB, pairKey), clear(c.env.DB, emailKey)]);
  // Hashes from before the SHA-512 upgrade are replaced now that we briefly hold the plain password.
  if (needsRehash(row.password_hash)) {
    await c.env.DB.prepare("UPDATE users SET password_hash = ? WHERE id = ?").bind(await hashPassword(password), row.id).run();
  }
  await setSessionCookie(c, row.id, Boolean(row.is_admin), row.session_epoch);
  return c.json({ ok: true, isAdmin: Boolean(row.is_admin) });
});

app.post("/logout", async (c) => {
  // Bumping the epoch invalidates every token issued so far, not just this browser's cookie.
  const userId = c.get("userId");
  if (userId) await c.env.DB.prepare("UPDATE users SET session_epoch = session_epoch + 1 WHERE id = ?").bind(userId).run();
  deleteCookie(c, SESSION_COOKIE, { path: "/", secure: true });
  return c.json({ ok: true });
});

// Signed out is a normal answer here, not an error: a 401 would show up red in every visitor's console on /auth.
app.get("/me", (c) => {
  return c.json({ userId: c.get("userId") ?? null, isAdmin: c.get("isAdmin") ?? false });
});

// Lets the frontend know whether to show "Create the first admin account"
// or a normal login form.
app.get("/bootstrap-status", async (c) => {
  const { results } = await c.env.DB.prepare("SELECT id FROM users LIMIT 1").all();
  return c.json({ needsBootstrap: results.length === 0, needsSetupToken: Boolean(c.env.SETUP_TOKEN) });
});

export default app;
