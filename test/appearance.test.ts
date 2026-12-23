import { test } from "node:test";
import assert from "node:assert/strict";
import { DEFAULT_APPEARANCE, PALETTES, normalizeAppearance } from "../shared/appearance.ts";
import { contrastRatio, onAccent } from "../src/lib/appearance.tsx";

test("a look saved for an earlier design is set aside, but feature switches are kept", () => {
  const old = { palette: "newsprint", font_pack: "technical", dark_accent: "#ff6a1f", show_rss: false };
  for (const strict of [true, false]) {
    const a = normalizeAppearance(old, strict);
    assert.equal(a.palette, DEFAULT_APPEARANCE.palette);
    assert.equal(a.font_pack, DEFAULT_APPEARANCE.font_pack);
    assert.equal(a.dark_accent, "");
    assert.equal(a.show_rss, false);
  }
});

test("a look saved for this design is kept through a save and reload", () => {
  const chosen = { ...DEFAULT_APPEARANCE, palette: "sage", dark_accent: "#ff6a1f" };
  assert.deepEqual(normalizeAppearance(normalizeAppearance(chosen, true)), chosen);
  assert.throws(() => normalizeAppearance({ ...chosen, palette: "nope" }, true));
});

test("every palette reads at WCAG AA for text and for labels on the accent", () => {
  for (const [name, p] of Object.entries(PALETTES))
    for (const m of [p.light, p.dark]) {
      assert.ok(contrastRatio(m.ink, m.bg) >= 4.5, `${name} ink`);
      assert.ok(contrastRatio(onAccent(m.accent), m.accent) >= 4.5, `${name} on accent`);
    }
});
