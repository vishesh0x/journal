import { test } from "node:test";
import assert from "node:assert/strict";
import { SLUG_RE, applySaveRules, makeExcerpt, slugify } from "../worker/lib/content.ts";

const NOW = "2026-12-01T10:00:00.000Z";

test("re-saving a published post with an empty date keeps the stored date", () => {
  const update: Record<string, unknown> = { status: "published", published_at: null };
  applySaveRules(update, { content_md: "x", published_at: "2026-10-01T09:00:00.000Z" }, NOW);
  assert.ok(!("published_at" in update), "must not overwrite the stored date");
});

test("first publish stamps the date", () => {
  const update: Record<string, unknown> = { status: "published", published_at: null };
  applySaveRules(update, { content_md: "x", published_at: null }, NOW);
  assert.equal(update.published_at, NOW);
});

test("an auto excerpt follows the body; a written one stays", () => {
  const old = "Old opening line.";
  const auto: Record<string, unknown> = { content_md: "New opening.", excerpt: makeExcerpt(old) };
  applySaveRules(auto, { content_md: old, published_at: null }, NOW);
  assert.equal(auto.excerpt, "New opening.");
  const own: Record<string, unknown> = { content_md: "New opening.", excerpt: "My summary" };
  applySaveRules(own, { content_md: old, published_at: null }, NOW);
  assert.equal(own.excerpt, "My summary");
});

test("excerpts drop list, footnote and task markers but keep hyphens in words", () => {
  assert.equal(makeExcerpt("- [ ] well-known task[^1]\n\n[^1]: note"), "well-known task");
});

test("a PUT with content_md but no excerpt key keeps a hand-written excerpt", () => {
  const old = "Old opening line.";
  const own: Record<string, unknown> = { content_md: "New opening." };
  applySaveRules(own, { content_md: old, excerpt: "My summary", published_at: null }, NOW);
  assert.ok(!("excerpt" in own), "must not overwrite the stored excerpt");
  const auto: Record<string, unknown> = { content_md: "New opening." };
  applySaveRules(auto, { content_md: old, excerpt: makeExcerpt(old), published_at: null }, NOW);
  assert.equal(auto.excerpt, "New opening.");
  const empty: Record<string, unknown> = { content_md: "New opening." };
  applySaveRules(empty, { content_md: old, excerpt: null, published_at: null }, NOW);
  assert.equal(empty.excerpt, "New opening.");
});

test("SLUG_RE accepts every slug github-slugger produces", () => {
  for (const title of ["コーヒー", "ʻOhana", "Café au lait", "Hello World", "a_b-c"]) {
    const slug = slugify(title);
    assert.match(slug, SLUG_RE, `${title} -> ${slug}`);
  }
  assert.doesNotMatch("a/b", SLUG_RE);
  assert.doesNotMatch("a b", SLUG_RE);
});
