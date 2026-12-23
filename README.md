# Journal

A personal journal and blog that runs entirely on Cloudflare. A React single-page app is served as static assets by one Worker. The same Worker hosts the API (Hono), with D1 (SQLite) for data and R2 for images.

There is one owner, one dashboard and no server to look after.

## What you get

**For readers**

- A home page with a pinned or latest post, an index of the rest, and pagination
- Post pages with a table of contents, topics, reading time, a cover image and "keep reading"
- Archive by year with a chart of posts per month, topic pages, search, an About page, a "How it's built" page (`/colophon`), Privacy and Terms, and your own pages
- Light and dark themes (which you can switch off), and a newsletter sign-up with one-click unsubscribe
- **Dashboard > Appearance**: six colour palettes plus your own colours, four font pairings, corner style, menu style, three home layouts and about 25 feature switches, all with a live light and dark preview
- RSS (`/rss.xml`), a sitemap (`/sitemap.xml`) and `/llms.txt`

**For you (dashboard at `/dashboard`)**

- **Posts:** a Markdown editor with a toolbar, a live preview that matches the public page, publish dates (a future date schedules the post), pinning, search and sharing details, Ctrl/Cmd+S to save, and a warning before you close the tab, follow a link or press Back with unsaved edits
- **Images:** a library with upload, copy address, delete and "where is this used". Every image field lets you choose an existing image or upload a new one
- **Overview:** posts per month, most-read posts, and how many are published, scheduled or drafts
- **Pages**, **Topics**, **Subscribers** (with CSV export) and **Settings**
- **Backup and restore:** one zip with everything (see below)

**Writing features**

- Syntax-highlighted code in the pack's mono font (Atkinson Hyperlegible Mono by default, Paper Mono in the Technical pack), with a slashed zero; contextual ligatures are switched on for fonts that have them
- Maths with $inline$ and $$display$$ TeX, drawn with KaTeX
- Mermaid diagrams in fenced blocks tagged `mermaid`, drawn only when they are about to be seen
- Tables, task lists and footnotes (GitHub-flavoured Markdown)
- One Enter is a new line; a blank line starts a new paragraph
- Editor keys: Ctrl/Cmd+B bold, Ctrl/Cmd+I italic, Ctrl/Cmd+K link, Enter continues a list (Enter on an empty item ends it), Ctrl/Cmd+Z undoes toolbar actions too
- Images from uploads, including SVG (see Security)

## Stack

| Layer | Choice |
| --- | --- |
| Frontend | React 19, Vite, React Router, TanStack Query, Tailwind CSS 4 |
| API | Hono on a single Cloudflare Worker |
| Data | Cloudflare D1 (SQLite) |
| Media | Cloudflare R2 |
| Auth | PBKDF2-SHA512 password hash, HMAC-SHA512 (HS512) JWT in an HttpOnly cookie |
| Markdown | unified, remark and rehype, sanitised before display |
| Diagrams and icons | Mermaid, Phosphor (bold), react-useanimations for a few animated icons |
| Zip | fflate, in the browser |
| Fonts | Mona Sans, Instrument Sans and Atkinson Hyperlegible Mono from npm, served by the site (Fraunces and Inter for the Editorial and Literary packs); Paper Mono for the Technical pack only (SIL Open Font License 1.1, in `public/fonts`) |

## Quick start (local)

You need Node 20 or newer. A Cloudflare account is only needed when you deploy.

```bash
npm install

# 1. a secret for signing sessions, local only (this file is git-ignored)
echo "SESSION_SECRET=$(openssl rand -base64 48)" > .dev.vars

# 2. create the local database tables
npm run db:migrate:local

# 3. build once so the Worker has assets to serve
npm run build

# 4. the frontend with hot reload; it also starts the local Worker (port 8787) unless one is already running
npm run dev               # http://localhost:5173
```

Run `npm test` to check the Markdown pipeline (line breaks, HTML boxes, footnotes, contents links, sanitising).

Open http://localhost:5173/auth and create the owner account. That form only works once, while no user exists.

## Deploy

1. **Create the database and bucket**

   ```bash
   npx wrangler d1 create journal_db
   npx wrangler r2 bucket create journal-media
   ```

   Put the `database_id` from the first command into `wrangler.jsonc`.

2. **Apply the migrations**

   ```bash
   npm run db:migrate:remote
   ```

3. **Set the secrets**

   ```bash
   openssl rand -base64 48 | npx wrangler secret put SESSION_SECRET   # required: at least 32 random bytes
   npx wrangler secret put SETUP_TOKEN        # recommended, see step 5
   ```

4. **Build and deploy**

   ```bash
   npm run deploy
   ```

5. **Create your account straight away.** Open `/auth`. Until the first account exists, anyone who finds the page could claim the site. If you set `SETUP_TOKEN`, creating the first account also asks for that code, so only you can.

6. **Optional, recommended:** attach your own domain to the Worker, and turn on Cloudflare Image Transformations for it (see Images).

### Updating later

Pull the new code, run `npm install`, run `npm run db:migrate:remote` if `migrations/` has new files, then `npm run deploy`.

## Configuration

**`wrangler.jsonc`**

| Key | Purpose |
| --- | --- |
| `d1_databases`, `r2_buckets` | The database and bucket bindings (`DB`, `MEDIA`) |
| `vars.PUBLIC_MEDIA_BASE_URL` | Leave empty to serve images through the Worker at `/api/media/:key`. Set it only after connecting a custom domain to the R2 bucket |
| `preview_urls` | Set to `false`, so Cloudflare does not publish a public URL for every uploaded version |
| `compatibility_date` | The runtime version the Worker is built against |

**Secrets**

| Name | Required | Purpose |
| --- | --- | --- |
| `SESSION_SECRET` | Yes | Signs login cookies. At least 32 bytes (256 bits) of random data, or sign-in refuses to work. Changing it signs everyone out |
| `SETUP_TOKEN` | No | When set, creating the first account requires this code |

**Settings page (stored in the database)**

Site name, tagline, description, logo, favicon, default theme, posts per page, footer text, your name, bio and portrait, the About page, social links, newsletter text, default search and share details, an optional analytics snippet, and the Cloudflare image resizing switch.

## Images

Uploads accept JPEG, PNG, WebP, GIF, AVIF and SVG up to 15 MB. Files are stored in R2 under random names, and the original file name is kept for the library.

**Cloudflare image resizing** (Settings, Identity) serves covers, the logo, the favicon, the portrait, images inside posts and the dashboard thumbnails resized, and as AVIF or WebP. Turn it on only after enabling Image Transformations for your domain in the Cloudflare dashboard, which needs a custom domain. If images break after turning it on, turn it off again.

With a logo set, the top bar shows the logo alone on small screens, so a long site name never gets cut off.

## Backup and restore

Settings, last section.

- **Export** downloads one zip: `manifest.json`, `data.json` (settings, topics, posts, the links between them, pages, subscribers), `media-index.json` and every image under `media/`. Admin accounts and password hashes are never included. Your password is asked again, because the file contains subscriber emails. Keep it private.
- **Restore** reads the zip in your browser and shows what is inside. It needs a confirmation and your password, downloads a safety copy of the current site first (on by default), uploads the images (existing images are never deleted), then replaces posts, pages, topics, subscribers and settings. Posts are assigned to the current owner.
- The server validates the whole backup before changing anything, so a bad file changes nothing.
- The zip is built in your browser's memory. Very large libraries (several hundred MB) are better handled on a desktop browser.

## Security

- **Sessions:** cookie `__Host-journal_session` (HttpOnly, Secure, SameSite=Lax), valid 7 days. Signing out revokes every session token.
- **Sign-in limits:** 8 tries per email and 20 per IP every 15 minutes. Wrong guesses can briefly lock the owner out; it clears after 15 minutes.
- **Same-origin writes:** requests that change data from another origin are rejected.
- **Headers:** a strict Content Security Policy (scripts from this site only, plus Cloudflare Web Analytics), HSTS, frame blocking, `nosniff`, and Referrer and Permissions policies. The policy relaxes for scripts only while an analytics snippet is saved in Settings.
- **Validation:** settings, posts, pages and tags are validated on the server (URLs must be http or https, text has length limits).
- **Uploads:** checked by content, not by declared type. SVG files must pass an allowlist (no scripts, event handlers, external references, DOCTYPE or entities), are shown only through `<img>`, and are served with a sandboxing policy.
- **Backups:** need your password, and every restored row is rebuilt from known columns and re-validated.
- **Markdown:** sanitised before it is shown. Mermaid runs in its strict mode.
- **Password hashing:** PBKDF2-SHA512 with a 256-bit salt and 512-bit key, at 100,000 iterations (the Workers runtime cap). Older PBKDF2-SHA256 hashes still work and are upgraded on the next sign-in.
- **Post-quantum posture:** see below.

### Post-quantum cryptography

Quantum computers break public-key cryptography (RSA, elliptic curves) through Shor's algorithm. Symmetric primitives such as hashes and HMAC are only weakened by Grover's algorithm, which halves their effective strength, so the fix is larger parameters rather than new algorithms. The journal follows NSA's CNSA 2.0 guidance for symmetric crypto:

| Use | Algorithm | Why it is quantum-safe |
| --- | --- | --- |
| Session cookies | HMAC-SHA-512 (JWT `HS512`), key ≥ 256 bits | No public-key step; a 256-bit key keeps 128-bit security against Grover |
| Passwords | PBKDF2-HMAC-SHA-512, 256-bit salt | Same family; strength is bounded by the password itself |
| Secret comparison | SHA-512 digests compared in constant time | Not a security primitive, kept consistent |
| Visitor ↔ site TLS | Cloudflare edge, hybrid X25519 + ML-KEM-768 (FIPS 203) | Cloudflare negotiates this by default with browsers that support it |

The app itself has no public-key cryptography, so there is nowhere ML-KEM (FIPS 203) or ML-DSA (FIPS 204) would add protection: the Worker both signs and checks its own session tokens, which is exactly what a symmetric MAC is for. An ML-DSA signature would add 2.4 to 3.3 KB to every cookie for no gain.

Upgrading an existing site: set a `SESSION_SECRET` of at least 32 random bytes if yours is shorter, then deploy. Everyone is signed out once (old `HS256` cookies are refused); the owner's password hash upgrades itself at the next sign-in.
- **Dependencies:** `npm audit` was clean at the last check, and nothing deprecated is installed.

## Performance notes

- Public pages are code-split, and the sign-in checks run only on dashboard routes.
- The home page and post pages get a preload hint for the cover image from the Worker, using the same sizes the page will request.
- The Worker caches two settings and the cover lookup for 60 seconds, so a change in Settings can take up to a minute to reach the page headers and preload hint.
- Mermaid loads only on posts with a diagram, and only when a diagram is near the screen.
- The page stylesheet is inlined into the HTML.

## Design system

The default look is called Concertina: headlines stretch to fill their box, posts are full-width bands of colour, and covers are stamps watched over by an ink blot called Blot. **[DESIGN.md](DESIGN.md)** explains the choices, the measured contrast and the voice rules.

- `src/tokens.css` holds the colours, sizes, radii, spacing and motion values for light and dark, as CSS custom properties and a Tailwind `@theme`.
- `src/styles.css` holds shared component classes (`.btn`, `.chip`, `.field`, `.prose-journal`, `.panel`), `src/site.css` the public pages, `src/admin.css` the Appearance screen.
- Colours, including the accent, come from the palette in Dashboard > Appearance and reach the CSS as tokens.

## Project layout

```text
worker/
  index.ts              entry point: security headers, route wiring, llms.txt, cover preload
  routes/               auth, posts, tags, pages, settings, subscribers, media, backup, overview, feed
  middleware/           auth (session check), security (headers, same-origin), cache
  lib/                  password, validate, throttle, svg and image checks, flags, content helpers
migrations/             SQL files applied by wrangler, in order
src/
  pages/                public pages; pages/dashboard holds the dashboard screens
  components/           shells, post cards, media picker, backup section, form pieces
  lib/                  API client, auth, markdown pipeline, image helpers, backup (zip) logic
  tokens.css, base.css, styles.css, site.css, admin.css
public/                 favicon, robots.txt, theme-boot.js, Paper Mono (Technical pack) and its licence
wrangler.jsonc          Worker, bindings and settings
```

## Routes

**Pages:** `/`, `/posts/:slug`, `/archive`, `/search`, `/tags/:slug`, `/about`, `/privacy`, `/terms`, `/p/:slug`, `/unsubscribe`, `/auth`, and `/dashboard` with its screens (posts, pages, images, topics, subscribers, settings).

**Machine-readable:** `/rss.xml`, `/sitemap.xml`, `/llms.txt`, `/robots.txt`. Unknown files return a real 404.

**API (`/api/...`):** `auth`, `posts`, `tags`, `pages`, `settings`, `subscribers`, `overview`, `media`, `backup`. Everything under an `admin` path, plus uploads, backup and the overview, needs the owner's session.

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Vite dev server with hot reload |
| `npm run dev:worker` | Local Worker with a local D1 and R2 |
| `npm run build` | Production build into `dist/` |
| `npm run typecheck` | TypeScript check of the frontend |
| `npm run deploy` | Build and deploy with Wrangler |
| `npm run db:migrate:local` | Apply migrations to the local database |
| `npm run db:migrate:remote` | Apply migrations to the live database |

To type-check the Worker too, run `npx tsc --noEmit -p tsconfig.worker.json`.

## Troubleshooting

- **Images are broken after turning on resizing.** Turn the switch off in Settings. The zone needs Image Transformations enabled and a custom domain.
- **Images are broken after setting `PUBLIC_MEDIA_BASE_URL`.** That domain must really be connected to the R2 bucket. Empty it to go back to `/api/media/:key`.
- **Locked out after wrong passwords.** Wait 15 minutes.
- **Signed out after a deploy.** Expected after a migration that changes sessions, or if `SESSION_SECRET` changed.
- **A settings change is slow to show.** Headers and the cover preload hint are cached for up to 60 seconds.
- **Local sign-in fails with a 500.** `.dev.vars` is missing or has no `SESSION_SECRET`. Restart `npm run dev:worker` after creating it.

## Licence notes

Paper Mono is licensed under the SIL Open Font License 1.1 by The Paper-Mono Project Authors. The licence text is at `public/fonts/PaperMono-OFL.txt`.


## Appearance and feature switches

Everything about how the site looks, and which features exist, is edited at **Dashboard > Appearance** and saved as one JSON object (`site_settings.appearance`). Visitors see a change within about a minute (public settings are cached for 60 seconds).

| Area | What you can change |
| --- | --- |
| Colours | Palette (Concertina, Ember, Blush paper, Sage, Midnight, Newsprint), then override paper, ink and accent separately for light and dark. A warning appears if text or the accent would be hard to read. |
| Type and shape | Font pairing (Concertina, Editorial, Literary, Technical), corners (sharp, soft, round), menu (floating or full-width bar), paper grain |
| Home page | Layout (Magazine, Grid, Index list), lead post as a letter, topic wall, author band, excerpts, reading time, generated cover art |
| Posts | Reading progress bar, table of contents, share buttons, author box, keep-reading cards |
| Visitors | Light/dark switch on or off (plus the default theme), search, archive link, RSS link, back-to-top |
| Motion | Master switch, lively headline, scroll reveals, page transitions, hover effects, custom cursor |

Notes:

- **A look saved before the Concertina redesign** (palette, fonts, corners, menu, layout, grain, cursor) is set aside, so the site shows Concertina. Your feature switches still apply and nothing in the database changes. To use an older look, choose it in Dashboard > Appearance and save.
- **Switching the light/dark button off** hides it for visitors and ignores any theme they chose earlier, so everyone sees your default theme. You (signed in to the dashboard) always keep the button.
- **Motion** is built with [anime.js](https://animejs.com) v4 and is bundled into its own chunk, so it is served from your own domain (the Content Security Policy only allows `'self'`). Visitors whose device asks for reduced motion never see animation, whatever you choose.
- Choices preview live on the real page while you edit. Leave the page without saving and the saved look comes back.
- **Topic icons**: each topic can have an icon (Dashboard > Topics). With none chosen, one is picked from the topic name.
- Fonts (Mona Sans, Instrument Sans, Fraunces, Inter, Atkinson Hyperlegible Mono) are installed from npm and served by the site itself. Nothing loads from Google.

### Upgrading an existing site

This update adds a migration (`0006_appearance.sql`). Run it before deploying:

```
npm install
npm run db:migrate:remote
npm run deploy
```

### Adding a switch of your own

1. Add the key and its default to `DEFAULT_APPEARANCE` in `shared/appearance.ts`. The Worker validates saves against that same list, so nothing else is needed server-side.
2. Add a label and hint to the right list in `src/lib/appearance-meta.ts` and the switch appears in the dashboard.
3. Read it where you need it: `const { appearance } = useAppearance();` then `appearance.your_key`. For motion, use `motion("your_key")` so the master switch and reduced-motion are respected.


## Diagrams and HTML in posts

Two ways to put a diagram in a post. Both work in the editor preview and on the live site.

**1. Mermaid (recommended).** A fenced block is drawn for you in the site's colours and font, and redraws when the reader switches light and dark or you change the palette. The editor toolbar has buttons for a flow diagram and a nested-boxes diagram.

````
```mermaid
flowchart TB
  subgraph JDK["JDK: Java Development Kit"]
    DT["Development tools"]
    subgraph JRE["JRE: Java Runtime Environment"]
      JCL["Class libraries"]
      JVM["JVM"]
    end
  end
```
````

**2. Plain HTML.** Boxes, columns and hand-built diagrams made from `div`, `span`, `strong`, tables and so on render as written. Posts are never trusted blindly, so HTML goes through three steps:

1. It is parsed into a real tree (`rehype-raw`).
2. Inline `style` is cut down to a short allowlist: layout (flex, grid, gap), spacing, borders, radius, colours, type size and weight, and width/height. Anything else is dropped, including `position`, `z-index`, `url(...)`, `expression(...)` and `!important`. You can use the site's colours with `var(--color-ink)`, `var(--color-accent)`, `var(--color-line)` and the other `--color-*` tokens, so a diagram follows light and dark mode.
3. The result is sanitised as before: scripts, iframes, event handlers and `javascript:` links are removed.

Markdown ends an HTML block at the first blank line and turns 4-space-indented lines after it into code, which is what hand-indented HTML with comments looks like. A balanced HTML block that starts at the left margin therefore has its blank lines and indentation tidied before rendering, so you can paste it as it is. Fenced code is never changed, and a block that never closes is left alone.

## The site's icon

`public/favicon.svg`, `favicon.ico` and `apple-touch-icon.png` are the default mark. Unless you upload a favicon in Settings, the tab icon is drawn from your site name's first letter in your accent colour, and the logo in the menu is the same letter on a mustard square. Upload a logo in Settings to replace the menu mark.
