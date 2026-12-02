import { unified } from "unified";
import remarkParse from "remark-parse";
import remarkGfm from "remark-gfm";
import remarkBreaks from "remark-breaks";
import remarkRehype from "remark-rehype";
import rehypeRaw from "rehype-raw";
import rehypeSanitize, { defaultSchema } from "rehype-sanitize";
import rehypeSlug from "rehype-slug";
import rehypeHighlight from "rehype-highlight";
import rehypeStringify from "rehype-stringify";
import type { Element, Root } from "hast";
import { optimizedImageUrl } from "../../shared/image";
import type { Options as SanitizeSchema } from "rehype-sanitize";

// Small hand-rolled rehype plugin: marks every <img> for lazy loading and
// async decoding. Runs after rehype-sanitize (whose default allowlist
// doesn't include these attributes) so they aren't stripped back out.
function rehypeLazyImages() {
  function visit(node: Element | Root) {
    if ("tagName" in node && node.tagName === "img") {
      node.properties = { ...node.properties, loading: "lazy", decoding: "async" };
    }
    // The page title is the page's only h1; a "# Heading" in the body becomes an h2 (styled, and in the contents).
    if ("tagName" in node && node.tagName === "h1") node.tagName = "h2";
    // Task-list boxes are read-only; a label tells screen readers what each one means.
    if ("tagName" in node && node.tagName === "input" && node.properties?.type === "checkbox") {
      node.properties = { ...node.properties, ariaLabel: node.properties.checked ? "Done" : "Not done" };
    }
    for (const child of node.children ?? []) {
      if (child.type === "element") visit(child as Element);
    }
  }
  return (tree: Root) => {
    visit(tree);
  };
}

// GitHub-style callouts: "> [!info] Title" on the first line becomes a labelled box instead of a pull quote
// showing the raw marker. Types are free-form words; warning and caution get the alert colour in CSS.
function rehypeCallouts() {
  function visit(node: Element | Root) {
    for (const child of node.children ?? []) {
      if (child.type !== "element") continue;
      const el = child as Element;
      if (el.tagName === "blockquote") {
        const first = el.children.find((c): c is Element => c.type === "element");
        const text = first?.tagName === "p" ? first.children[0] : undefined;
        const m = text?.type === "text" ? /^\[!([a-z]+)\][ \t]*/i.exec(text.value) : null;
        if (first && text?.type === "text" && m) {
          const kind = m[1]!.toLowerCase();
          text.value = text.value.slice(m[0].length);
          // the rest of the marker's line is the title; without one, the type names it
          const br = first.children.findIndex((c) => c.type === "element" && (c as Element).tagName === "br");
          const titleNodes = br === -1 ? first.children.splice(0) : first.children.splice(0, br + 1).slice(0, -1);
          const lead = first.children[0];
          if (lead?.type === "text") lead.value = lead.value.replace(/^\s+/, "");
          if (lead?.type === "text" && !lead.value) first.children.shift();
          const hasTitle = titleNodes.some((n) => n.type !== "text" || n.value.trim());
          const title: Element = {
            type: "element",
            tagName: "p",
            properties: { className: ["callout-title"] },
            children: hasTitle ? titleNodes : [{ type: "text", value: kind[0]!.toUpperCase() + kind.slice(1) }],
          };
          el.properties = { ...el.properties, className: ["callout", `callout-${kind}`] };
          el.children.splice(el.children.indexOf(first), first.children.length ? 0 : 1, title);
        }
      }
      visit(el);
    }
  }
  return (tree: Root) => visit(tree);
}

// Footnote ids are prefixed by remark-rehype and again by rehype-sanitize, while their links carry only one
// prefix, so footnote links pointed nowhere. This puts the ids back to the single prefix the links use.
function rehypeFootnoteIds() {
  function visit(node: Element | Root) {
    if ("tagName" in node && typeof node.properties?.id === "string") {
      node.properties.id = node.properties.id.replace(/^(user-content-)+/, "user-content-");
    }
    for (const child of node.children ?? []) if (child.type === "element") visit(child as Element);
  }
  return (tree: Root) => visit(tree);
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
 * leading indent and the blank lines between tags, so the tags stay one block. Blank lines next to Markdown
 * text are kept (Markdown inside HTML needs them), and code fences and <pre> keep their own lines.
 * Fenced code outside HTML is never touched, and a block that never closes is left exactly as written.
 */
function tidyHtmlBlock(block: string[]): string[] {
  const isTag = (l: string) => /^\s*<\/?[a-z!]/i.test(l);
  const out: string[] = [];
  let fence: { marker: string; indent: number } | null = null;
  let inPre = false;
  block.forEach((line, k) => {
    const trimmed = line.trim();
    if (fence) {
      // code keeps its own indentation, less the indentation of its opening fence
      if (trimmed.startsWith(fence.marker)) {
        out.push(trimmed, ""); // a fence needs blank lines around it to leave the HTML block
        fence = null;
      } else out.push(line.replace(new RegExp(`^ {0,${fence.indent}}`), ""));
      return;
    }
    if (inPre) {
      out.push(line);
      if (/<\/pre>/i.test(line)) inPre = false;
      return;
    }
    const f = /^(\s*)(`{3,}|~{3,})/.exec(line);
    if (f) {
      fence = { marker: f[2]!, indent: f[1]!.length };
      if (out.length && out[out.length - 1] !== "") out.push("");
      out.push(trimmed);
      return;
    }
    if (/<pre\b/i.test(line) && !/<\/pre>/i.test(line)) inPre = true;
    if (trimmed === "") {
      if (out[out.length - 1] === "") return;
      const prev = out[out.length - 1];
      const next = block.slice(k + 1).find((l) => l.trim() !== "");
      if (prev !== undefined && prev !== "" && next !== undefined && (!isTag(prev) || !isTag(next))) out.push("");
      return;
    }
    out.push(trimmed);
  });
  return out;
}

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
        out.push(...tidyHtmlBlock(lines.slice(i, j + 1)), "");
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
const resized = (url: string, w: number) => optimizedImageUrl(url, { width: w }, true)!;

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
    // One Enter is a new line, as in any writing app; a blank line still starts a new paragraph.
    .use(remarkBreaks)
    .use(remarkRehype, { allowDangerousHtml: true })
    .use(rehypeRaw)
    .use(rehypeSafeStyle)
    .use(rehypeSanitize, sanitizeSchema)
    .use(rehypeLazyImages)
    .use(rehypeFootnoteIds)
    .use(rehypeCallouts)
    .use(resizing ? rehypeResizedImages : () => undefined)
    // Runs after sanitising, so the token classes it adds are kept. Mermaid source stays plain for the diagram renderer.
    .use(rehypeHighlight, { detect: false, plainText: ["mermaid", "text", "plain"] })
    .use(rehypeSlug)
    .use(rehypeStringify);

const processors = { plain: build(false), resized: build(true) };

export type TocItem = { id: string; text: string; depth: number };

function textOf(node: Element | Root): string {
  let text = "";
  for (const child of node.children ?? []) {
    if (child.type === "text") text += child.value;
    else if (child.type === "element") text += textOf(child as Element);
  }
  return text;
}

function tocOf(tree: Root): TocItem[] {
  const items: TocItem[] = [];
  const visit = (node: Element | Root) => {
    for (const child of node.children ?? []) {
      if (child.type !== "element") continue;
      const el = child as Element;
      if ((el.tagName === "h2" || el.tagName === "h3") && typeof el.properties?.id === "string") {
        items.push({ id: el.properties.id, text: textOf(el).trim(), depth: el.tagName === "h2" ? 2 : 3 });
      } else visit(el);
    }
  };
  visit(tree);
  return items;
}

// One render feeds both the HTML and the contents list: a post page asks for both, and rendering is the slow part.
let last: { key: string; html: string; toc: TocItem[] } | null = null;

function render(markdown: string, resizing: boolean) {
  const key = (resizing ? "1" : "0") + markdown;
  if (last?.key === key) return last;
  const processor = resizing ? processors.resized : processors.plain;
  const tree = processor.runSync(processor.parse(normalizeHtmlBlocks(markdown))) as Root;
  last = { key, html: String(processor.stringify(tree)), toc: tocOf(tree) };
  return last;
}

export function renderMarkdown(markdown: string, resizing = false): string {
  return markdown ? render(markdown, resizing).html : "";
}

/** The h2/h3 headings of the rendered post, with the exact ids rehype-slug gave them, so contents links always land. */
export function extractToc(markdown: string, resizing = false): TocItem[] {
  return markdown ? render(markdown, resizing).toc : [];
}
