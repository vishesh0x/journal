import { useEffect } from "react";
import { useAppearance } from "./appearance";

function setMetaTag(name: string, content: string, attr: "name" | "property" = "name") {
  if (!content) return;
  let tag = document.querySelector<HTMLMetaElement>(`meta[${attr}="${name}"]`);
  if (!tag) {
    tag = document.createElement("meta");
    tag.setAttribute(attr, name);
    document.head.appendChild(tag);
  }
  tag.setAttribute("content", content);
}

function setLinkTag(rel: string, href: string) {
  let tag = document.querySelector<HTMLLinkElement>(`link[rel="${rel}"]`);
  if (!tag) {
    tag = document.createElement("link");
    tag.setAttribute("rel", rel);
    document.head.appendChild(tag);
  }
  tag.setAttribute("href", href);
}

function removeMetaTag(name: string, attr: "name" | "property" = "name") {
  document.querySelector(`meta[${attr}="${name}"]`)?.remove();
}

function removeLinkTag(rel: string) {
  document.querySelector(`link[rel="${rel}"]`)?.remove();
}

// The worker writes og:url, og:type and twitter:card for the URL the visitor first loaded. After a client-side
// navigation they describe the wrong page, so they are dropped.
const initialPath = typeof window === "undefined" ? "" : window.location.pathname;

function removeMatching(selector: string) {
  document.head.querySelectorAll(selector).forEach((el) => el.remove());
}

/**
 * Sets document.title, description/og meta tags, the robots noindex tag,
 * and a canonical link for the current page. Pass `noindex: true` to add
 * <meta name="robots" content="noindex">; omit/false removes it (so
 * navigating from a noindex'd page to a normal one doesn't leave it stuck).
 */
export function useDocumentMeta(meta: {
  title?: string | null;
  description?: string | null;
  image?: string | null;
  noindex?: boolean | number | null;
  canonicalUrl?: string | null;
  /** Use the title exactly as given (the home page), without " · <site name>". */
  bare?: boolean;
}) {
  const siteName = useAppearance().settings?.site_name;
  // Same format as the worker writes into the HTML (worker/index.ts): "<title> · <site name>".
  const title = meta.title && siteName && !meta.bare ? `${meta.title} · ${siteName}` : meta.title;
  useEffect(() => {
    if (title) document.title = title;

    // Tags a page leaves out are removed, so the previous page's description or image never lingers.
    if (meta.description) {
      setMetaTag("description", meta.description);
      setMetaTag("og:description", meta.description, "property");
    } else {
      removeMetaTag("description");
      removeMetaTag("og:description", "property");
    }
    if (title) setMetaTag("og:title", title, "property");
    else removeMetaTag("og:title", "property");
    if (meta.image) setMetaTag("og:image", meta.image, "property");
    else removeMetaTag("og:image", "property");
    if (window.location.pathname !== initialPath) {
      removeMatching('meta[property="og:url"], meta[property="og:type"], meta[name^="twitter:"]');
    }

    if (meta.noindex) {
      setMetaTag("robots", "noindex, nofollow");
    } else {
      removeMetaTag("robots");
    }

    if (meta.canonicalUrl) {
      setLinkTag("canonical", meta.canonicalUrl);
    } else {
      removeLinkTag("canonical");
    }
  }, [title, meta.description, meta.image, meta.noindex, meta.canonicalUrl]);
}
