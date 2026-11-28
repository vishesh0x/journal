import { unified } from "unified";
import remarkParse from "remark-parse";
import remarkGfm from "remark-gfm";
import remarkRehype from "remark-rehype";
import rehypeRaw from "rehype-raw";
import rehypeSanitize, { defaultSchema } from "rehype-sanitize";
import rehypeSlug from "rehype-slug";
import rehypeHighlight from "rehype-highlight";
import rehypeStringify from "rehype-stringify";
import GithubSlugger from "github-slugger";
import type { Element, Root } from "hast";
import type { Options as SanitizeSchema } from "rehype-sanitize";

// Small hand-rolled rehype plugin: marks every <img> for lazy loading and
// async decoding. Runs after rehype-sanitize (whose default allowlist
// doesn't include these attributes) so they aren't stripped back out.
function rehypeLazyImages() {
  function visit(node: Element | Root) {
    if ("tagName" in node && node.tagName === "img") {
      node.properties = { ...node.properties, loading: "lazy", decoding: "async" };
    }
    for (const child of node.children ?? []) {
      if (child.type === "element") visit(child as Element);
    }
  }
  return (tree: Root) => {
    visit(tree);
  };
}


/* ------------------------------------------------------------------ raw HTML in posts

   Posts may contain plain HTML (boxes, columns, a hand-made diagram). It is never trusted:
   1. rehype-raw parses it into a real tree,
   2. rehypeSafeStyle keeps only layout/colour declarations from a short allowlist and drops everything else,
   3. rehype-sanitize then removes scripts, iframes, event handlers and unsafe URLs as before.
*/

const SAFE_STYLE_PROPS = new Set([
  "display", "flex", "flex-direction", "flex-wrap", "flex-flow", "flex-grow", "flex-shrink", "flex-basis",
  "gap", "row-gap", "column-gap", "align-items", "align-content", "align-self", "justify-content", "justify-items", "justify-self",
  "grid-template-columns", "grid-template-rows", "grid-column", "grid-row", "grid-auto-flow", "place-items", "place-content",
  "padding", "padding-top", "padding-right", "padding-bottom", "padding-left",
  "margin", "margin-top", "margin-right", "margin-bottom", "margin-left",
  "border", "border-top", "border-right", "border-bottom", "border-left", "border-width", "border-style", "border-color",
  "border-radius", "border-top-left-radius", "border-top-right-radius", "border-bottom-left-radius", "border-bottom-right-radius",
  "background", "background-color", "color", "opacity",
  "font-size", "font-weight", "font-style", "line-height", "letter-spacing", "text-align", "text-decoration", "text-transform", "white-space",
  "width", "min-width", "max-width", "height", "min-height", "max-height", "box-sizing", "vertical-align",
]);

// url(), expressions, escapes, braces and anything that could load or run something are refused outright.
const UNSAFE_VALUE = /url\s*\(|image-set|expression|javascript:|@import|attr\s*\(|[<>{}\\]|!important|--(?!color-)/i;

export function filterStyle(style: string): string {
  const kept: string[] = [];
  for (const decl of style.split(";")) {
    const i = decl.indexOf(":");
    if (i < 1) continue;
    const prop = decl.slice(0, i).trim().toLowerCase();
    const value = decl.slice(i + 1).trim();
    if (!SAFE_STYLE_PROPS.has(prop) || !value || value.length > 160 || UNSAFE_VALUE.test(value)) continue;
    kept.push(`${prop}: ${value}`);
  }
  return kept.join("; ");
}

function rehypeSafeStyle() {
  function visit(node: Element | Root) {
    if ("tagName" in node && node.properties && "style" in node.properties) {
      const clean = filterStyle(String(node.properties.style ?? ""));
      if (clean) node.properties.style = clean;
      else delete node.properties.style;
    }
    for (const child of node.children ?? []) if (child.type === "element") visit(child as Element);
  }
  return (tree: Root) => visit(tree);
}

const BLOCK_TAG = /<\/?(div|section|figure|details|aside|table|ul|ol|blockquote)\b[^>]*>/gi;
const BLOCK_START = /^ {0,3}<(div|section|figure|details|aside|table)\b/i;

/**
 * Markdown ends an HTML block at the first blank line and turns 4-space-indented lines after it into code,
 * which is exactly what hand-indented, commented HTML looks like. For a balanced HTML block this removes the
 * blank lines and leading indent so it is read as one block. Fenced code is never touched, and a block that
 * never closes is left exactly as written.
 */
export function normalizeHtmlBlocks(markdown: string): string {
  const lines = markdown.split("\n");
  const out: string[] = [];
  let fence: { char: string; len: number } | null = null;
  let i = 0;
  while (i < lines.length) {
    const line = lines[i]!;
    const f = /^ {0,3}(`{3,}|~{3,})/.exec(line);
    if (f) {
      const marker = f[1]!;
      if (!fence) fence = { char: marker[0]!, len: marker.length };
      else if (marker[0] === fence.char && marker.length >= fence.len) fence = null;
      out.push(line);
      i++;
      continue;
    }
    if (!fence && BLOCK_START.test(line)) {
      let depth = 0;
      let j = i;
      let closed = false;
      for (; j < lines.length; j++) {
        const bare = lines[j]!.replace(/<!--[\s\S]*?-->/g, "");
        for (const m of bare.matchAll(BLOCK_TAG)) {
          if (m[0].endsWith("/>")) continue;
          depth += m[0].startsWith("</") ? -1 : 1;
        }
        if (depth <= 0) {
          closed = true;
          break;
        }
      }
      if (closed) {
        for (const l of lines.slice(i, j + 1)) if (l.trim() !== "") out.push(l.trim());
        out.push("");
        i = j + 1;
        continue;
      }
    }
    out.push(line);
    i++;
  }
  return out.join("\n");
}

const sanitizeSchema: SanitizeSchema = {
  ...defaultSchema,
  attributes: {
    ...defaultSchema.attributes,
    // style has already been reduced to the allowlist above, so it may pass
    "*": [...(defaultSchema.attributes?.["*"] ?? []), "style"],
  },
};

const WIDTHS = [480, 768, 1200, 1600];
const resized = (url: string, w: number) => `/cdn-cgi/image/width=${w},quality=60,format=auto${url}`;

// With Cloudflare Image Resizing on, our own uploads get a srcset so phones don't download full-size originals.
function rehypeResizedImages() {
  function visit(node: Element | Root) {
    if ("tagName" in node && node.tagName === "img") {
      const src = String(node.properties?.src ?? "");
      if (src.startsWith("/api/media/") && !/\.svg($|\?)/i.test(src)) {
        node.properties = {
          ...node.properties,
          src: resized(src, 1200),
          srcSet: WIDTHS.map((w) => `${resized(src, w)} ${w}w`).join(", "),
          sizes: "(min-width: 64rem) 720px, calc(100vw - 3rem)",
        };
      }
    }
    for (const child of node.children ?? []) if (child.type === "element") visit(child as Element);
  }
  return (tree: Root) => visit(tree);
}

const build = (resizing: boolean) =>
  unified()
    .use(remarkParse)
    .use(remarkGfm)
    .use(remarkRehype, { allowDangerousHtml: true })
    .use(rehypeRaw)
    .use(rehypeSafeStyle)
    .use(rehypeSanitize, sanitizeSchema)
    .use(rehypeLazyImages)
    .use(resizing ? rehypeResizedImages : () => undefined)
    // Runs after sanitising, so the token classes it adds are kept. Mermaid source stays plain for the diagram renderer.
    .use(rehypeHighlight, { detect: false, plainText: ["mermaid", "text", "plain"] })
    .use(rehypeSlug)
    .use(rehypeStringify);

const processors = { plain: build(false), resized: build(true) };

export function renderMarkdown(markdown: string, resizing = false): string {
  const processor = resizing ? processors.resized : processors.plain;
  if (!markdown) return "";
  return String(processor.processSync(normalizeHtmlBlocks(markdown)));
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
    .replace(/[#>*_`~-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (plain.length <= length) return plain;
  return plain.slice(0, length).replace(/\s+\S*$/, "") + "…";
}

export function slugify(input: string): string {
  const slugger = new GithubSlugger();
  const slug = slugger.slug(input || "untitled");
  return slug || "untitled";
}

export type TocItem = { id: string; text: string; depth: number };

export function extractToc(markdown: string): TocItem[] {
  const slugger = new GithubSlugger();
  const items: TocItem[] = [];
  let inFence = false;
  for (const line of markdown.split("\n")) {
    if (line.trim().startsWith("```")) {
      inFence = !inFence;
      continue;
    }
    if (inFence) continue;
    const match = /^(#{2,3})\s+(.+?)\s*$/.exec(line);
    if (!match) continue;
    const text = (match[2] ?? "").replace(/[*_`]/g, "");
    items.push({ id: slugger.slug(text), text, depth: (match[1] ?? "##").length });
  }
  return items;
}
