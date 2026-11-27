import { Archive, ArrowUp, BookOpenText, Clapperboard, Image, ListTree, Moon, MousePointer2, MoveVertical, Presentation, Rss, Scroll, Search, Share2, Sparkles, Star, StretchHorizontal, Tag, TextCursorInput, Timer, User, UserRound, Wand2, Zap, type LucideIcon } from "lucide-react";
import type { AppearanceKey } from "@shared/appearance";

export type SwitchMeta = { key: AppearanceKey; label: string; hint: string; icon: LucideIcon };

export const VISITOR_SWITCHES: SwitchMeta[] = [
  { key: "theme_toggle", label: "Light / dark switch", hint: "Shows the sun and moon button. Off = every visitor sees the default theme you pick here, with no switch.", icon: Moon },
  { key: "show_search", label: "Search", hint: "The search icon in the menu, the footer link, and the /search page link.", icon: Search },
  { key: "show_archive", label: "Archive link", hint: "Adds Archive to the menu, footer, and home page buttons.", icon: Archive },
  { key: "show_rss", label: "RSS link", hint: "The RSS feed link in the footer. The feed itself stays available at /rss.xml.", icon: Rss },
  { key: "back_to_top", label: "Back-to-top button", hint: "A round button that appears after scrolling down a page.", icon: ArrowUp },
];

export const HOME_SWITCHES: SwitchMeta[] = [
  { key: "show_featured", label: "Featured story", hint: "A large cover card for the newest entry at the top of page one.", icon: Star },
  { key: "show_ticker", label: "Topic ticker", hint: "A scrolling band of your topics (or recent titles) under the featured story.", icon: StretchHorizontal },
  { key: "show_topics", label: "Topic tiles", hint: "A grid of topics with their icons. Each links to its own page.", icon: Tag },
  { key: "show_author_card", label: "Author band and bylines", hint: "The dark about-the-author band, plus your name and photo on cards.", icon: UserRound },
  { key: "show_excerpts", label: "Excerpts on cards", hint: "A short preview of each entry under its title.", icon: Scroll },
  { key: "show_reading_time", label: "Reading time", hint: "Shows “6 min” on cards and posts.", icon: Timer },
  { key: "show_cover_art", label: "Generated cover art", hint: "Posts without a photo get a unique drawing in your palette instead of an empty box.", icon: Image },
];

export const POST_SWITCHES: SwitchMeta[] = [
  { key: "post_progress", label: "Reading progress bar", hint: "A thin line across the top that fills as you read.", icon: MoveVertical },
  { key: "post_toc", label: "Table of contents", hint: "Sticky contents list that highlights the section being read (posts with 3+ headings).", icon: ListTree },
  { key: "post_share", label: "Share buttons", hint: "Copy link, X, LinkedIn and email at the end of a post.", icon: Share2 },
  { key: "post_author_box", label: "Author box", hint: "A short “written by” card after the post.", icon: User },
  { key: "post_related", label: "Keep reading", hint: "Three more entries below each post.", icon: BookOpenText },
];

export const MOTION_MASTER: SwitchMeta = { key: "animations", label: "Animations (master switch)", hint: "Off = a calm, fully static site. Visitors who prefer reduced motion never see animation either way.", icon: Zap };

export const MOTION_SWITCHES: SwitchMeta[] = [
  { key: "anim_hero_text", label: "Headline reveal", hint: "Headlines rise in word by word.", icon: Wand2 },
  { key: "anim_reveal", label: "Scroll reveals", hint: "Cards and sections fade up as they come into view.", icon: Sparkles },
  { key: "anim_page_transitions", label: "Page transitions", hint: "New pages slide in instead of snapping.", icon: Presentation },
  { key: "anim_ticker", label: "Moving ticker", hint: "The topic band scrolls, and speeds up with your scrolling. Off = a still row.", icon: Clapperboard },
  { key: "anim_hover", label: "Hover and tap effects", hint: "Magnetic buttons, spinning theme icon, copy-link pop.", icon: MousePointer2 },
  { key: "anim_cursor", label: "Custom cursor", hint: "A soft ring follows the mouse (desktop only). Off by default; it is a taste thing.", icon: TextCursorInput },
];

export const FONT_PACKS: { key: string; label: string; note: string; display: string; body: string }[] = [
  { key: "editorial", label: "Editorial", note: "Fraunces serif headlines, Inter body.", display: '"Fraunces Variable", serif', body: '"Inter Variable", sans-serif' },
  { key: "literary", label: "Literary", note: "Serif everywhere. Reads like a book.", display: '"Fraunces Variable", serif', body: '"Fraunces Variable", serif' },
  { key: "technical", label: "Technical", note: "Mono everywhere. Reads like a field log.", display: '"Paper Mono", monospace', body: '"Paper Mono", monospace' },
];

export const RADII: { key: string; label: string; note: string; r: string }[] = [
  { key: "sharp", label: "Sharp", note: "Square corners, print-like.", r: "0px" },
  { key: "soft", label: "Soft", note: "Gently rounded cards, pill buttons.", r: "14px" },
  { key: "round", label: "Round", note: "Very rounded and friendly.", r: "26px" },
];

export const NAV_STYLES: { key: string; label: string; note: string }[] = [
  { key: "floating", label: "Floating pill", note: "A rounded, blurred capsule that floats over the page." },
  { key: "bar", label: "Full-width bar", note: "A classic top bar with a hairline under it." },
];

export const HOME_LAYOUTS: { key: string; label: string; note: string; cells: string[] }[] = [
  { key: "magazine", label: "Magazine", note: "Two big stories, then a three-column grid.", cells: ["span 3", "span 2", "span 1", "span 2", "span 1"] },
  { key: "grid", label: "Grid", note: "Even cards, three across.", cells: ["span 1", "span 1", "span 1", "span 1", "span 1", "span 1"] },
  { key: "list", label: "Index list", note: "Big titles in rows. Covers appear on hover.", cells: ["span 6", "span 6", "span 6", "span 6"] },
];


