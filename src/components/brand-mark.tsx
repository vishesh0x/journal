import { resolveColors, type Appearance } from "@shared/appearance";
import { onAccent } from "@/lib/appearance";

export function brandInitial(name: string | undefined | null): string {
  const ch = (name ?? "").trim().match(/\p{L}|\p{N}/u)?.[0] ?? "J";
  return ch.toUpperCase();
}

/** The site's mark: its first letter in the display face on the accent. Replaced by an uploaded logo when there is one. */
export function BrandMark({ name }: { name?: string | null }) {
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
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="16" fill="${accent}"/>` +
    `<text x="32" y="47" text-anchor="middle" font-family="Georgia,'Times New Roman',serif" font-weight="700" font-size="42" fill="${onAccent(accent)}">${brandInitial(name)
      .replace("&", "&amp;")
      .replace("<", "&lt;")}</text></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}
