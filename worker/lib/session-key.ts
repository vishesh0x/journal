// Session tokens are signed and verified by this Worker alone, so a symmetric
// MAC is the right tool: HMAC is not broken by Shor's algorithm, and Grover's
// speed-up is cancelled by a 256-bit key. A post-quantum signature (ML-DSA)
// would add ~2.4–3.3 KB to every cookie for no extra security here.
// CNSA 2.0 asks for the SHA-384/512 family, hence HMAC-SHA-512.

export const SESSION_ALG = "HS512" as const;

/** 256 bits: the minimum key strength that stays at 128-bit security against a quantum search. */
export const MIN_SECRET_BYTES = 32;

/** Returns the signing secret, refusing one too short to be quantum-safe. */
export function sessionSecret(secret: string | undefined): string {
  const bytes = new TextEncoder().encode(secret ?? "").length;
  if (bytes < MIN_SECRET_BYTES) {
    throw new Error(
      `SESSION_SECRET must be at least ${MIN_SECRET_BYTES} bytes of random data (got ${bytes}). ` +
        "Generate one with: openssl rand -base64 48",
    );
  }
  return secret!;
}
