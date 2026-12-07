import { test } from "node:test";
import assert from "node:assert/strict";
import { cleanRows, type Column } from "../worker/routes/backup.ts";

const cols: Column[] = [
  { name: "id", notNull: false, hasDefault: false },
  { name: "author_id", notNull: true, hasDefault: false },
  { name: "title", notNull: true, hasDefault: true },
  { name: "slug", notNull: true, hasDefault: false },
  { name: "content_md", notNull: true, hasDefault: true },
  { name: "status", notNull: true, hasDefault: true },
  { name: "published_at", notNull: false, hasDefault: false },
];

test("restore drops nulls in NOT NULL columns that have a default", () => {
  const [row] = cleanRows("posts", [{ id: "p1", slug: "a", title: null, content_md: null }], cols, "owner");
  assert.ok(!("title" in row!) && !("content_md" in row!));
  assert.equal(row!.slug, "a");
});

test("restore refuses a null in a NOT NULL column without a default", () => {
  assert.throws(() => cleanRows("posts", [{ id: "p1", slug: null }], cols, "owner"), { status: 400 });
});

test("restore normalises published_at and refuses an invalid date", () => {
  const [row] = cleanRows("posts", [{ id: "p1", slug: "a", published_at: "2026-03-01 10:00:00Z" }], cols, "owner");
  assert.equal(row!.published_at, "2026-03-01T10:00:00.000Z");
  assert.throws(() => cleanRows("posts", [{ id: "p1", slug: "a", published_at: "nope" }], cols, "owner"), { status: 400 });
});
