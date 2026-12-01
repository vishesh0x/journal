import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { BOOT_SCRIPT_HASH } from "../worker/middleware/security.ts";

test("the CSP hash matches the inlined theme script", () => {
  const boot = readFileSync("public/theme-boot.js", "utf8");
  const hash = `sha256-${createHash("sha256").update(boot).digest("base64")}`;
  assert.equal(BOOT_SCRIPT_HASH, hash, "theme-boot.js changed: update BOOT_SCRIPT_HASH in worker/middleware/security.ts");
});
