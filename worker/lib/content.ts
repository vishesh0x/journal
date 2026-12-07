import GithubSlugger from "github-slugger";

/** Matches every address slugify() can produce, including accented and non-Latin letters. */
export const SLUG_RE = /^[\p{Ll}\p{Lo}\p{N}\p{M}_-]{1,200}$/u;

export function slugify(input: string): string {
  const slugger = new GithubSlugger();
  const slug = slugger.slug(input || "untitled");
  return slug || "untitled";
}

export function readingMinutes(markdown: string): number {
  const words = markdown.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 200));
}

export function makeExcerpt(markdown: string, length = 180): string {
  const plain = markdown
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/^\[\^[^\]]+\]:.*$/gm, " ")
    .replace(/\[\^[^\]]+\]/g, "")
    .replace(/^\s*(?:[-+*]|\d+[.)]|[-*_]{3,})(?:\s+\[[ xX]\])?(?:\s+|$)/gm, " ")
    .replace(/[#>*_`~]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (plain.length <= length) return plain;
  return plain.slice(0, length).replace(/\s+\S*$/, "") + "…";
}

export function newId(prefix: string): string {
  return `${prefix}_${crypto.randomUUID()}`;
}

/**
 * What the server decides on every post save, given the cleaned patch and the stored row (mutates `update`):
 * - the reading time follows the body;
 * - an empty excerpt, or one still equal to the text generated from the old body, follows the new body;
 * - an empty date means "keep the stored one": an editor that never saw the date set on publish must not wipe it,
 *   which would hide a published post everywhere (public queries need published_at <= now);
 * - publishing a post that never had a date stamps it with `now`.
 */
export function applySaveRules(
  update: Record<string, unknown>,
  current: { content_md: string; excerpt?: string | null; published_at: string | null },
  now: string,
) {
  if (typeof update.content_md === "string") {
    update.reading_minutes = readingMinutes(update.content_md);
    // No `excerpt` key in the patch means the stored one stays in force; only regenerate an empty or automatic one.
    const effective = "excerpt" in update ? update.excerpt : current.excerpt;
    if (!effective || effective === makeExcerpt(current.content_md)) update.excerpt = makeExcerpt(update.content_md);
  }
  if ("published_at" in update && !update.published_at) delete update.published_at;
  if (update.status === "published" && !update.published_at && !current.published_at) update.published_at = now;
}
