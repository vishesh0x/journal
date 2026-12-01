import { createMiddleware } from "hono/factory";
import type { AppEnv } from "../types";

/**
 * Lets a shared cache (a Cloudflare Cache Rule, if one is set up) keep the response for `seconds`,
 * while browsers always revalidate: otherwise "Save" then "View" showed the browser's old copy.
 * Only use on public, unauthenticated GET routes whose data doesn't need
 * to be instantly fresh for every visitor — never on /admin routes.
 */
export function cacheControl(seconds: number) {
  return createMiddleware<AppEnv>(async (c, next) => {
    await next();
    if (c.res.status === 200) {
      c.header("Cache-Control", `public, max-age=0, s-maxage=${seconds}, must-revalidate`);
    }
  });
}
