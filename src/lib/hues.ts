/** The six loud colours, in an order where neighbours always differ clearly. Each has a .hue-* class with its own ink. */
export const HUES = ["cobalt", "mustard", "coal", "orange", "steel", "forest"] as const;

export function hash(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) h = Math.imul(h ^ input.charCodeAt(i), 16777619);
  // mix the high bits down: similar slugs must not land on the same colour
  h ^= h >>> 15;
  h = Math.imul(h, 2246822507);
  return (h ^ (h >>> 13)) >>> 0;
}

/** For bands, banners and menu links: coal would melt into the nav bar and into the dark page. */
export const BRIGHT = HUES.filter((h) => h !== "coal");

/** A post keeps its colour everywhere. */
export const hueOf = (seed: string) => BRIGHT[hash(seed) % BRIGHT.length];

/** The same colours for a stack of bands, moved on where a colour was used in the last two bands. */
export function hueStack(seeds: string[]) {
  const out: (typeof HUES)[number][] = [];
  for (const seed of seeds) {
    let i = hash(seed) % BRIGHT.length;
    while (out.slice(-2).includes(BRIGHT[i])) i = (i + 1) % BRIGHT.length;
    out.push(BRIGHT[i]);
  }
  return out;
}
