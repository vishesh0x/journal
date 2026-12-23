import { createMiddleware } from "hono/factory";
import type { AppEnv } from "../types";
import { HttpError } from "../lib/validate";
import { getFlags } from "../lib/flags";

const MUTATING = new Set(["POST", "PUT", "PATCH", "DELETE"]);

/** Hash of public/theme-boot.js, which the build inlines into index.html (test/csp.test.ts keeps them in step). */
export const BOOT_SCRIPT_HASH = "sha256-bxrueRrFzCJfdxVIOhV/XNaYifyCiD6ShpnTIsG5Vvk=";

/** Rejects cross-site writes. SameSite=Lax already blocks the cookie; this closes the gap for odd clients. */
export const sameOriginWrites = createMiddleware<AppEnv>(async (c, next) => {
  if (MUTATING.has(c.req.method)) {
    const origin = c.req.header("Origin");
    const fetchSite = c.req.header("Sec-Fetch-Site");
    if (fetchSite === "cross-site") throw new HttpError(403, "Cross-site requests are not allowed.");
    if (origin && origin !== new URL(c.req.url).origin) throw new HttpError(403, "Cross-site requests are not allowed.");
  }
  await next();
});

export const securityHeaders = createMiddleware<AppEnv>(async (c, next) => {
  await next();
  const { pathname: path, protocol } = new URL(c.req.url);
  // On http (local development) there is no https to upgrade to: some browsers would then load nothing at all.
  const secure = protocol === "https:";
  const isApi = path.startsWith("/api/");
  const wantsHtml = (c.req.header("Accept") ?? "").includes("text/html");

  // Scripts are locked to this origin unless the owner saved an analytics snippet in Settings.
  // Cloudflare Web Analytics, when enabled on the zone, injects its own beacon; allow exactly that host.
  // The nonce is for Cloudflare's bot check: it injects an inline script and copies the nonce from this header onto it.
  let scriptSrc = `script-src 'self' '${BOOT_SCRIPT_HASH}' 'nonce-${crypto.randomUUID()}' https://static.cloudflareinsights.com`;
  let connectSrc = "connect-src 'self' https://cloudflareinsights.com";
  if (!isApi && wantsHtml && (await getFlags(c.env.DB)).analytics) {
    scriptSrc = "script-src 'self' 'unsafe-inline' https:";
    connectSrc = "connect-src 'self' https:";
  }

  c.header("X-Content-Type-Options", "nosniff");
  c.header("X-Frame-Options", "DENY");
  c.header("Referrer-Policy", "strict-origin-when-cross-origin");
  if (secure) c.header("Strict-Transport-Security", "max-age=31536000");
  c.header("Cross-Origin-Opener-Policy", "same-origin");
  c.header("Permissions-Policy", "camera=(), microphone=(), geolocation=(), payment=(), interest-cohort=()");
  if (!c.res.headers.has("Content-Security-Policy")) {
    c.header(
      "Content-Security-Policy",
      [
        "default-src 'self'",
        scriptSrc,
        "style-src 'self' 'unsafe-inline'",
        "font-src 'self'",
        "img-src 'self' data: https:",
        connectSrc,
        "object-src 'none'",
        "base-uri 'self'",
        "form-action 'self'",
        "frame-ancestors 'none'",
        ...(secure ? ["upgrade-insecure-requests"] : []),
      ].join("; "),
    );
  }
  // Anything an owner-only or session-aware route returns must never sit in a shared cache.
  if (isApi && !c.res.headers.has("Cache-Control")) c.header("Cache-Control", "no-store");
  // API data is for this site only. Images stay embeddable elsewhere (feed readers, social cards).
  if (isApi && !path.startsWith("/api/media/")) c.header("Cross-Origin-Resource-Policy", "same-origin");
});
