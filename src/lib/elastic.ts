/** The maths behind <Elastic>: how words fill a box. No DOM here, so it can be tested. */

/** Advance widths of one glyph at font-size 100, with the font set 75%, 100% and 125% wide (all Mona Sans has). */
export type Widths = readonly [number, number, number];
/** Empty room beside the drawn shape, and how far it hangs below the baseline, all at font-size 100. fit shrinks tall emoji to capital height. */
export type Ink = { left: number; right: number; drop: number; fit?: number };
export type Glyph = { line: number; w: Widths; space: boolean; ink?: Ink };
export type Pull = { x: number; y: number; force: number };
export type Placed = { x: number; y: number; sx: number; sy: number; wd: number };
export type Row = { y: number; h: number };

/** Splits words over n lines so that the lines are as even as possible. Returns each word's line. */
export function breakLines(words: number[], n: number): number[] {
  const goal = (words.reduce((a, b) => a + b, 0) + words.length - n) / n;
  // best[k][i]: the least uneven way to set the words from i onwards on k lines
  const best = Array.from({ length: n + 1 }, () => words.map(() => ({ cost: Infinity, end: 0 })).concat({ cost: Infinity, end: 0 }));
  best[0][words.length].cost = 0;
  for (let k = 1; k <= n; k++)
    for (let i = 0; i < words.length; i++)
      for (let end = i + 1, len = -1; end <= words.length; end++) {
        len += words[end - 1] + 1;
        const cost = (len - goal) ** 2 + best[k - 1][end].cost;
        if (cost < best[k][i].cost) best[k][i] = { cost, end };
      }
  const out: number[] = [];
  for (let k = n, i = 0, line = 0; k > 0; k--, line++) {
    const { end } = best[k][i];
    while (i < end) out[i++] = line;
  }
  return out;
}

/** The line count whose letters come out closest to a natural shape in a w by h box. */
export function bestBreak(words: number[], w: number, h: number): number[] {
  let best: number[] = words.map(() => 0);
  let bestScore = Infinity;
  for (let n = 1; n <= Math.min(words.length, 9); n++) {
    const lines = breakLines(words, n);
    const count = lines.at(-1)! + 1;
    const lens = Array.from({ length: count }, (_, i) => words.reduce((s, len, k) => (lines[k] === i ? s + len + 1 : s), -1));
    const score = lens.reduce((s, len) => s + Math.log(w / len / (h / count) / 0.66) ** 2, 0) / count;
    if (score < bestScore) [best, bestScore] = [lines, score];
  }
  return best;
}

/** The font width (75 to 125) that gives a glyph this advance, and the advance it really gets. */
function widthFor(u: number, [a, b, c]: Widths): [number, number] {
  if (u <= a || a >= c) return a >= c ? [100, b] : [75, a];
  if (u >= c) return [125, c];
  return u < b ? [75 + (25 * (u - a)) / (b - a), u] : [100 + (25 * (u - b)) / (c - b), u];
}

const near = (d: number, reach: number) => Math.exp(-((d / reach) ** 2));

/** Places every glyph so that each line fills the box exactly. The pull makes nearby letters and lines swell. */
export function place(glyphs: Glyph[], w: number, h: number, cap: number, pull: Pull, padX: number, padY: number): { glyphs: Placed[]; rows: Row[] } {
  const count = glyphs.length ? glyphs.at(-1)!.line + 1 : 0;
  const grow = Array.from({ length: count }, (_, i) => 1 + pull.force * 0.4 * near(pull.y - (h * (i + 0.5)) / count, Math.max(h * 0.24, 60)));
  const total = grow.reduce((s, g) => s + g, 0);
  const rows: Row[] = [];
  const out: Placed[] = [];
  let y = 0;
  for (let i = 0; i < count; i++) {
    const rowH = (h * grow[i]) / total;
    rows.push({ y, h: rowH });
    const line = glyphs.filter((g) => g.line === i);
    const sy = Math.max(1, rowH - 2 * padY) / cap;
    const natural = line.reduce((s, g) => s + g.w[1], 0);
    // a one-letter line stops at twice its widest shape: past that it is a smear, not a letter
    const full = Math.max(1, Math.min(w - 2 * padX, line.reduce((s, g) => s + g.w[2], 0) * sy * 2));
    let inner = full;
    let at = 0;
    const want = line.map((g) => {
      const mid = padX + ((at + g.w[1] / 2) / natural) * inner;
      at += g.w[1];
      return g.w[1] * (1 + (g.space ? 0 : pull.force * 0.8 * near(pull.x - mid, Math.max(inner * 0.13, 50))));
    });
    const sum = want.reduce((s, v) => s + v, 0);
    let x = padX;
    // the drawn shapes meet the edges, not the empty room the font leaves beside them
    const room = (g: Glyph | undefined, side: "left" | "right") => (g ? (((g.ink?.[side] ?? 0) / g.w[1]) * want[line.indexOf(g)] * full) / sum : 0);
    const drawn = line.filter((g) => !g.space);
    const left = room(drawn[0], "left");
    x -= left;
    inner += left + room(drawn.at(-1), "right");
    line.forEach((g, k) => {
      const target = (want[k] / sum) * inner;
      const [wd, advance] = widthFor(target / sy, g.w);
      // a comma is lifted so its tail stays on its own line
      const tall = sy * (g.ink?.fit ?? 1);
      const lift = g.ink?.fit ? g.ink.drop * tall : Math.max(0, (g.ink?.drop ?? 0) * sy - padY);
      out.push({ x, y: y + rowH - padY - lift, sx: target / advance, sy: tall, wd });
      x += target;
    });
    y += rowH;
  }
  return { glyphs: out, rows };
}

// Joined and stacking scripts (Arabic, Hebrew, Devanagari, Thai and their neighbours) fall apart when set letter by letter.
const JOINED = /[\u0590-\u109f\u1780-\u17ff\ufb1d-\ufefc]/;
export const canStretch = (text: string) => !JOINED.test(text);

/** What a reader sees as single characters: a family emoji or an accented letter stays in one piece. */
export const characters = (text: string) => Array.from(new Intl.Segmenter().segment(text), (s) => s.segment);
