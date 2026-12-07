import { test } from "node:test";
import assert from "node:assert/strict";
import { safeUrl } from "../worker/lib/validate.ts";

test("safeUrl rejects control characters inside a path", () => {
  assert.throws(() => safeUrl("/\t/evil.com"));
  assert.throws(() => safeUrl("/a\nb"));
  assert.throws(() => safeUrl("https://example.com/\u0000"));
  assert.equal(safeUrl("/ok/path"), "/ok/path");
  assert.equal(safeUrl("  https://example.com/a "), "https://example.com/a");
});
