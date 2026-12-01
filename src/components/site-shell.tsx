import { Suspense, useEffect, useRef, useState, type ReactNode } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { animate } from "animejs";
import menuAnim from "react-useanimations/lib/menu";
import rssAnim from "react-useanimations/lib/rss";
import { AnimatedHost, AnimatedIcon } from "@/components/animated-icon";
import { PageErrorBoundary } from "@/components/error-state";
import { ArrowUpRight, FileText, Globe, Library, Mail, Menu, Newspaper, Rss, Search as SearchIcon, User, X } from "lucide-react";
import { api, SOCIAL_PLATFORMS, type StaticPageSummary, type Tag } from "@/lib/api";
import { useAppearance } from "@/lib/appearance";
import { BrandIcon, TopicIcon } from "@/lib/icons";
import { decodeEmail } from "@/lib/obfuscate";
import { optimizedImageUrl } from "@/lib/image";
import { BrandMark, brandFaviconHref } from "./brand-mark";
import { PageSkeleton } from "./skeletons";
import { ThemeToggle } from "./theme-toggle";
import { BackToTop, Cursor, MagneticFx, RevealManager, scrollToTop } from "./motion";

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
  if (name === "email") return <Mail size={size} strokeWidth={1.75} aria-hidden="true" />;
  if (name === "website") return <Globe size={size} strokeWidth={1.75} aria-hidden="true" />;
  return <BrandIcon name={name} size={size} />;
}

/** Kept so older pages that still wrap themselves in <SiteShell> keep working: the real shell is the layout route. */
export function SiteShell({ children }: { children: ReactNode }) {
  return <>{children}</>;
}

export default function SiteLayout() {
  const [menuOpen, setMenuOpen] = useState(false);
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

  // Escape closes the open menu and puts focus back on its button
  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setMenuOpen(false);
      document.querySelector<HTMLButtonElement>(".nav-menu-btn")?.focus();
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [menuOpen]);

  // every route change: close the menu, return to the top, and let the new page rise in
  useEffect(() => {
    setMenuOpen(false);
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    if (!hash) scrollToTop(false);
    if (main.current && motion("anim_page_transitions")) {
      animate(main.current, { opacity: [0, 1], translateY: [28, 0], duration: 800, ease: "outExpo", onComplete: () => main.current?.style.removeProperty("transform") });
    }
  }, [pathname]); // eslint-disable-line react-hooks/exhaustive-deps

  const closeMenu = () => setMenuOpen(false);
  const navItems = (
    <>
      <NavLink to="/" end className="nav-link" onClick={closeMenu}>
        <Newspaper size={16} strokeWidth={1.75} aria-hidden="true" /> Writing
      </NavLink>
      {appearance.show_archive ? (
        <NavLink to="/archive" className="nav-link" onClick={closeMenu}>
          <Library size={16} strokeWidth={1.75} aria-hidden="true" /> Archive
        </NavLink>
      ) : null}
      <NavLink to="/about" className="nav-link" onClick={closeMenu}>
        <User size={16} strokeWidth={1.75} aria-hidden="true" /> About
      </NavLink>
      {navPages.map((page) => (
        <NavLink key={page.id} to={pagePath(page.slug)} className="nav-link" onClick={closeMenu}>
          <FileText size={16} strokeWidth={1.75} aria-hidden="true" /> {page.title}
        </NavLink>
      ))}
      {appearance.show_search ? (
        <NavLink to="/search" className="nav-link nav-icon-link" onClick={closeMenu} aria-label="Search">
          <SearchIcon size={16} strokeWidth={1.75} aria-hidden="true" />
          <span className="nav-label-mobile">Search</span>
        </NavLink>
      ) : null}
    </>
  );

  const siteName = settings?.site_name ?? "Journal";
  const socials = SOCIAL_PLATFORMS.filter((key) => settings?.social_links?.[key]);
  const topics = (tags ?? []).slice(0, 6);

  return (
    <div className="flex min-h-screen flex-col">
      <a href="#main" className="skip-link">
        Skip to content
      </a>
      <header className="site-header">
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
              {navItems}
            </nav>

            <div className="nav-end">
              <ThemeToggle />
              <button type="button" className="nav-btn nav-menu-btn nav-icon" aria-expanded={menuOpen} aria-controls="mobile-menu" onClick={() => setMenuOpen((v) => !v)}>
                <AnimatedIcon animation={menuAnim} fallback={menuOpen ? X : Menu} active={menuOpen} size={20} />
                <span className="visually-hidden">{menuOpen ? "Close menu" : "Open menu"}</span>
              </button>
            </div>
          </div>

          {menuOpen ? (
            <nav id="mobile-menu" aria-label="Mobile" className="nav-panel">
              {navItems}
            </nav>
          ) : null}
        </div>
      </header>

      <main id="main" ref={main} className="page-main flex-1">
        <PageErrorBoundary resetKey={pathname}>
          <Suspense fallback={<PageSkeleton />}>
            <Outlet />
          </Suspense>
        </PageErrorBoundary>
      </main>

      <footer className="site-footer">
        <div className="container">
          <p className="foot-mast" aria-hidden="true">
            {siteName}
          </p>
          <div className="foot-grid">
            <div className="flex flex-col gap-5">
              {settings?.description || settings?.tagline ? <p className="muted max-w-sm">{settings?.description || settings?.tagline}</p> : null}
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
            <div className="foot-col">
              <span className="eyebrow">Explore</span>
              <Link to="/">
                <Newspaper size={15} aria-hidden="true" /> Writing
              </Link>
              {appearance.show_archive ? (
                <Link to="/archive">
                  <Library size={15} aria-hidden="true" /> Archive
                </Link>
              ) : null}
              {appearance.show_search ? (
                <Link to="/search">
                  <SearchIcon size={15} aria-hidden="true" /> Search
                </Link>
              ) : null}
              <Link to="/about">
                <User size={15} aria-hidden="true" /> About
              </Link>
              {appearance.show_rss ? (
                <AnimatedHost animation={rssAnim} fallback={Rss} size={15} as={(events, icon, label) => <a href="/rss.xml" {...events}>{icon} {label}</a>}>
                  RSS feed
                </AnimatedHost>
              ) : null}
            </div>
            <div className="foot-col">
              <span className="eyebrow">Topics</span>
              {topics.length ? (
                topics.map((t) => (
                  <Link key={t.id} to={`/tags/${t.slug}`}>
                    <TopicIcon icon={t.icon} name={t.name} size={15} /> {t.name}
                  </Link>
                ))
              ) : (
                <span className="small">No topics yet</span>
              )}
            </div>
            <div className="foot-col">
              <span className="eyebrow">Fine print</span>
              {footerPages.map((page) => (
                <Link key={page.id} to={pagePath(page.slug)}>
                  <ArrowUpRight size={15} aria-hidden="true" /> {page.title}
                </Link>
              ))}
              {!footerPages.length ? <span className="small">Nothing here</span> : null}
            </div>
          </div>
          <div className="foot-end">
            <p className="small">{settings?.footer_text || `© ${new Date().getFullYear()} ${settings?.author_name || settings?.site_name || "Journal"}`}</p>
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
