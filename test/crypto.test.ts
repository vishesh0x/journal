import { test } from "node:test";
import assert from "node:assert/strict";
import { sign, verify } from "hono/jwt";
import { DUMMY_HASH, hashPassword, needsRehash, verifyPassword } from "../worker/lib/password";
import { MIN_SECRET_BYTES, SESSION_ALG, sessionSecret } from "../worker/lib/session-key";

/** Builds a hash in the pre-upgrade PBKDF2-SHA256 format, as older databases hold. */
async function legacyHash(password: string): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", salt, iterations: 100_000, hash: "SHA-256" }, key, 256);
  const hex = (b: ArrayBuffer | Uint8Array) => Buffer.from(b as ArrayBuffer).toString("hex");
  return `pbkdf2:100000:${hex(salt)}:${hex(bits)}`;
}

test("new password hashes use PBKDF2-SHA512 with a 256-bit salt and 512-bit key", async () => {
  const h = await hashPassword("correct horse battery staple");
  const [scheme, iter, salt, key] = h.split(":");
  assert.equal(scheme, "pbkdf2-sha512");
  assert.equal(iter, "100000");
  assert.equal(salt!.length, 64);
  assert.equal(key!.length, 128);
  assert.equal(await verifyPassword("correct horse battery staple", h), true);
  assert.equal(await verifyPassword("wrong", h), false);
  assert.equal(needsRehash(h), false);
});

test("legacy SHA-256 hashes still verify and are flagged for upgrade", async () => {
  const h = await legacyHash("hunter2hunter2");
  assert.equal(await verifyPassword("hunter2hunter2", h), true);
  assert.equal(await verifyPassword("nope", h), false);
  assert.equal(needsRehash(h), true);
});

test("malformed or tampered hashes are rejected", async () => {
  const h = await hashPassword("pw-12345678");
  const [s, i, salt, key] = h.split(":");
  assert.equal(await verifyPassword("pw-12345678", `${s}:1000:${salt}:${key}`), false);
  assert.equal(await verifyPassword("pw-12345678", `${s}:${i}:${salt!.slice(2)}:${key}`), false);
  assert.equal(await verifyPassword("pw-12345678", `md5:${i}:${salt}:${key}`), false);
  assert.equal(await verifyPassword("anything", DUMMY_HASH), false);
});

test("session secret must be at least 256 bits", () => {
  assert.throws(() => sessionSecret("short"));
  assert.throws(() => sessionSecret(undefined));
  const ok = "x".repeat(MIN_SECRET_BYTES);
  assert.equal(sessionSecret(ok), ok);
});

test("sessions are signed with HMAC-SHA-512 and old HS256 tokens are refused", async () => {
  const secret = sessionSecret("k".repeat(48));
  const payload = { sub: "user_1", ep: 0, exp: Math.floor(Date.now() / 1000) + 60 };
  const token = await sign(payload, secret, SESSION_ALG);
  assert.equal(JSON.parse(Buffer.from(token.split(".")[0]!, "base64url").toString()).alg, "HS512");
  assert.equal((await verify(token, secret, SESSION_ALG)).sub, "user_1");
  const old = await sign(payload, secret, "HS256");
  await assert.rejects(verify(old, secret, SESSION_ALG));
});
