import { Suspense, useEffect, useRef } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { animate } from "animejs";
import rssAnim from "react-useanimations/lib/rss";
import { AnimatedHost } from "@/components/animated-icon";
import { PageErrorBoundary } from "@/components/error-state";
import { ArrowUp, Globe, Mail, Menu, Rss, Search as SearchIcon, X } from "@/components/ui-icons";
import { api, SOCIAL_PLATFORMS, type StaticPageSummary, type Tag } from "@/lib/api";
import { useAppearance } from "@/lib/appearance";
import { BrandIcon } from "@/lib/icons";
import { decodeEmail } from "@/lib/obfuscate";
import { optimizedImageUrl } from "@shared/image";
import { BrandMark, brandFaviconHref } from "./brand-mark";
import { PageSkeleton } from "./skeletons";
import { ThemeToggle } from "./theme-toggle";
import { Blot } from "./blot";
import { Elastic } from "./elastic";
import { BRIGHT } from "@/lib/hues";
import { BackToTop, Cursor, MagneticFx, RevealManager, scrollToTop } from "./motion";

/** The bar is coal, so its links leave that colour out. */
const SOCIAL_LABELS: Record<string, string> = {
  twitter: "X / Twitter",
  github: "GitHub",
  linkedin: "LinkedIn",
  instagram: "Instagram",
  mastodon: "Mastodon",
  website: "Website",
  email: "Email",
};

export function pagePath(slug: string) {
  if (slug === "privacy") return "/privacy";
  if (slug === "terms") return "/terms";
  return `/p/${slug}`;
}

function SocialGlyph({ name, size = 18 }: { name: string; size?: number }) {
  if (name === "email") return <Mail size={size + 4} strokeWidth={1.75} aria-hidden="true" />;
  if (name === "website") return <Globe size={size + 4} strokeWidth={1.75} aria-hidden="true" />;
  return <BrandIcon name={name} size={size} />;
}


export default function SiteLayout() {
  const menu = useRef<HTMLDialogElement>(null);
  const header = useRef<HTMLElement>(null);
  const { pathname, hash } = useLocation();
  const { settings, appearance, motion } = useAppearance();
  const main = useRef<HTMLElement>(null);
  const firstRender = useRef(true);

  const { data: pages } = useQuery({ queryKey: ["pages", "public"], queryFn: () => api.get<StaticPageSummary[]>("/pages") });
  const { data: tags } = useQuery({ queryKey: ["tags", "public"], queryFn: () => api.get<Tag[]>("/tags") });

  const navPages = (pages ?? []).filter((p) => p.show_in_nav);
  const footerPages = (pages ?? []).filter((p) => p.show_in_footer);

  // The tab icon: an uploaded favicon if there is one, otherwise a mark drawn from the site name and accent.
  useEffect(() => {
    if (!settings) return;
    let link = document.querySelector<HTMLLinkElement>("link[rel='icon'][data-journal]");
    if (!link) {
      document.querySelectorAll("link[rel='icon']").forEach((l) => l.remove());
      link = document.createElement("link");
      link.rel = "icon";
      link.setAttribute("data-journal", "");
      document.head.appendChild(link);
    }
    if (settings.favicon_url) {
      link.removeAttribute("type");
      link.href = optimizedImageUrl(settings.favicon_url, { width: 64 }, settings.image_resizing_enabled) ?? settings.favicon_url;
    } else {
      link.type = "image/svg+xml";
      link.href = brandFaviconHref(settings.site_name, appearance);
    }
  }, [settings, appearance]);

  useEffect(() => {
    if (!settings?.analytics_script) return;
    const marker = "data-journal-analytics";
    if (document.querySelector(`[${marker}]`)) return;
    const container = document.createElement("div");
    container.innerHTML = settings.analytics_script;
    Array.from(container.childNodes).forEach((node) => {
      if (node instanceof HTMLScriptElement) {
        const script = document.createElement("script");
        Array.from(node.attributes).forEach((attr) => script.setAttribute(attr.name, attr.value));
        script.text = node.text;
        script.setAttribute(marker, "true");
        document.head.appendChild(script);
      } else {
        (node as HTMLElement).setAttribute?.(marker, "true");
        document.head.appendChild(node);
      }
    });
  }, [settings?.analytics_script]);

  // every route change: close the menu, return to the top, and let the new page rise in
  useEffect(() => {
    menu.current?.close();
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    if (!hash) scrollToTop(false);
    if (main.current && motion("anim_page_transitions")) {
      animate(main.current, { opacity: [0, 1], translateY: [12, 0], duration: 320, ease: "outExpo", onComplete: () => main.current?.style.removeProperty("transform") });
    }
  }, [pathname]); // eslint-disable-line react-hooks/exhaustive-deps

  // The bar steps aside while someone reads down and comes back as soon as they scroll up or tab into it.
  useEffect(() => {
    let last = scrollY;
    const onScroll = () => {
      if (Math.abs(scrollY - last) < 6) return;
      header.current?.toggleAttribute("data-away", scrollY > last && scrollY > 240 && !header.current.contains(document.activeElement));
      last = scrollY;
    };
    addEventListener("scroll", onScroll, { passive: true });
    return () => removeEventListener("scroll", onScroll);
  }, []);

  const links = [
    { to: "/", label: "Posts" },
    ...(appearance.show_archive ? [{ to: "/archive", label: "Archive" }] : []),
    { to: "/about", label: "About" },
    ...navPages.map((page) => ({ to: pagePath(page.slug), label: page.title })),
  ];

  const siteName = settings?.site_name ?? "Journal";
  const socials = SOCIAL_PLATFORMS.filter((key) => settings?.social_links?.[key]);
  const topics = (tags ?? []).slice(0, 6);

  return (
    <div className="flex min-h-screen flex-col">
      <a href="#main" className="skip-link">
        Skip to content
      </a>
      <header ref={header} className="site-header">
        <div className="container">
          <div className="nav">
            <Link to="/" className="nav-brand wordmark" aria-label={siteName}>
              {settings?.logo_url ? (
                <img
                  src={optimizedImageUrl(settings.logo_url, { height: 56, fit: "scale-down" }, settings.image_resizing_enabled) ?? undefined}
                  srcSet={
                    settings.image_resizing_enabled && settings.logo_url.startsWith("/")
                      ? `${optimizedImageUrl(settings.logo_url, { height: 56, fit: "scale-down" }, true)} 1x, ${optimizedImageUrl(settings.logo_url, { height: 112, fit: "scale-down" }, true)} 2x`
                      : undefined
                  }
                  alt=""
                  width={28}
                  height={28}
                />
              ) : (
                <BrandMark name={siteName} />
              )}
              <span className="brand-name">{siteName}</span>
            </Link>

            <nav aria-label="Main" className="nav-links">
              {links.map((l, i) => (
                <NavLink key={l.to} to={l.to} end={l.to === "/"} className={`nav-link hue-${BRIGHT[i % BRIGHT.length]}`}>
                  <span>{l.label}</span>
                </NavLink>
              ))}
            </nav>

            <div className="nav-end">
              {appearance.show_search ? (
                <NavLink to="/search" className="nav-icon" aria-label="Search" title="Search">
                  <SearchIcon size={20} aria-hidden="true" />
                </NavLink>
              ) : null}
              <ThemeToggle />
              <button type="button" className="nav-icon nav-menu-btn" aria-haspopup="dialog" onClick={() => menu.current?.showModal()}>
                <Menu size={22} aria-hidden="true" />
                <span className="visually-hidden">Open menu</span>
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* a native dialog: it keeps focus inside, closes on Escape and gives focus back to the button */}
      <dialog ref={menu} className="menu" aria-label="Menu">
        <button type="button" className="menu-close" onClick={() => menu.current?.close()}>
          <X size={22} aria-hidden="true" /> Close
        </button>
        <nav aria-label="Mobile" className="menu-links">
          {[...links, ...(appearance.show_search ? [{ to: "/search", label: "Search" }] : [])].map((l, i) => (
            <NavLink key={l.to} to={l.to} end={l.to === "/"} className={`fold hue-${BRIGHT[i % BRIGHT.length]}`} onClick={() => menu.current?.close()}>
              <Elastic text={l.label} />
            </NavLink>
          ))}
        </nav>
      </dialog>

      <main id="main" ref={main} className="page-main flex-1">
        <PageErrorBoundary resetKey={pathname}>
          <Suspense fallback={<PageSkeleton />}>
            <Outlet />
          </Suspense>
        </PageErrorBoundary>
      </main>

      <footer className="site-footer tone-invert">
        <div>
          <div className="container">
            <Blot mood="sleepy" />
            <Elastic as="p" className="foot-name" text={siteName} />
            <div className="foot-cols">
              <div className="foot-about">
                {settings?.description || settings?.tagline ? <p className="muted">{settings?.description || settings?.tagline}</p> : null}
                {socials.length ? (
                  <div className="social-row">
                    {socials.map((key) => {
                      const raw = settings!.social_links[key]!;
                      const value = key === "email" ? decodeEmail(raw) : raw;
                      const href = key === "email" ? (value.startsWith("mailto:") ? value : `mailto:${value}`) : value;
                      return (
                        <a key={key} href={href} target="_blank" rel="noreferrer noopener" className="social-btn" aria-label={SOCIAL_LABELS[key] ?? key} title={SOCIAL_LABELS[key] ?? key}>
                          <SocialGlyph name={key} />
                        </a>
                      );
                    })}
                  </div>
                ) : null}
              </div>
              <nav className="foot-col" aria-label="Explore">
                <p className="foot-h">Explore</p>
                <Link to="/">Posts</Link>
                {appearance.show_archive ? <Link to="/archive">Archive</Link> : null}
                {appearance.show_search ? <Link to="/search">Search</Link> : null}
                <Link to="/about">About</Link>
              </nav>
              <nav className="foot-col" aria-label="This site">
                <p className="foot-h">This site</p>
                <Link to="/colophon">How it’s built</Link>
                {appearance.show_rss ? (
                  <AnimatedHost animation={rssAnim} fallback={Rss} size={16} as={(events, icon, label) => <a href="/rss.xml" {...events}>{label} {icon}</a>}>
                    RSS feed
                  </AnimatedHost>
                ) : null}
                {footerPages.map((page) => (
                  <Link key={page.id} to={pagePath(page.slug)}>
                    {page.title}
                  </Link>
                ))}
              </nav>
              {topics.length ? (
                <nav className="foot-col foot-topics" aria-label="Topics">
                  <p className="foot-h">Topics</p>
                  {topics.map((t) => (
                    <Link key={t.id} to={`/tags/${t.slug}`}>
                      {t.name}
                    </Link>
                  ))}
                </nav>
              ) : null}
            </div>
            <div className="foot-end">
              <p>{settings?.footer_text || `© ${new Date().getFullYear()} ${settings?.author_name || settings?.site_name || "Journal"}`}</p>
              {appearance.back_to_top ? (
                <button type="button" className="text-link inline-flex items-center gap-2" onClick={() => scrollToTop(motion())}>
                  <ArrowUp size={16} aria-hidden="true" /> Back to top
                </button>
              ) : null}
            </div>
          </div>
        </div>
      </footer>

      <RevealManager />
      <Cursor />
      <MagneticFx />
      <BackToTop />
    </div>
  );
}
