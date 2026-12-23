import { Archive, ArrowUp, BookOpenText, Image, ListTree, Moon, MousePointer2, MoveVertical, Presentation, Rss, Scroll, Search, Share2, Sparkles, Star, Tag, TextCursorInput, Timer, User, UserRound, Wand2, Zap, type IconType } from "@/components/ui-icons";
import type { AppearanceKey } from "@shared/appearance";

export type SwitchMeta = { key: AppearanceKey; label: string; hint: string; icon: IconType };

export const VISITOR_SWITCHES: SwitchMeta[] = [
  { key: "theme_toggle", label: "Light / dark switch", hint: "Shows the sun and moon button. When off, every visitor sees the default theme you pick here.", icon: Moon },
  { key: "show_search", label: "Search", hint: "The search icon in the menu, the footer link, and the /search page link.", icon: Search },
  { key: "show_archive", label: "Archive link", hint: "Adds Archive to the menu, footer, and home page buttons.", icon: Archive },
  { key: "show_rss", label: "RSS link", hint: "The RSS feed link in the footer. The feed itself stays available at /rss.xml.", icon: Rss },
  { key: "back_to_top", label: "Back-to-top button", hint: "A button that appears after scrolling down a page.", icon: ArrowUp },
];

export const HOME_SWITCHES: SwitchMeta[] = [
  { key: "show_featured", label: "Lead post open", hint: "Your pinned post, or the newest one, comes first and stands open.", icon: Star },
  { key: "show_topics", label: "Topic folds", hint: "A block of large topic names. Each links to its own page.", icon: Tag },
  { key: "show_author_card", label: "Author band and bylines", hint: "A band about you near the end of the home page, with your portrait as a stamp.", icon: UserRound },
  { key: "show_excerpts", label: "Excerpts on cards", hint: "A short preview of each post under its title.", icon: Scroll },
  { key: "show_reading_time", label: "Reading time", hint: "Shows “6 min” on cards and posts.", icon: Timer },
  { key: "show_cover_art", label: "Generated covers", hint: "Posts without a cover get their own folded-paper picture instead of an empty box.", icon: Image },
];

export const POST_SWITCHES: SwitchMeta[] = [
  { key: "post_progress", label: "Reading progress bar", hint: "A thin line across the top that fills as you read.", icon: MoveVertical },
  { key: "post_toc", label: "Table of contents", hint: "Sticky contents list that highlights the section being read (posts with 3+ headings).", icon: ListTree },
  { key: "post_share", label: "Share buttons", hint: "Copy link, X, LinkedIn and email at the end of a post.", icon: Share2 },
  { key: "post_author_box", label: "Author box", hint: "A short “written by” card after the post.", icon: User },
  { key: "post_related", label: "Keep reading", hint: "Three more posts below each post.", icon: BookOpenText },
];

export const MOTION_MASTER: SwitchMeta = { key: "animations", label: "Animations (master switch)", hint: "When off, the site is fully static. Visitors who prefer reduced motion never see animation either way.", icon: Zap };

export const MOTION_SWITCHES: SwitchMeta[] = [
  { key: "anim_hero_text", label: "Lively headline", hint: "The letters of the big home page headline lean gently toward the pointer.", icon: Wand2 },
  { key: "anim_reveal", label: "Scroll reveals", hint: "Covers settle into place as they come into view.", icon: Sparkles },
  { key: "anim_page_transitions", label: "Page transitions", hint: "New pages slide in instead of snapping.", icon: Presentation },
  { key: "anim_hover", label: "Hover and tap effects", hint: "Animated icons, buttons that lean toward the pointer, and Blot, whose eyes follow it.", icon: MousePointer2 },
  { key: "anim_cursor", label: "Custom cursor", hint: "A soft ring follows the mouse (desktop only). Off by default; it is a taste thing.", icon: TextCursorInput },
];

export const FONT_PACKS: { key: string; label: string; note: string; display: string; body: string }[] = [
  { key: "concertina", label: "Concertina", note: "Mona Sans headlines, Instrument Sans body.", display: '"Mona Sans Variable", sans-serif', body: '"Instrument Sans Variable", sans-serif' },
  { key: "editorial", label: "Editorial", note: "Fraunces serif headlines, Inter body.", display: '"Fraunces Variable", serif', body: '"Inter Variable", sans-serif' },
  { key: "literary", label: "Literary", note: "Serif everywhere. Reads like a book.", display: '"Fraunces Variable", serif', body: '"Fraunces Variable", serif' },
  { key: "technical", label: "Technical", note: "Mono everywhere. Reads like a field log.", display: '"Paper Mono", monospace', body: '"Paper Mono", monospace' },
];

export const RADII: { key: string; label: string; note: string; r: string }[] = [
  { key: "sharp", label: "Sharp", note: "Square corners, print-like.", r: "0px" },
  { key: "soft", label: "Soft", note: "Gently rounded panels and buttons.", r: "12px" },
  { key: "round", label: "Round", note: "Very rounded, with pill buttons.", r: "26px" },
];

export const NAV_STYLES: { key: string; label: string; note: string }[] = [
  { key: "floating", label: "Floating", note: "The bar floats, inset from the edges." },
  { key: "bar", label: "Full-width bar", note: "A classic top bar with a hairline under it." },
];

export const HOME_LAYOUTS: { key: string; label: string; note: string; cells: string[] }[] = [
  { key: "magazine", label: "Bands", note: "A full-width band of colour for each post.", cells: ["span 3", "span 3", "span 3"] },
  { key: "grid", label: "Grid", note: "Even stamps, three across.", cells: ["span 1", "span 1", "span 1", "span 1", "span 1", "span 1"] },
  { key: "list", label: "Index list", note: "Big titles in rows. Covers appear on hover.", cells: ["span 6", "span 6", "span 6", "span 6"] },
];


