// Same helpers as the page itself, so the preload hint requests exactly the URLs the page will ask for.
import { imageSrcSet, optimizedImageUrl } from "../../shared/image";

const esc = (v: string) => v.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");

/** A <link rel="preload"> for the LCP image, or "" when there is nothing safe to preload. */
export function coverPreload(url: string | null | undefined, resizing: boolean, sizes: string, fallbackWidth: number): string {
  if (!url) return "";
  if (!url.startsWith("/") && !/^https:\/\//i.test(url)) return "";
  const href = optimizedImageUrl(url, { width: fallbackWidth }, resizing) ?? url;
  const srcset = imageSrcSet(url, resizing);
  return `<link rel="preload" as="image" href="${esc(href)}"${
    srcset ? ` imagesrcset="${esc(srcset)}" imagesizes="${esc(sizes)}"` : ""
  } fetchpriority="high">`;
}
