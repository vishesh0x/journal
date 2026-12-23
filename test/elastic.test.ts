import { test } from "node:test";
import assert from "node:assert/strict";
import { bestBreak, breakLines, canStretch, characters, place, type Glyph } from "../src/lib/elastic.ts";
import { HUES, hueStack } from "../src/lib/hues.ts";

test("words keep their order and never need more lines than asked for", () => {
  const words = [4, 9, 4, 9, 7, 6, 3, 7];
  for (let n = 1; n <= 8; n++) {
    const lines = breakLines(words, n);
    assert.ok(lines.at(-1)! < n);
    lines.forEach((l, i) => assert.ok(i === 0 || (l >= lines[i - 1] && l - lines[i - 1] <= 1)));
  }
  assert.equal(bestBreak([5, 5], 1000, 100).at(-1), 0, "a wide box keeps one line");
  assert.equal(bestBreak([5, 5], 200, 400).at(-1), 1, "a tall box uses two");
});

test("every line fills the box exactly, pulled or not", () => {
  const glyphs: Glyph[] = [0, 0, 0, 1, 1, 1].map((line) => ({ line, w: [30, 60, 90] as const, space: false }));
  for (const force of [0, 1]) {
    const { glyphs: out, rows } = place(glyphs, 800, 300, 70, { x: 100, y: 40, force }, 10, 5);
    const end = (i: number) => out[i].x + out[i].sx * (out[i].wd <= 100 ? 30 + ((out[i].wd - 75) / 25) * 30 : 60 + ((out[i].wd - 100) / 25) * 30);
    for (const i of [2, 5]) assert.ok(Math.abs(end(i) - 790) < 0.01, `right edge, force ${force}`);
    assert.ok(Math.abs(rows[1].y + rows[1].h - 300) < 0.01);
    if (force) assert.ok(rows[0].h > rows[1].h, "the line under the pointer is taller");
  }
});

test("the drawn shapes meet both edges and a comma stays on its line", () => {
  const ink = { left: 6, right: 4, drop: 20 };
  const glyphs: Glyph[] = [0, 0, 0].map((line) => ({ line, w: [50, 60, 90] as const, space: false, ink }));
  // the space that ends a line is still in the list and must not count as its last letter
  glyphs.push({ line: 0, w: [0.01, 0.01, 0.01], space: true, ink: { left: 0, right: 26, drop: 0 } });
  const { glyphs: out } = place(glyphs, 600, 100, 70, { x: 0, y: 0, force: 0 }, 0, 5);
  const adv = (g: (typeof out)[number]) => (g.wd <= 100 ? 50 + ((g.wd - 75) / 25) * 10 : 60 + ((g.wd - 100) / 25) * 30);
  assert.ok(Math.abs(out[0].x + ((ink.left * adv(out[0])) / 60) * out[0].sx) < 1.5, "left edge");
  assert.ok(Math.abs(out[2].x + adv(out[2]) * (1 - ink.right / 60) * out[2].sx - 600) < 1.5, "right edge");
  assert.ok(out[0].y + ink.drop * out[0].sy <= 100.01, "tail");
});

test("one letter is not smeared across a wide box, and joined scripts are left alone", () => {
  const { glyphs: out } = place([{ line: 0, w: [50, 70, 90], space: false }], 1200, 100, 70, { x: 0, y: 0, force: 0 }, 0, 5);
  assert.ok(out[0].sx <= out[0].sy * 2 + 0.01);
  assert.ok(canStretch("Привет, 你好 Ünï") && !canStretch("مرحبا") && !canStretch("नमस्ते"));
  assert.equal(characters("👨‍👩‍👧é").length, 2);
});

test("neighbouring bands never share a colour", () => {
  const stack = hueStack(Array.from({ length: 60 }, (_, i) => `post-${i % 7}`));
  stack.forEach((h, i) => assert.ok(HUES.includes(h) && h !== stack[i - 1]));
});
