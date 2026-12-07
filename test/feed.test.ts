import { test } from "node:test";
import assert from "node:assert/strict";
import { escapeXml } from "../worker/routes/feed.ts";

test("escapeXml escapes markup and strips XML-illegal control characters", () => {
  assert.equal(escapeXml("a<b>&\"'"), "a&lt;b&gt;&amp;&quot;&apos;");
  assert.equal(escapeXml("a\u0000b\u0008c\u000bd\u001fe"), "abcde");
  assert.equal(escapeXml("tab\tnew\nline\r"), "tab\tnew\nline\r");
});
