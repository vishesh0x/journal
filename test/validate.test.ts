import { test } from "node:test";
import assert from "node:assert/strict";
import { cleanFields, orConflict, safeUrl } from "../worker/lib/validate.ts";

test("safeUrl rejects control characters inside a path", () => {
  assert.throws(() => safeUrl("/\t/evil.com"));
  assert.throws(() => safeUrl("/a\nb"));
  assert.throws(() => safeUrl("https://example.com/\u0000"));
  assert.equal(safeUrl("/ok/path"), "/ok/path");
  assert.equal(safeUrl("  https://example.com/a "), "https://example.com/a");
});

test("cleanFields refuses null for NOT NULL text columns but keeps it for nullable ones", () => {
  assert.throws(() => cleanFields({ title: null }, { title: "text!" }));
  assert.throws(() => cleanFields({ content_md: null }, { content_md: "long!" }));
  assert.deepEqual(cleanFields({ subtitle: null }, { subtitle: "text" }), { subtitle: null });
  assert.throws(() => cleanFields({ n: null }, { n: "int" }));
});

test("orConflict turns a UNIQUE failure into a 409 and passes other errors through", async () => {
  await assert.rejects(orConflict(Promise.reject(new Error("D1_ERROR: UNIQUE constraint failed: posts.slug")), "taken"), { status: 409 });
  await assert.rejects(orConflict(Promise.reject(new Error("boom")), "taken"), { message: "boom" });
});
