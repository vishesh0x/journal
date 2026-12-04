// bcrypt/argon2 native bindings don't run on Workers. PBKDF2 via the
// built-in Web Crypto API (crypto.subtle) is fully supported on the
// Workers runtime and needs no dependency.
//
// Post-quantum posture: password hashing is symmetric, so quantum computers
// only offer Grover's quadratic speed-up. Following CNSA 2.0 we use the
// SHA-512 family, a 256-bit salt and a 512-bit derived key, which keeps a
// comfortable margin even against a quantum-accelerated search.
// Hashes stored in the older PBKDF2-SHA256 format still verify, and are
// upgraded to the current format the next time the owner signs in.

// Workers cap PBKDF2 at 100,000 iterations regardless of the hash.
const ITERATIONS = 100_000;
const SALT_BYTES = 32;
const KEY_BITS = 512;

const CURRENT = "pbkdf2-sha512";
const LEGACY = "pbkdf2"; // PBKDF2-HMAC-SHA256, 16-byte salt, 256-bit key

type Scheme = { hash: "SHA-512" | "SHA-256"; saltHex: number; keyBits: number };
const SCHEMES: Record<string, Scheme> = {
  [CURRENT]: { hash: "SHA-512", saltHex: SALT_BYTES * 2, keyBits: KEY_BITS },
  [LEGACY]: { hash: "SHA-256", saltHex: 32, keyBits: 256 },
};

function toHex(buf: ArrayBuffer | Uint8Array): string {
  const bytes = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function fromHex(hex: string): Uint8Array {
  const bytes = new Uint8Array(hex.length / 2);
  for (let i = 0; i < bytes.length; i++) bytes[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  return bytes;
}

async function deriveBits(password: string, salt: Uint8Array, scheme: Scheme): Promise<ArrayBuffer> {
  const keyMaterial = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, [
    "deriveBits",
  ]);
  return crypto.subtle.deriveBits(
    { name: "PBKDF2", salt: salt as BufferSource, iterations: ITERATIONS, hash: scheme.hash },
    keyMaterial,
    scheme.keyBits,
  );
}

export async function hashPassword(password: string): Promise<string> {
  const scheme = SCHEMES[CURRENT]!;
  const salt = crypto.getRandomValues(new Uint8Array(SALT_BYTES));
  const derived = await deriveBits(password, salt, scheme);
  return `${CURRENT}:${ITERATIONS}:${toHex(salt)}:${toHex(derived)}`;
}

/** A well-formed hash that never matches. Verified when the email is unknown so both outcomes cost the same time. */
export const DUMMY_HASH = `${CURRENT}:${ITERATIONS}:${"0".repeat(SALT_BYTES * 2)}:${"0".repeat(KEY_BITS / 4)}`;

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const parts = stored.split(":");
  if (parts.length !== 4) return false;
  const scheme = SCHEMES[parts[0]!];
  if (!scheme) return false;
  // Ignore any other stored iteration count rather than trust it.
  if (Number(parts[1]) !== ITERATIONS) return false;
  if (parts[2]!.length !== scheme.saltHex || !/^[0-9a-f]+$/.test(parts[2]!)) return false;
  if (parts[3]!.length !== scheme.keyBits / 4) return false;
  const derived = await deriveBits(password, fromHex(parts[2]!), scheme);
  const actual = toHex(derived);
  let diff = 0;
  for (let i = 0; i < actual.length; i++) diff |= actual.charCodeAt(i) ^ parts[3]!.charCodeAt(i);
  return diff === 0;
}

/** True when a stored hash uses an older scheme and should be replaced after a successful sign-in. */
export function needsRehash(stored: string): boolean {
  return !stored.startsWith(`${CURRENT}:`);
}
