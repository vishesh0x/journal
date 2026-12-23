import { resolveColors, type Appearance } from "@shared/appearance";
import { onAccent } from "@/lib/appearance";

export function brandInitial(name: string | undefined | null): string {
  const ch = (name ?? "").trim().match(/\p{L}|\p{N}/u)?.[0] ?? "J";
  return ch.toUpperCase();
}

/** The site's mark: the uploaded logo, or its first letter on a block of colour. */
export function BrandMark({ name, logo }: { name?: string | null; logo?: string | null }) {
  if (logo) return <img src={logo} alt="" className="brand-logo" />;
  return (
    <span className="brand-mark" aria-hidden="true">
      {brandInitial(name)}
    </span>
  );
}

/** A favicon drawn from the site name and accent, as an SVG data URI. Used when no favicon has been uploaded. */
export function brandFaviconHref(name: string | undefined | null, appearance: Appearance): string {
  const accent = resolveColors(appearance).light.accent;
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="${accent}"/>` +
    `<text x="32" y="46" text-anchor="middle" font-family="'Arial Black',Arial,sans-serif" font-weight="900" font-size="40" fill="${onAccent(accent)}">${brandInitial(name)
      .replace("&", "&amp;")
      .replace("<", "&lt;")}</text></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}
