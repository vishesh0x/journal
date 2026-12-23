# Concertina: the design of this journal

Headlines are the picture. Each one stretches, letter by letter, until it fills its box edge to edge, like the bellows of a concertina. Around that sit flat bands of poster colour and a few things from the post: stamps, postmarks, a postcard, and an ink blot called Blot.

**In three words: loud, flat, friendly.** The boldness is in the headlines and the bands. Everything you read or operate is quiet.

## 1. Colour

Four values per theme (paper, ink, accent, text on accent) come from Dashboard > Appearance. The rest is mixed from them in `src/tokens.css`.

| Role | Token | Light | Dark |
| --- | --- | --- | --- |
| Background | `--color-paper` | `#f2f4f3` | `#0f1316` |
| Surface | `--color-paper-2` | `#e5e7e7` | `#181c1f` |
| Sunken, disabled | `--color-paper-3` | `#d9dbdb` | `#212528` |
| Raised | `--color-raised` | `#fcfcfc` | `#1f2326` |
| Text | `--color-ink` | `#14181b` | `#eef1f0` |
| Secondary text | `--color-ink-2` | `#3d4144` | `#b6baba` |
| Muted text | `--color-muted` | `#525658` | `#9ea2a2` |
| Divider | `--color-rule` | `#cacccc` | `#2c3033` |
| Border | `--color-line` | `#a3a6a7` | `#4d5153` |
| Accent (actions) | `--color-accent` | `#1f3fd6` | `#f5b700` |
| Text on accent | `--color-accent-ink` | `#ffffff` | `#14181b` |
| Links | `--color-signal` | `#1c3bb5` | `#f4c150` |
| Focus ring | `--color-focus` | `#1f3fd6` | `#f5b700` |
| Success | `--color-success` | `#09672e` | `#76c788` |
| Warning | `--color-warning` | `#814d00` | `#edbb64` |
| Danger | `--color-error` | `#be2323` | `#f9786c` |

Poster colours, for bands, folds and drawings. Text on them always uses the matching `--on-*` token.

| Name | Fill | Text | Contrast |
| --- | --- | --- | --- |
| cobalt | `#1f3fd6` | `#ffffff` | 7.66 |
| mustard | `#f5b700` | `#14181b` | 9.91 |
| coal | `#14181b` | `#f2f4f3` | 16.16 |
| orange | `#ff5b1f` | `#14181b` | 5.75 |
| steel | `#a9bcc9` | `#14181b` | 9.12 |
| forest | `#0d5c3f` | `#f2f4f3` | 7.26 |

Measured contrast of the interface (WCAG AA asks for 4.5:1 for text, 3:1 for icons and focus rings):

| Pair | Light | Dark |
| --- | --- | --- |
| Text on background | 16.16 | 16.42 |
| Muted on background | 6.72 | 7.24 |
| Muted on raised | 7.23 | 6.14 |
| Muted on sunken | 5.34 | 5.99 |
| Link on background | 8.12 | 11.19 |
| Button text on accent | 7.66 | 9.91 |
| Success on raised | 6.84 | 7.76 |
| Warning on raised | 6.83 | 8.96 |
| Danger on background | 5.50 | 7.05 |
| Focus ring on background | 6.94 | 10.36 |

- `hueOf` gives a post the same colour everywhere. `hueStack` never repeats a colour within three bands.
- The accent marks actions only. The poster colours are never used for a button.
- The Newsprint palette prints every poster colour in grey.

## 2. Type

| Use | Face | Setting |
| --- | --- | --- |
| Headlines | Mona Sans | weight 850 when stretched, 75% to 125% width, then scaled to fit |
| Text and interface | Instrument Sans | 400 to 700 |
| Code only | Atkinson Hyperlegible Mono | 400 and 700 |

The stretching lives in `src/lib/elastic.ts` (sums, tested) and `src/components/elastic.tsx` (drawing). The real text stays in the page for screen readers, search and copying. A heading falls back to ordinary text when it cannot be stretched well: scripts that join letters (Arabic, Devanagari and others) and words too long for their box.

## 3. Layout

- **Spacing:** 2, 4, 8, 12, 16, 24, 40, 64, 96, 144 px.
- **Container:** 1280 px. Bands run the full width and their text lines up with the container.
- **Menu:** a plain bar in the page colour. The current page is underlined; the colour belongs to the bands below it.
- **Radii:** the owner chooses sharp, soft or round. Bands are always square.
- **Long text** (posts, Privacy, Terms, your own pages) starts at the left edge, about 68 characters wide, with the contents list on the right. On phones the list folds away above the text.
- **Footer:** four columns on wide screens. On phones, Explore and This site share a row and Topics takes the next one in two columns, so every heading and link sits on one of two left edges.
- **Tap targets** in the menu, footer and forms are at least 40 px tall on phones.

## 4. Motion

Few things move, and only as an answer to the reader.

- The big headline on the home page leans gently towards the pointer. Bands, topic folds and the newsletter do not move.
- Blot's eyes follow the pointer, and close while you type a password.
- Subscribing cancels the stamp on the postcard with a postmark.
- With reduced motion on, nothing moves and nothing is hidden.

## 5. When things go wrong

| What happened | What the reader sees |
| --- | --- |
| No such page, post or topic | "404" with Blot as the zero, and links to all posts and to search |
| The server or connection failed | "This page didn't load" and a "Try again" button, never "not found" and never an empty list |
| A deleted post or page in the dashboard | "This post doesn't exist" |
| An unsubscribe link that is broken, or a server that is down | Which of the two it is, and whether the reader is still on the list |
| A cover image that will not load | The generated folded-paper cover |

## 6. Voice

1. They are "posts" everywhere, in sentence case.
2. Buttons say what happens: "Subscribe", "See all 4 posts".
3. When something fails, say what to do next.

## 7. House rules

- No small label above a heading, no icon beside every word, no mono for decoration.
- Never lay text over a cover: covers often contain their own title.
- Icons inherit the colour of what they sit on (`currentColor`). A fixed light icon disappears on a light page.
- Use a token. If a value is missing, add it to `src/tokens.css` first.
