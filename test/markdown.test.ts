// Run with `npm test` (Node's built-in runner; esbuild bundles the module so its dependencies resolve).
import { test } from "node:test";
import assert from "node:assert/strict";
import { renderMarkdown, extractToc, filterStyle } from "../src/lib/markdown.ts";

test("a single Enter is a line break, a blank line a new paragraph", () => {
  assert.equal(renderMarkdown("one\ntwo\n\nthree"), "<p>one<br>\ntwo</p>\n<p>three</p>");
});

test("Markdown inside an HTML box still renders", () => {
  const html = renderMarkdown("<div>\n\n  **bold** inside\n\n</div>");
  assert.match(html, /<strong>bold<\/strong>/);
});

test("a code fence inside a box keeps its lines", () => {
  const html = renderMarkdown("<div>\n  ```\n  a\n    b\n  ```\n</div>");
  assert.match(html, /<code>a\n {2}b\n<\/code>/);
});

test("indented HTML is not turned into a code block", () => {
  const html = renderMarkdown("<div>\n    <p>hi</p>\n\n    <p>there</p>\n</div>");
  assert.doesNotMatch(html, /<pre>/);
});

test("footnote links point at real ids", () => {
  const html = renderMarkdown("text[^1]\n\n[^1]: note");
  for (const [, href] of html.matchAll(/href="#([^"]+)"/g)) assert.ok(html.includes(`id="${href}"`), `missing id ${href}`);
});

test("TOC ids are the rendered heading ids", () => {
  const md = "# Intro\n\n## Intro\n\n## Setup ##\n\n## [Link](https://x.y)\n\n~~~\n## not a heading\n~~~";
  const toc = extractToc(md);
  const html = renderMarkdown(md);
  assert.deepEqual(toc.map((t) => t.text), ["Intro", "Intro", "Setup", "Link"]);
  for (const item of toc) assert.ok(html.includes(`id="${item.id}"`), `missing id ${item.id}`);
});

test("unsafe styles and scripts are removed", () => {
  assert.equal(filterStyle("color: red; background: url(x)"), "color: red");
  const html = renderMarkdown('<div onclick="x()" style="color:red"><script>alert(1)</script></div>');
  assert.doesNotMatch(html, /onclick|<script/);
});

test("a # heading in the body becomes an h2, so the page keeps one h1", () => {
  assert.match(renderMarkdown("# Java Basics"), /^<h2 id="java-basics">Java Basics<\/h2>$/);
});

test("a [!info] callout becomes a labelled box without the marker", () => {
  const html = renderMarkdown("> [!info] The short version\n> Body **text**.");
  assert.match(html, /<blockquote class="callout callout-info">/);
  assert.match(html, /<p class="callout-title">The short version<\/p>/);
  assert.match(html, /<p>Body <strong>text<\/strong>.<\/p>/);
  assert.doesNotMatch(html, /\[!info\]/);
  assert.match(renderMarkdown("> [!warning]\n> Careful."), /<p class="callout-title">Warning<\/p>/);
  assert.match(renderMarkdown("> plain quote"), /<blockquote>/);
});

test("$inline$ and $$display$$ maths render with KaTeX, also inside a table", () => {
  const md = "| Type | Range |\n| --- | --- |\n| byte | $-2^{7}$ to $2^{7} - 1$ ($-128$ to $127$) |\n\n$$\nE = mc^2\n$$";
  const html = renderMarkdown(md);
  assert.doesNotMatch(html, /\$-2\^\{7\}\$/);
  assert.match(html, /<td>[\s\S]*class="katex"/);
  assert.match(html, /class="katex-display"/);
});

test("maths cannot carry links or scripts", () => {
  const html = renderMarkdown("$\\href{javascript:alert(1)}{x}$ <code class=\"language-math\">\\url{javascript:x}</code>");
  assert.doesNotMatch(html, /href="javascript/);
});
