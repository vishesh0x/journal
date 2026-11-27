// One definition of "how the site looks and which features are on", shared by the Worker
// (which validates what the dashboard saves) and the frontend (which applies it).
// Keep this file free of imports so both builds can use it.

export type Mode = { bg: string; ink: string; accent: string };
export type PaletteDef = { label: string; note: string; light: Mode; dark: Mode };

export const PALETTES = {
  ember: {
    label: "Ember",
    note: "Bone paper, warm graphite, one orange spark.",
    light: { bg: "#fffefb", ink: "#271503", accent: "#de4c00" },
    dark: { bg: "#070d09", ink: "#fffefb", accent: "#ff6a1f" },
  },
  blush: {
    label: "Blush paper",
    note: "Rose-tinted broadsheet with an electric blue.",
    light: { bg: "#f1e9e7", ink: "#14100f", accent: "#0058fe" },
    dark: { bg: "#15100f", ink: "#f1e9e7", accent: "#7aa2ff" },
  },
  sage: {
    label: "Sage",
    note: "Quiet greens for long-form reading.",
    light: { bg: "#f1f0e8", ink: "#17261d", accent: "#2f6f4e" },
    dark: { bg: "#0c1410", ink: "#edf0e6", accent: "#7ccf9d" },
  },
  midnight: {
    label: "Midnight",
    note: "Cool ink with an ultraviolet accent.",
    light: { bg: "#f3f4fb", ink: "#0f1230", accent: "#5b3df5" },
    dark: { bg: "#090a1c", ink: "#eceeff", accent: "#a79bff" },
  },
  newsprint: {
    label: "Newsprint",
    note: "Pure black and off-white. No colour at all.",
    light: { bg: "#f7f7f5", ink: "#0b0b0b", accent: "#0b0b0b" },
    dark: { bg: "#0b0b0b", ink: "#f2f2f0", accent: "#f2f2f0" },
  },
} as const satisfies Record<string, PaletteDef>;

export type PaletteKey = keyof typeof PALETTES;

export const ENUMS = {
  palette: Object.keys(PALETTES) as PaletteKey[],
  font_pack: ["editorial", "literary", "technical"] as const,
  radius: ["sharp", "soft", "round"] as const,
  nav_style: ["floating", "bar"] as const,
  home_layout: ["magazine", "grid", "list"] as const,
};

export const DEFAULT_APPEARANCE = {
  // look
  palette: "ember" as PaletteKey,
  light_bg: "",
  light_ink: "",
  light_accent: "",
  dark_bg: "",
  dark_ink: "",
  dark_accent: "",
  font_pack: "editorial" as (typeof ENUMS.font_pack)[number],
  radius: "soft" as (typeof ENUMS.radius)[number],
  nav_style: "floating" as (typeof ENUMS.nav_style)[number],
  home_layout: "magazine" as (typeof ENUMS.home_layout)[number],
  grain: false,
  // visitors
  theme_toggle: true,
  show_search: true,
  show_archive: true,
  show_rss: true,
  back_to_top: true,
  // home page
  show_featured: true,
  show_ticker: true,
  show_topics: true,
  show_author_card: true,
  show_excerpts: true,
  show_reading_time: true,
  show_cover_art: true,
  // posts
  post_progress: true,
  post_toc: true,
  post_share: true,
  post_related: true,
  post_author_box: true,
  // motion
  animations: true,
  anim_hero_text: true,
  anim_reveal: true,
  anim_page_transitions: true,
  anim_ticker: true,
  anim_hover: true,
  anim_cursor: false,
};

export type Appearance = typeof DEFAULT_APPEARANCE;
export type AppearanceKey = keyof Appearance;

const HEX = /^#[0-9a-fA-F]{6}$/;
const COLOR_KEYS = ["light_bg", "light_ink", "light_accent", "dark_bg", "dark_ink", "dark_accent"] as const;

/**
 * Turns anything into a complete, valid Appearance.
 * strict = true (the Worker): throws an Error with a readable message on a bad value.
 * strict = false (the frontend, stored data): bad or missing values fall back to defaults.
 */
export function normalizeAppearance(input: unknown, strict = false): Appearance {
  const isObject = Boolean(input) && typeof input === "object" && !Array.isArray(input);
  if (strict && !isObject) throw new Error("Appearance settings must be an object.");
  const src: Record<string, unknown> = isObject ? (input as Record<string, unknown>) : {};
  const out: Record<string, unknown> = { ...DEFAULT_APPEARANCE };
  for (const key of Object.keys(DEFAULT_APPEARANCE) as AppearanceKey[]) {
    if (!(key in src)) continue;
    const value = src[key];
    const fallback = DEFAULT_APPEARANCE[key];
    if (typeof fallback === "boolean") {
      if (typeof value === "boolean") out[key] = value;
      else if (value === 1 || value === 0) out[key] = value === 1;
      else if (strict) throw new Error(`${key} must be on or off.`);
    } else if ((COLOR_KEYS as readonly string[]).includes(key)) {
      if (value === "" || value === null || value === undefined) out[key] = "";
      else if (typeof value === "string" && HEX.test(value)) out[key] = value.toLowerCase();
      else if (strict) throw new Error(`${key} must be a 6-digit hex colour like #de4c00.`);
    } else {
      const allowed = (ENUMS as Record<string, readonly string[]>)[key];
      if (typeof value === "string" && allowed?.includes(value)) out[key] = value;
      else if (strict) throw new Error(`${key} is not a valid choice.`);
    }
  }
  return out as Appearance;
}

/** The three colours of each mode after the owner's overrides are applied to the palette. */
export function resolveColors(a: Appearance): { light: Mode; dark: Mode } {
  const base = PALETTES[a.palette] ?? PALETTES.ember;
  return {
    light: { bg: a.light_bg || base.light.bg, ink: a.light_ink || base.light.ink, accent: a.light_accent || base.light.accent },
    dark: { bg: a.dark_bg || base.dark.bg, ink: a.dark_ink || base.dark.ink, accent: a.dark_accent || base.dark.accent },
  };
}
